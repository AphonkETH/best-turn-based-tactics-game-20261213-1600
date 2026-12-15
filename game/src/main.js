// main.js — game controller: screens, turn flow, actions, enemy phase, saves.
// THE NINTH MERIDIAN: 11 classes, 33 abilities, 14 enemy kinds, 8 missions, 4 modes.
import { BOARD_X, BOARD_Y, GRID_H, GRID_W, SAVE_KEY, TILE_H, TILE_W, clamp, dist, key, mulberry32, seedFromString } from './config.js';
import { ALL_CLASSES, ENEMIES, HERO_SPAWNS, LOOT_TABLE, MISSIONS } from './data.js';
import { abilityById, basicAttackTargets, forecastAttack, legalTargetTiles, resolveAbility, resolveBasicAttack, strikeTarget } from './abilities.js';
import { bossPhaseFor, bossTelegraphTiles, planEnemyTurn, sentryTarget } from './ai.js';
import { SoundEngine } from './audio.js';
import { attachInput, cursorDeltaForKey } from './input.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';
import { createEnemy, createHero, gainXp, healUnit, resetUnitIds, tickStatusesAtPhaseStart } from './units.js';
import { aoeTiles, computeMoveRange, effectiveMove, findShrine, generateSkirmishMap, nearestFreeTile, parseMap, terrainAt, unitAt } from './world.js';
import { tileAtPixel } from './ui.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);

export class Game {
  constructor() {
    this.screen = 'title';
    this.time = 0; this.buttons = []; this.hover = null; this.hoverTile = null;
    this.cursor = { x: 1, y: 3 }; this.showHelp = false; this.paused = false;
    this.sound = new SoundEngine();
    this.codexClass = 'knight'; this.codexReturn = 'title';
    this.loadSave();
    this.resetBattleState();
    this.seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 1e9);
    this.rng = mulberry32(this.seed);
    this.missionTitle = ''; this.objectiveText = ''; this.intro = '';
    this.biome = 'verdant'; this.grid = parseMap(MISSIONS[0].map);
    this.frozen = false;
  }
  loadSave() {
    let save = {};
    try { save = JSON.parse(window.localStorage.getItem(SAVE_KEY) || '{}'); } catch { save = {}; }
    this.gold = save.gold ?? 150;
    this.unlocked = save.unlocked ?? 1;
    this.completed = save.completed ?? [];
    this.roster = save.roster ?? {};
    this.bonuses = save.bonuses ?? { atk: 0, mag: 0, mov: 0, hp: 0, shield: 0 };
    for (const cls of ALL_CLASSES)
      if (!this.roster[cls.id]) this.roster[cls.id] = { level: 1, xp: 0 };
  }
  saveGame() {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify({
        gold: this.gold, unlocked: this.unlocked, completed: this.completed,
        roster: this.roster, bonuses: this.bonuses,
      }));
    } catch { /* storage unavailable: progress lasts this visit */ }
  }
  resetBattleState() {
    this.units = []; this.selected = null; this.inspected = null;
    this.phase = 'player'; this.round = 1; this.kills = 0;
    this.actionMode = null; this.activeAbilityId = null;
    this.moveTiles = new Map(); this.targetTiles = []; this.aoePreview = [];
    this.pathPreview = null; this.forecast = null; this.telegraphs = [];
    this.log = []; this.particles = []; this.floaters = [];
    this.enemyQueue = []; this.enemyTimer = 0; this.undoSnapshot = null;
    this.banner = null; this.shake = 0; this.lootChoices = []; this.lootChosen = null;
    this.levelUpNotes = []; this.victoryGold = 0; this.heroesStanding = 0;
    this.mode = 'campaign'; this.missionIndex = 0; this.objective = { type: 'rout' };
  }
  logLine(text) { this.log.push(text); if (this.log.length > 60) this.log.shift(); }
  showBanner(title, sub = '') { this.banner = { title, sub, t: 2.2 }; }
  burst(tileX, tileY, color, n = 12) {
    const cx = BOARD_X + tileX * TILE_W + TILE_W / 2;
    const cy = BOARD_Y + tileY * TILE_H + TILE_H / 2;
    for (let i = 0; i < n; i++) {
      const angle = this.rng() * Math.PI * 2, speed = 30 + this.rng() * 90;
      this.particles.push({ px: cx, py: cy, vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40, r: 2 + this.rng() * 3, color, life: 0.7 + this.rng() * 0.5 });
    }
  }
  floater(tileX, tileY, text, color) {
    this.floaters.push({ px: BOARD_X + tileX * TILE_W + TILE_W / 2,
      py: BOARD_Y + tileY * TILE_H + 6, text, color, life: 1.4, size: 19 });
  }
  combatContext() {
    return { grid: this.grid, units: this.units, rng: this.rng,
      floater: (x, y, t, c) => this.floater(x, y, t, c),
      burst: (x, y, c, n) => this.burst(x, y, c, n),
      log: (t) => this.logLine(t),
      sound: (name) => this.sound.play(name) };
  }
  // ---------- battle setup ----------
  startMission(index) {
    const mission = MISSIONS[index];
    this.setupBattle({ mode: 'campaign', missionIndex: index, title: mission.title,
      biome: mission.biome, mapRows: mission.map, deploy: mission.deploy,
      foes: mission.foes, objective: mission.objective, intro: mission.intro,
      reward: mission.reward, enemyLevel: 1 + Math.floor(index * 0.8) });
  }
  startMode(mode) {
    const biomes = ['verdant', 'river', 'desert', 'frost', 'ember', 'swamp', 'sky'];
    let seed = Math.floor(Math.random() * 1e9);
    if (mode === 'daily') {
      const today = new Date();
      seed = seedFromString(`meridian-${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`);
    }
    this.rng = mulberry32(seed); this.seed = seed;
    const biome = biomes[Math.floor(this.rng() * biomes.length)];
    const deploy = ALL_CLASSES.map(c => c.id).sort(() => this.rng() - 0.5).slice(0, 6);
    const foeKinds = ENEMIES.filter(e => !e.boss).map(e => e.id);
    const foes = [];
    const foeCount = mode === 'endless' ? 6 : 8;
    for (let i = 0; i < foeCount; i++)
      foes.push([foeKinds[Math.floor(this.rng() * foeKinds.length)], 8 + (i % 4), (i * 3 + 1) % 8]);
    const titles = { skirmish: 'Skirmish — Uncharted Ground', daily: 'Daily Seed — Today\'s Chart',
      endless: 'Endless Meridian — Hold the Line' };
    this.setupBattle({ mode, missionIndex: 0, title: titles[mode], biome,
      mapRows: generateSkirmishMap(this.rng, biome), deploy, foes,
      objective: mode === 'endless' ? { type: 'endless', text: 'Survive the waves — score is rounds held' }
        : { type: 'rout', text: 'Rout the foe' },
      intro: mode === 'daily' ? 'The same chart every cartographer faces today. Seed ' + seed + '.'
        : 'No chart, no mercy: make the map as you fight.',
      reward: 200, enemyLevel: 2 });
  }
  setupBattle(config) {
    this.resetBattleState();
    resetUnitIds();
    this.mode = config.mode; this.missionIndex = config.missionIndex;
    this.missionTitle = config.title; this.biome = config.biome;
    this.objective = config.objective; this.objectiveText = config.objective.text;
    this.intro = config.intro; this.reward = config.reward;
    this.grid = parseMap(config.mapRows);
    config.deploy.forEach((classId, i) => {
      const [x, y] = HERO_SPAWNS[i];
      const progress = this.roster[classId] || { level: 1, xp: 0 };
      const hero = createHero(classId, x, y, progress.level, this.bonuses);
      hero.xp = progress.xp;
      this.units.push(hero);
    });
    for (const [enemyId, x, y] of config.foes) {
      const enemy = createEnemy(enemyId, x, y, config.enemyLevel);
      if (unitAt(this.units, x, y)) {
        const free = nearestFreeTile(this.grid, this.units, enemy, x, y);
        if (free) { enemy.x = free.x; enemy.y = free.y; enemy.dispX = free.x; enemy.dispY = free.y; }
      }
      this.units.push(enemy);
    }
    this.screen = 'battle'; this.phase = 'player'; this.round = 1;
    this.logLine(`— ${config.title} —`);
    this.logLine('◎ ' + config.objective.text);
    this.showBanner(config.title, config.objective.text);
    const first = this.units.find(u => u.side === 'hero');
    if (first) this.selectUnit(first);
    this.announce(config.title + '. ' + config.objective.text);
  }
  announce(message) {
    const el = document.getElementById('status');
    if (el) el.textContent = message;
  }
  // ---------- selection & ranges ----------
  selectUnit(unit) {
    this.selected = unit; this.inspected = unit;
    this.cursor = { x: unit.x, y: unit.y };
    this.activeAbilityId = null;
    this.actionMode = unit.side === 'hero' && !unit.hasMoved ? 'move'
      : unit.side === 'hero' && !unit.hasActed ? 'attack' : null;
    this.refreshRanges();
    this.sound.play('select');
  }
  refreshRanges() {
    this.moveTiles = new Map(); this.targetTiles = []; this.aoePreview = [];
    const unit = this.selected;
    if (!unit || unit.side !== 'hero' || this.phase !== 'player') return;
    if (this.actionMode === 'move' && !unit.hasMoved)
      this.moveTiles = computeMoveRange(this.grid, this.units, unit, effectiveMove(unit));
    else if (this.actionMode === 'attack' && !unit.hasActed)
      this.targetTiles = basicAttackTargets(this.grid, this.units, unit);
    else if (this.actionMode === 'ability' && this.activeAbilityId && !unit.hasActed)
      this.targetTiles = legalTargetTiles(this.grid, this.units, unit, abilityById(this.activeAbilityId));
    this.updateForecast();
  }
  chooseAction(actionId) {
    const unit = this.selected;
    if (!unit || unit.side !== 'hero' || unit.hasActed || this.phase !== 'player') return;
    if (actionId === 'act:attack') { this.actionMode = 'attack'; this.activeAbilityId = null; }
    else if (actionId.startsWith('act:ability:')) {
      this.actionMode = 'ability';
      this.activeAbilityId = actionId.slice('act:ability:'.length);
    }
    this.refreshRanges();
    this.sound.play('select');
  }
  updateForecast() {
    this.forecast = null; this.aoePreview = [];
    const unit = this.selected;
    const tile = this.hoverTile || this.cursor;
    if (!unit || unit.side !== 'hero' || !tile) return;
    const occupant = unitAt(this.units, tile.x, tile.y);
    const ability = this.actionMode === 'ability' && this.activeAbilityId
      ? abilityById(this.activeAbilityId) : null;
    if (ability && ability.radius > 0 &&
        this.targetTiles.some(t => t.x === tile.x && t.y === tile.y))
      this.aoePreview = aoeTiles(tile.x, tile.y, ability.radius);
    if (!occupant || occupant.side !== 'enemy') return;
    const inTargets = this.targetTiles.some(t => t.x === tile.x && t.y === tile.y);
    const d = dist(unit.x, unit.y, occupant.x, occupant.y);
    if (inTargets || (this.actionMode === 'move' && d <= unit.range[1] + 1))
      this.forecast = { attacker: unit, defender: occupant,
        ...forecastAttack(this.grid, this.units, unit, occupant, ability) };
  }
  // ---------- player actions ----------
  snapshotAlive() {
    return new Map(this.units.map(u => [u.id, u.hp > 0]));
  }
  collectDeaths(before, actor) {
    for (const unit of this.units) {
      if (before.get(unit.id) && unit.hp <= 0) {
        if (unit.side === 'enemy') {
          this.kills += 1;
          this.gold += unit.goldReward;
          this.floater(unit.x, unit.y, '+' + unit.goldReward + 'g', '#e8c15a');
          if (actor && actor.side === 'hero') {
            const notes = gainXp(actor, unit.xpReward);
            notes.forEach(n => { this.logLine('⬆ ' + n); this.levelUpNotes.push(n); });
          }
          if (unit.boss) this.showBanner('THE SOVEREIGN FALLS', 'The blank spaces fill with stars.');
        } else {
          this.logLine(`✝ ${unit.name} has fallen!`);
          this.shake = Math.max(this.shake, 0.5);
        }
      }
    }
    this.checkBossPhases();
    this.checkBattleEnd();
  }
  checkBossPhases() {
    const boss = this.units.find(u => u.boss && u.hp > 0);
    if (!boss) return;
    const phase = bossPhaseFor(boss);
    if (phase > boss.bossPhase) {
      boss.bossPhase = phase;
      boss.shield += 20; boss.atk += 2; boss.mag += 2;
      this.showBanner(phase === 1 ? 'THE SOVEREIGN UNFOLDS' : 'THE SOVEREIGN RAGES',
        'Phase ' + (phase + 1) + ' — summons answer, the map itself is weaponised.');
      this.logLine(`★ The Unmapped Sovereign enters phase ${phase + 1}! (+Aegis, +ATK/MAG, summons)`);
      this.sound.play('boss'); this.shake = 0.8;
      for (const kind of ['bat', 'wraith']) {
        const summon = createEnemy(kind, boss.x, boss.y, 3);
        const free = nearestFreeTile(this.grid, this.units, summon, boss.x, boss.y);
        if (free) { summon.x = free.x; summon.y = free.y; summon.dispX = free.x; summon.dispY = free.y;
          this.units.push(summon); this.burst(free.x, free.y, '#c89aff', 24); }
      }
    }
  }
  moveSelectedTo(x, y) {
    const unit = this.selected;
    const entry = this.moveTiles.get(key(x, y));
    if (!unit || !entry || (x === unit.x && y === unit.y)) return false;
    this.undoSnapshot = { unitId: unit.id, x: unit.x, y: unit.y };
    unit.dispX = unit.x; unit.dispY = unit.y;
    unit.x = x; unit.y = y; unit.hasMoved = true;
    unit.facing = x >= this.undoSnapshot.x ? 1 : -1;
    this.pathPreview = entry.path;
    this.logLine(`${unit.name} moves to ${terrainAt(this.grid, x, y).name.toLowerCase()} ground.`);
    this.sound.play('move');
    this.actionMode = unit.hasActed ? null : 'attack';
    this.refreshRanges();
    return true;
  }
  undoMove() {
    if (!this.undoSnapshot) return;
    const unit = this.units.find(u => u.id === this.undoSnapshot.unitId);
    if (!unit || unit.hasActed) return;
    unit.x = this.undoSnapshot.x; unit.y = this.undoSnapshot.y;
    unit.dispX = unit.x; unit.dispY = unit.y; unit.hasMoved = false;
    this.undoSnapshot = null;
    this.selectUnit(unit);
    this.logLine(`${unit.name} retraces their steps.`);
  }
  actOnTile(x, y) {
    const unit = this.selected;
    if (!unit || unit.hasActed) return false;
    const before = this.snapshotAlive();
    if (this.actionMode === 'attack') {
      const target = unitAt(this.units, x, y);
      if (!target || target.side !== 'enemy' ||
          !this.targetTiles.some(t => t.x === x && t.y === y)) return false;
      resolveBasicAttack(this.combatContext(), unit, target);
    } else if (this.actionMode === 'ability' && this.activeAbilityId) {
      if (!this.targetTiles.some(t => t.x === x && t.y === y)) return false;
      resolveAbility(this.combatContext(), unit, abilityById(this.activeAbilityId), x, y);
    } else return false;
    unit.hasActed = true;
    this.undoSnapshot = null;
    this.activeAbilityId = null;
    this.actionMode = unit.hasMoved ? null : 'move';
    this.collectDeaths(before, unit);
    this.refreshRanges();
    if (this.screen === 'battle' && unit.hasMoved && unit.hasActed) this.selectNextHero();
    return true;
  }
  waitSelected() {
    const unit = this.selected;
    if (!unit || unit.side !== 'hero') return;
    unit.hasMoved = true; unit.hasActed = true;
    this.logLine(`${unit.name} holds position.`);
    this.selectNextHero();
  }
  selectNextHero() {
    const ready = this.units.filter(u => u.hp > 0 && u.side === 'hero' && !(u.hasMoved && u.hasActed));
    if (ready.length) this.selectUnit(ready[0]);
    else { this.actionMode = null; this.refreshRanges(); }
  }
  cycleHero() {
    const heroes = this.units.filter(u => u.hp > 0 && u.side === 'hero');
    if (!heroes.length) return;
    const idx = this.selected ? heroes.findIndex(u => u.id === this.selected.id) : -1;
    for (let step = 1; step <= heroes.length; step++) {
      const candidate = heroes[(idx + step) % heroes.length];
      if (!(candidate.hasMoved && candidate.hasActed)) { this.selectUnit(candidate); return; }
    }
    this.selectUnit(heroes[(idx + 1) % heroes.length]);
  }
  // ---------- turn flow ----------
  endPlayerTurn() {
    if (this.phase !== 'player' || this.screen !== 'battle') return;
    if (this.objective.type === 'seize') {
      const shrine = findShrine(this.grid);
      if (shrine && this.units.some(u => u.hp > 0 && u.side === 'hero' && u.x === shrine.x && u.y === shrine.y)) {
        this.winBattle(); return;
      }
    }
    // clockwork sentries fire before the enemy moves
    for (const sentry of this.units.filter(u => u.hp > 0 && u.summon && u.side === 'hero')) {
      const target = sentryTarget(this.grid, this.units, sentry);
      if (target) {
        const before = this.snapshotAlive();
        this.logLine(`⚙ The sentry fires on ${target.name}.`);
        strikeTarget(this.combatContext(), sentry, target, null);
        this.collectDeaths(before, sentry);
        if (this.screen !== 'battle') return;
      }
    }
    this.phase = 'enemy';
    this.actionMode = null; this.refreshRanges();
    this.showBanner('ENEMY PHASE', 'The Unmapped host advances…');
    this.sound.play('turn');
    // resolve last round's telegraphed erasure, then lay the next
    if (this.telegraphs.length) {
      const before = this.snapshotAlive();
      for (const tile of this.telegraphs) {
        this.burst(tile.x, tile.y, '#e0b3ff', 26);
        const victim = unitAt(this.units, tile.x, tile.y);
        if (victim && victim.side === 'hero') {
          victim.hp = Math.max(0, victim.hp - Math.max(0, tile.dmg - victim.shield));
          victim.shield = Math.max(0, victim.shield - tile.dmg);
          this.floater(tile.x, tile.y, '-' + tile.dmg, '#e0b3ff');
          this.logLine(`☄ Map-erasure strikes ${victim.name} for ${tile.dmg}!`);
        }
      }
      this.telegraphs = [];
      this.shake = 0.7; this.sound.play('boss');
      this.collectDeaths(before, null);
      if (this.screen !== 'battle') return;
    }
    const boss = this.units.find(u => u.boss && u.hp > 0);
    if (boss && (boss.bossPhase >= 1 || this.round % 2 === 0)) {
      this.telegraphs = bossTelegraphTiles(this.units, this.rng);
      if (this.telegraphs.length)
        this.logLine('⚠ Red tiles: the Sovereign will erase them next enemy phase. Move!');
    }
    this.tickSide('enemy');
    this.enemyQueue = this.units.filter(u => u.hp > 0 && u.side === 'enemy').map(u => u.id);
    this.enemyTimer = 0.7;
  }
  tickSide(side) {
    for (const unit of this.units.filter(u => u.hp > 0 && u.side === side)) {
      const stunned = !!unit.statuses.stun;
      const events = tickStatusesAtPhaseStart(unit, terrainAt(this.grid, unit.x, unit.y));
      events.forEach(e => this.logLine(e));
      if (stunned && unit.hp > 0) {
        this.logLine(`✦ ${unit.name} is stunned and loses the phase.`);
        if (side === 'hero') { unit.hasMoved = true; unit.hasActed = true; }
        unit.stunnedThisPhase = true;
      } else unit.stunnedThisPhase = false;
    }
    this.checkBattleEnd();
  }
  runEnemyStep() {
    const id = this.enemyQueue.shift();
    if (id === undefined) { this.startPlayerPhase(); return; }
    const enemy = this.units.find(u => u.id === id);
    if (!enemy || enemy.hp <= 0 || this.screen !== 'battle') return;
    if (enemy.stunnedThisPhase) { this.logLine(`✦ ${enemy.name} cannot act.`); return; }
    const plan = planEnemyTurn(this.grid, this.units, enemy);
    const before = this.snapshotAlive();
    if (plan.moveTo && (plan.moveTo.x !== enemy.x || plan.moveTo.y !== enemy.y)) {
      enemy.dispX = enemy.x; enemy.dispY = enemy.y;
      enemy.facing = plan.moveTo.x >= enemy.x ? 1 : -1;
      enemy.x = plan.moveTo.x; enemy.y = plan.moveTo.y;
      this.sound.play('move');
    }
    if (plan.type === 'attack' && plan.target.hp > 0) {
      enemy.lunge = 1;
      resolveBasicAttack(this.combatContext(), enemy, plan.target);
    } else if (plan.type === 'special' && plan.target.hp > 0 && enemy.special) {
      enemy.lunge = 1;
      this.logLine(`${enemy.name} unleashes ${enemy.special.name}!`);
      const special = { power: enemy.special.power, stat: enemy.mag > enemy.atk ? 'mag' : 'atk',
        color: enemy.accent, range: enemy.range };
      const targets = enemy.special.radius
        ? aoeTiles(plan.target.x, plan.target.y, enemy.special.radius)
            .map(t => unitAt(this.units, t.x, t.y)).filter(u => u && u.side === 'hero')
        : [plan.target];
      for (const target of targets) {
        const result = strikeTarget(this.combatContext(), enemy, target, special);
        if (result.hit && enemy.special.status && target.hp > 0) {
          target.statuses[enemy.special.status] = Math.max(target.statuses[enemy.special.status] || 0, 2);
          this.floater(target.x, target.y, enemy.special.status.toUpperCase(), enemy.accent);
        }
      }
    } else if (plan.type === 'heal' && plan.target.hp > 0) {
      const healed = healUnit(plan.target, plan.amount);
      this.floater(plan.target.x, plan.target.y, '+' + healed, '#c4e88a');
      this.logLine(`${enemy.name} mends ${plan.target.name} for ${healed}.`);
      this.sound.play('heal');
    } else if (plan.type === 'retreat') {
      this.logLine(`${enemy.name} falls back to cover.`);
    }
    this.collectDeaths(before, enemy);
  }
  startPlayerPhase() {
    if (this.screen !== 'battle') return;
    this.round += 1;
    if (this.objective.type === 'survive' && this.round > this.objective.rounds) { this.winBattle(); return; }
    if (this.mode === 'endless' && this.round % 2 === 0) this.spawnEndlessWave();
    this.phase = 'player';
    for (const unit of this.units.filter(u => u.side === 'hero')) {
      unit.hasMoved = false; unit.hasActed = false;
    }
    this.tickSide('hero');
    if (this.screen !== 'battle') return;
    this.showBanner('PLAYER PHASE', 'Round ' + this.round + ' — ' + this.objectiveText);
    this.sound.play('turn');
    this.undoSnapshot = null;
    this.selectNextHero();
  }
  spawnEndlessWave() {
    const kinds = ENEMIES.filter(e => !e.boss).map(e => e.id);
    const count = 2 + Math.floor(this.round / 3);
    for (let i = 0; i < count; i++) {
      const enemy = createEnemy(kinds[Math.floor(this.rng() * kinds.length)], 11, (i * 2 + this.round) % GRID_H,
        1 + Math.floor(this.round / 2));
      const free = nearestFreeTile(this.grid, this.units, enemy, 11, enemy.y);
      if (free) { enemy.x = free.x; enemy.y = free.y; enemy.dispX = free.x; enemy.dispY = free.y; this.units.push(enemy); }
    }
    this.logLine(`🌊 Wave ${this.round / 2} pours through the blank spaces!`);
    this.showBanner('A NEW WAVE', count + ' more of the Unmapped host');
  }
  checkBattleEnd() {
    if (this.screen !== 'battle') return;
    const heroesAlive = this.units.some(u => u.hp > 0 && u.side === 'hero' && !u.summon);
    const foesAlive = this.units.some(u => u.hp > 0 && u.side === 'enemy');
    if (!heroesAlive) { this.loseBattle(); return; }
    if (this.objective.type === 'boss') {
      if (!this.units.some(u => u.boss && u.hp > 0)) this.winBattle();
    } else if (this.objective.type === 'rout' && !foesAlive) this.winBattle();
  }
  persistRoster() {
    for (const unit of this.units.filter(u => u.side === 'hero' && !u.summon))
      this.roster[unit.kindId] = { level: unit.level, xp: unit.xp };
  }
  winBattle() {
    if (this.screen !== 'battle') return;
    this.screen = 'victory';
    this.victoryGold = this.reward + this.kills * 5;
    this.gold += this.victoryGold;
    this.heroesStanding = this.units.filter(u => u.hp > 0 && u.side === 'hero' && !u.summon).length;
    // shared XP for the whole company
    for (const hero of this.units.filter(u => u.side === 'hero' && !u.summon && u.hp > 0)) {
      const notes = gainXp(hero, 40);
      notes.forEach(n => { if (!this.levelUpNotes.includes(n)) this.levelUpNotes.push(n); });
    }
    this.persistRoster();
    if (this.mode === 'campaign') {
      if (!this.completed.includes(this.missionIndex)) this.completed.push(this.missionIndex);
      this.unlocked = Math.max(this.unlocked, Math.min(MISSIONS.length, this.missionIndex + 2));
    }
    const pool = LOOT_TABLE.slice().sort(() => this.rng() - 0.5);
    this.lootChoices = pool.slice(0, 3); this.lootChosen = null;
    this.sound.play('victory');
    this.saveGame();
    this.announce('Victory. Choose your spoils.');
  }
  loseBattle() {
    if (this.screen !== 'battle') return;
    this.screen = 'defeat';
    this.persistRoster();
    this.sound.play('defeat');
    this.saveGame();
    this.announce('Defeat. The map goes blank.');
  }
  chooseLoot(index) {
    const loot = this.lootChoices[index];
    if (!loot || this.lootChosen) return;
    this.lootChosen = loot.name;
    if (loot.apply === 'gold') this.gold += 250;
    else this.bonuses[loot.apply] = (this.bonuses[loot.apply] || 0) +
      (loot.apply === 'hp' ? 8 : loot.apply === 'shield' ? 10 : loot.apply === 'mov' ? 1 : 3);
    this.sound.play('loot');
    this.saveGame();
  }
  // ---------- input ----------
  onHover(px, py) {
    this.hover = { px, py };
    this.hoverTile = tileAtPixel(px, py);
    if (this.screen === 'battle' && this.hoverTile) {
      const occupant = unitAt(this.units, this.hoverTile.x, this.hoverTile.y);
      this.inspected = occupant || this.selected;
      this.cursor = { ...this.hoverTile };
      this.pathPreview = null;
      if (this.actionMode === 'move') {
        const entry = this.moveTiles.get(key(this.hoverTile.x, this.hoverTile.y));
        if (entry) this.pathPreview = entry.path;
      }
      this.updateForecast();
    }
  }
  onClick(px, py) {
    this.sound.ensureContext(); this.sound.startMusic();
    if (this.showHelp) {
      const close = this.buttons.find(b => b.id === 'help' &&
        px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
      if (close) this.showHelp = false;
      return;
    }
    const button = this.buttons.slice().reverse().find(b =>
      px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
    if (button) { this.handleButton(button.id); return; }
    if (this.screen !== 'battle' || this.phase !== 'player' || this.paused) return;
    const tile = tileAtPixel(px, py);
    if (!tile) return;
    this.cursor = tile;
    const occupant = unitAt(this.units, tile.x, tile.y);
    if (this.actionMode === 'ability' || this.actionMode === 'attack') {
      if (this.actOnTile(tile.x, tile.y)) return;
    }
    if (occupant && occupant.side === 'hero' && !occupant.summon) { this.selectUnit(occupant); return; }
    if (this.actionMode === 'move' && this.moveSelectedTo(tile.x, tile.y)) return;
    if (occupant) { this.inspected = occupant; this.updateForecast(); return; }
    this.inspected = this.selected;
  }
  handleButton(id) {
    this.sound.ensureContext(); this.sound.startMusic();
    if (id.startsWith('mission:')) this.startMission(Number(id.slice(8)));
    else if (id.startsWith('mode:')) this.startMode(id.slice(5));
    else if (id.startsWith('codexClass:')) this.codexClass = id.slice(11);
    else if (id.startsWith('loot:')) this.chooseLoot(Number(id.slice(5)));
    else if (id.startsWith('act:')) this.chooseAction(id);
    else if (id === 'codex') { this.codexReturn = this.screen; this.screen = 'codex'; }
    else if (id === 'back') this.screen = this.codexReturn === 'codex' ? 'title' : this.codexReturn;
    else if (id === 'help') this.showHelp = !this.showHelp;
    else if (id === 'sound') this.sound.toggleSound();
    else if (id === 'music') this.sound.toggleMusic();
    else if (id === 'endTurn') this.endPlayerTurn();
    else if (id === 'undo') this.undoMove();
    else if (id === 'wait') this.waitSelected();
    else if (id === 'pause') this.paused = !this.paused;
    else if (id === 'menu') { this.screen = 'title'; this.paused = false; }
    else if (id === 'nextMission') this.startMission(Math.min(MISSIONS.length - 1, this.missionIndex + 1));
    else if (id === 'replay') {
      if (this.mode === 'campaign') this.startMission(this.missionIndex);
      else this.startMode(this.mode);
    }
  }
  onKey(code, shiftKey) {
    this.sound.ensureContext();
    if (code === 'KeyH') { this.showHelp = !this.showHelp; return true; }
    if (this.showHelp) { if (code === 'Escape') this.showHelp = false; return true; }
    if (code === 'KeyM') { this.sound.toggleMusic(); return true; }
    if (this.screen === 'title') {
      if (code === 'Enter' || code === 'Space') {
        this.startMission(Math.min(this.unlocked - 1, MISSIONS.length - 1)); return true;
      }
      return false;
    }
    if (this.screen === 'codex') {
      if (code === 'Escape') { this.screen = this.codexReturn; return true; }
      return false;
    }
    if (this.screen === 'victory' || this.screen === 'defeat') {
      if (code === 'Enter') {
        this.handleButton(this.screen === 'victory' && this.mode === 'campaign' &&
          this.missionIndex < MISSIONS.length - 1 ? 'nextMission' : 'menu');
        return true;
      }
      return false;
    }
    if (code === 'KeyP') { this.paused = !this.paused; return true; }
    if (this.paused || this.phase !== 'player') return code === 'Tab';
    const delta = cursorDeltaForKey(code);
    if (delta) {
      this.cursor = { x: clamp(this.cursor.x + delta.dx, 0, GRID_W - 1),
        y: clamp(this.cursor.y + delta.dy, 0, GRID_H - 1) };
      this.hoverTile = { ...this.cursor };
      const occupant = unitAt(this.units, this.cursor.x, this.cursor.y);
      this.inspected = occupant || this.selected;
      this.pathPreview = null;
      if (this.actionMode === 'move') {
        const entry = this.moveTiles.get(key(this.cursor.x, this.cursor.y));
        if (entry) this.pathPreview = entry.path;
      }
      this.updateForecast();
      return true;
    }
    switch (code) {
      case 'Tab': this.cycleHero(); return true;
      case 'Enter': case 'Space': {
        const { x, y } = this.cursor;
        const occupant = unitAt(this.units, x, y);
        if ((this.actionMode === 'attack' || this.actionMode === 'ability') && this.actOnTile(x, y)) return true;
        if (occupant && occupant.side === 'hero' && !occupant.summon) this.selectUnit(occupant);
        else if (this.actionMode === 'move') this.moveSelectedTo(x, y);
        return true;
      }
      case 'Escape':
        if (this.actionMode === 'ability' || this.actionMode === 'attack') {
          this.actionMode = this.selected && !this.selected.hasMoved ? 'move' : null;
          this.activeAbilityId = null; this.refreshRanges();
        }
        return true;
      case 'KeyE': this.endPlayerTurn(); return true;
      case 'KeyU': this.undoMove(); return true;
      case 'KeyF': this.waitSelected(); return true;
      case 'Digit1': this.chooseAction('act:attack'); return true;
      case 'Digit2': case 'Digit3': case 'Digit4': {
        const idx = Number(code.slice(5)) - 2;
        const abilityId = this.selected && this.selected.abilities[idx];
        if (abilityId) this.chooseAction('act:ability:' + abilityId);
        return true;
      }
      default: return false;
    }
  }
  // ---------- per-frame ----------
  update(dt) {
    if (this.paused) return;
    this.time += dt;
    if (this.banner && !this.frozen) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
    this.shake = Math.max(0, this.shake - dt * 1.6);
    for (const unit of this.units) {
      unit.flash = Math.max(0, unit.flash - dt * 3);
      unit.lunge = Math.max(0, unit.lunge - dt * 4);
      const speed = 7 * dt;
      unit.dispX += clamp(unit.x - unit.dispX, -speed, speed);
      unit.dispY += clamp(unit.y - unit.dispY, -speed, speed);
    }
    this.particles = this.particles.filter(p => (p.life -= dt) > 0);
    for (const p of this.particles) { p.px += p.vx * dt; p.py += p.vy * dt; p.vy += 130 * dt; }
    this.floaters = this.floaters.filter(f => (f.life -= dt) > 0);
    for (const f of this.floaters) f.py -= 34 * dt;
    if (this.screen === 'battle' && this.phase === 'enemy' && !this.frozen) {
      this.enemyTimer -= dt;
      if (this.enemyTimer <= 0) { this.runEnemyStep(); this.enemyTimer = 0.55; }
    }
  }
}

const canvas = document.getElementById('game');
const game = new Game();
const renderer = new Renderer(canvas);
attachInput(canvas, renderer, game);
if (shotName) {
  stageShot(game, shotName, Number.isInteger(seedParam) ? seedParam : 1);
  game.frozen = true;
  let painted = 0;
  const paint = () => {
    game.update(0.016);
    renderer.draw(game);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.update(dt);
    renderer.draw(game);
  };
  requestAnimationFrame(frame);
}
window.__game = game;
