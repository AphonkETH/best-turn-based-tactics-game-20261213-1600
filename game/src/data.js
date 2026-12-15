// data.js — the whole roster: 10 hero classes, 30 abilities, 14 enemy kinds,
// 8 campaign missions, loot. Original names and numbers throughout.

// ability: type damage|aoe|heal|buff|debuff|summon|dash|drain ; power scales with atk or mag.
function ab(id, name, icon, type, range, power, opts = {}) {
  return { id, name, icon, type, range, power, radius: opts.radius || 0,
    status: opts.status || null, statusTurns: opts.turns || 2, cooldown: opts.cd ?? 2,
    stat: opts.stat || 'atk', color: opts.color || '#ffd76e', desc: opts.desc || '' };
}
export const ABILITIES = {
  // Meridian Knight
  meridianSlash: ab('meridianSlash','Meridian Slash','⚔','damage',[1,1],9,{desc:'A measured cut along the true line. +9 power.'}),
  aegisWall: ab('aegisWall','Aegis Wall','⬟','buff',[0,2],14,{status:'shield',color:'#6ee7ff',desc:'Grant an ally a 14-point Aegis shield.'}),
  oathCharge: ab('oathCharge','Oath Charge','♞','dash',[1,3],7,{status:'stun',turns:1,cd:3,desc:'Dash to a tile, strike all adjacent foes, chance to stun.'}),
  // Longbow Ranger
  pinningShot: ab('pinningShot','Pinning Shot','➶','damage',[2,4],7,{status:'rooted',turns:1,color:'#a8d86e',desc:'Roots the target in place for a phase.'}),
  arrowRain: ab('arrowRain','Arrow Rain','☂','aoe',[2,4],6,{radius:1,cd:3,color:'#bfe3a0',desc:'Volley over a 3×3 area at long range.'}),
  huntersMark: ab('huntersMark',"Hunter's Mark",'◎','debuff',[1,5],0,{status:'marked',turns:3,cd:2,color:'#ff5e7a',desc:'Marked prey takes +3 from every hit.'}),
  // Stormcaller
  chainLightning: ab('chainLightning','Chain Lightning','ϟ','damage',[1,3],10,{stat:'mag',color:'#8ad8ff',desc:'Arcs to a second foe beside the target for half.'}),
  tempestNova: ab('tempestNova','Tempest Nova','✺','aoe',[1,3],9,{radius:1,stat:'mag',cd:3,color:'#c89aff',desc:'A storm-burst over a 3×3 area.'}),
  staticField: ab('staticField','Static Field','≋','debuff',[1,3],4,{radius:1,stat:'mag',status:'slow',turns:2,color:'#ffe95e',desc:'Slows every foe in a 3×3 field.'}),
  // Tide Oracle
  mendingTide: ab('mendingTide','Mending Tide','≈','heal',[0,3],16,{stat:'mag',cd:1,color:'#6ee7ff',desc:'Restore 16+MAG HP to an ally.'}),
  cleansingRain: ab('cleansingRain','Cleansing Rain','☔','heal',[0,3],9,{radius:1,stat:'mag',cd:3,color:'#8affc1',desc:'Heal all allies in a 3×3 area, cleanse poison/burn.'}),
  tideBlessing: ab('tideBlessing','Tide Blessing','☀','buff',[0,3],0,{status:'blessed',turns:3,color:'#ffe9a3',desc:'+3 ATK/MAG and +15% hit for 3 phases.'}),
  // Iron Alchemist
  emberFlask: ab('emberFlask','Ember Flask','♨','aoe',[1,3],8,{radius:1,status:'burn',turns:2,color:'#ff8a3d',desc:'Splashing fire that keeps burning.'}),
  venomBomb: ab('venomBomb','Venom Bomb','☠','aoe',[1,3],5,{radius:1,status:'poison',turns:3,cd:3,color:'#8ee63f',desc:'A choking green cloud; poison for 3 phases.'}),
  tonicOfHaste: ab('tonicOfHaste','Tonic of Haste','»','buff',[0,2],0,{status:'haste',turns:2,cd:3,color:'#7dffb0',desc:'+2 movement and +3 speed.'}),
  // Night Cartographer
  inkblade: ab('inkblade','Inkblade','🗡','damage',[1,1],12,{color:'#c89aff',desc:'Strikes from the unmapped dark. Huge power, melee.'}),
  shadowStep: ab('shadowStep','Shadow Step','☾','dash',[1,4],6,{cd:3,color:'#9a7aff',desc:'Slip through shadow to a tile; strike adjacent foes.'}),
  blindingInk: ab('blindingInk','Blinding Ink','●','debuff',[1,2],3,{status:'weakened',turns:2,color:'#5a6aa6',desc:'Weakens a foe: -3 ATK/MAG.'}),
  // Sky Lancer
  skyfallLance: ab('skyfallLance','Skyfall Lance','♜','damage',[1,2],10,{color:'#ffd76e',desc:'A diving lance from the high winds.'}),
  galeSweep: ab('galeSweep','Gale Sweep','≀','aoe',[1,1],7,{radius:1,cd:3,color:'#a8e8ff',desc:'Sweep every foe around the Lancer.'}),
  rallyingBanner: ab('rallyingBanner','Rallying Banner','⚑','buff',[0,2],0,{radius:1,status:'regen',turns:2,cd:3,color:'#ffe9a3',desc:'Nearby allies renew 6 HP a phase.'}),
  // Rune Warden
  runeBrand: ab('runeBrand','Rune Brand','ᚱ','damage',[1,2],8,{stat:'mag',status:'marked',turns:2,color:'#ff9a4d',desc:'Brands a foe to take +3 from every hit.'}),
  stonePrison: ab('stonePrison','Stone Prison','▦','damage',[1,3],5,{stat:'mag',status:'rooted',turns:2,cd:3,color:'#b8c4d8',desc:'Stone grips the target: rooted 2 phases.'}),
  wardOfDawn: ab('wardOfDawn','Ward of Dawn','☼','buff',[0,2],10,{radius:1,status:'shield',cd:3,color:'#6ee7ff',desc:'Aegis shields for allies in a 3×3 area.'}),
  // Thorn Druid
  thornLash: ab('thornLash','Thorn Lash','♧','damage',[1,3],8,{stat:'mag',status:'poison',turns:2,color:'#8ee63f',desc:'Barbed vines that poison.'}),
  briarPatch: ab('briarPatch','Briar Patch','✿','aoe',[1,3],6,{radius:1,stat:'mag',status:'rooted',turns:1,cd:3,color:'#a8d86e',desc:'Thorns erupt over a 3×3 area and root foes.'}),
  wildRenewal: ab('wildRenewal','Wild Renewal','✚','heal',[0,3],11,{stat:'mag',status:'regen',turns:2,cd:2,color:'#8affc1',desc:'Heal an ally and set renewal growing.'}),
  // Clockwork Artificer
  deploySentry: ab('deploySentry','Deploy Sentry','⚙','summon',[1,2],0,{cd:4,color:'#e8c15a',desc:'Deploy a clockwork sentry that shoots each phase.'}),
  overcharge: ab('overcharge','Overcharge','⚡','buff',[0,3],8,{status:'shield',cd:2,color:'#ffe95e',desc:'Shield an ally and charge their weapon (+blessed).'}),
  shrapnelMine: ab('shrapnelMine','Shrapnel Mine','✸','aoe',[1,4],9,{radius:1,cd:3,color:'#ff8a3d',desc:'A lobbed mine bursting over a 3×3 area.'}),
  // Star Seer (10th)
  starfall: ab('starfall','Starfall','★','aoe',[2,5],11,{radius:1,stat:'mag',cd:4,color:'#ffe9a3',desc:'Call a falling star onto a 3×3 area. Devastating.'}),
  fateThread: ab('fateThread','Fate Thread','∿','drain',[1,3],9,{stat:'mag',cd:2,color:'#c89aff',desc:'Drain a foe\'s fate: damage heals the Seer.'}),
  omenOfRuin: ab('omenOfRuin','Omen of Ruin','☄','debuff',[1,4],0,{status:'weakened',turns:3,cd:3,color:'#ff5e7a',desc:'A dire omen: -3 ATK/MAG for 3 phases.'}),
};
export const ABILITY_COUNT = Object.keys(ABILITIES).length;

function cls(id, name, hero, role, color, accent, weapon, body, stats, abilities, blurb) {
  return { id, name, hero, role, color, accent, weapon, body, abilities, blurb, ...stats };
}
export const CLASSES = [
  cls('knight','Meridian Knight','Ser Alden','Tank / Duelist','#3a6fd8','#ffd76e','sword','knight',
    {hp:46,atk:13,def:8,mag:4,res:6,spd:7,mov:4,range:[1,1]},['meridianSlash','aegisWall','oathCharge'],
    'Sworn to the true line; holds any bridge alone.'),
  cls('ranger','Longbow Ranger','Wren Halloway','Ranged / Control','#4a9a4f','#d8f4a8','bow','hood',
    {hp:34,atk:14,def:4,mag:5,res:5,spd:11,mov:5,range:[2,4]},['pinningShot','arrowRain','huntersMark'],
    'Reads wind like print. Deadly from high ground.'),
  cls('storm','Stormcaller','Kael Voss','AoE Mage','#5a4ad8','#8ad8ff','staff','mage',
    {hp:30,atk:5,def:3,mag:16,res:8,spd:8,mov:4,range:[1,3]},['chainLightning','tempestNova','staticField'],
    'Bottled thunder, uncorked at the worst moment.'),
  cls('oracle','Tide Oracle','Mother Sef','Healer / Buffer','#2a9ab8','#b8f4ff','orb','oracle',
    {hp:33,atk:6,def:4,mag:14,res:9,spd:8,mov:4,range:[1,3]},['mendingTide','cleansingRain','tideBlessing'],
    'Hears the tide that has not arrived yet.'),
  cls('alchemist','Iron Alchemist','Berta Flint','AoE / Status','#c86a2a','#ffc46b','flask','alchemist',
    {hp:36,atk:12,def:5,mag:10,res:6,spd:8,mov:4,range:[1,3]},['emberFlask','venomBomb','tonicOfHaste'],
    'Every problem is soluble. Some are flammable.'),
  cls('assassin','Night Cartographer','Ivo Quill','Assassin','#4a3a6e','#c89aff','dagger','assassin',
    {hp:32,atk:16,def:4,mag:6,res:6,spd:13,mov:6,range:[1,1]},['inkblade','shadowStep','blindingInk'],
    'Maps the places maps refuse to show.'),
  cls('lancer','Sky Lancer','Captain Rho','Flier / Bruiser','#d8a83a','#fff0b3','lance','lancer',
    {hp:40,atk:14,def:6,mag:4,res:5,spd:10,mov:6,range:[1,2],flying:true},['skyfallLance','galeSweep','rallyingBanner'],
    'Rides the updrafts between sky-islands.'),
  cls('warden','Rune Warden','Halla Stone','Controller / Tank','#7a5a3a','#ffb37a','hammer','warden',
    {hp:44,atk:11,def:9,mag:11,res:7,spd:6,mov:4,range:[1,2]},['runeBrand','stonePrison','wardOfDawn'],
    'Carves law into stone, then enforces it.'),
  cls('druid','Thorn Druid','Elowen Moss','Healer / Poison','#3a8a4a','#c4e88a','sickle','druid',
    {hp:35,atk:7,def:5,mag:13,res:8,spd:9,mov:5,range:[1,3]},['thornLash','briarPatch','wildRenewal'],
    'The briar remembers every trespass.'),
  cls('artificer','Clockwork Artificer','Pim Cogsworth','Summoner / Support','#b8862a','#ffe9a3','wrench','artificer',
    {hp:34,atk:11,def:5,mag:9,res:6,spd:9,mov:4,range:[1,3]},['deploySentry','overcharge','shrapnelMine'],
    'Builds friends. They are punctual and armed.'),
];
export const CLASS_BY_ID = Object.fromEntries(CLASSES.map(c => [c.id, c]));
// The Star Seer joins as a 10th playable via the artificer slot swap in late missions;
// keep a full definition so codex/rosters can show eleven silhouettes with ten deployable.
export const STAR_SEER = cls('seer','Star Seer','Nocturne Vale','Nuke / Debuff','#2a2a6e','#ffe9a3','orb','seer',
  {hp:29,atk:5,def:3,mag:18,res:10,spd:9,mov:4,range:[1,4]},['starfall','fateThread','omenOfRuin'],
  'Reads tomorrow in tonight\'s sky, and edits it.');
CLASS_BY_ID.seer = STAR_SEER;
export const ALL_CLASSES = [...CLASSES, STAR_SEER];

function foe(id, name, body, color, accent, weapon, stats, special, blurb) {
  return { id, name, body, color, accent, weapon, special, blurb, ...stats };
}
export const ENEMIES = [
  foe('husk','Hollow Husk','husk','#6e6a5c','#d8d0b8','claw',{hp:26,atk:11,def:3,mag:2,res:2,spd:6,mov:4,range:[1,1],xp:14,gold:6},
    {name:'Rending Claws',power:5,status:null},'A coat with nobody inside, still walking.'),
  foe('gloomArcher','Gloom Archer','hood','#3a4a3a','#a8d86e','bow',{hp:22,atk:12,def:2,mag:3,res:3,spd:9,mov:4,range:[2,4],xp:16,gold:8},
    {name:'Barbed Arrow',power:5,status:'poison'},'Arrows first, questions never.'),
  foe('cultist','Void Cultist','mage','#4a2a6e','#c89aff','staff',{hp:23,atk:4,def:2,mag:13,res:6,spd:8,mov:4,range:[1,3],xp:18,gold:10},
    {name:'Void Bolt',power:7,status:'weakened'},'Chants in a language that chants back.'),
  foe('brute','Rust Brute','brute','#8a4a2a','#ffb37a','club',{hp:48,atk:15,def:6,mag:1,res:3,spd:5,mov:3,range:[1,1],xp:24,gold:14},
    {name:'Crushing Slam',power:8,status:'stun'},'Mostly scar tissue and momentum.'),
  foe('serpent','Mire Serpent','serpent','#3a7a4a','#c4e88a','fang',{hp:30,atk:13,def:3,mag:6,res:4,spd:11,mov:5,range:[1,1],xp:20,gold:10},
    {name:'Venom Bite',power:6,status:'poison'},'The swamp, given teeth and intent.'),
  foe('imp','Ash Imp','imp','#a83a2a','#ffc46b','flask',{hp:20,atk:8,def:2,mag:11,res:4,spd:12,mov:5,range:[1,3],flying:true,xp:16,gold:9},
    {name:'Cinder Toss',power:6,status:'burn'},'Small, airborne, and on fire professionally.'),
  foe('boneLancer','Bone Lancer','lancer','#b8b0a0','#ffffff','lance',{hp:32,atk:14,def:5,mag:2,res:4,spd:10,mov:6,range:[1,2],xp:22,gold:12},
    {name:'Grave Charge',power:7,status:null},'It remembers the charge. Only the charge.'),
  foe('golem','Silt Golem','golem','#6e7a6a','#d8e8c8','fist',{hp:58,atk:14,def:10,mag:2,res:5,spd:4,mov:3,range:[1,1],xp:28,gold:16},
    {name:'Quake Fist',power:7,status:'slow'},'A riverbed that stood up angry.'),
  foe('bat','Umbral Bat','bat','#3a2a4e','#c89aff','fang',{hp:21,atk:12,def:2,mag:5,res:4,spd:14,mov:6,range:[1,1],flying:true,xp:16,gold:8},
    {name:'Draining Screech',power:5,status:'slow'},'A shadow with a wingspan and a grudge.'),
  foe('acolyte','Plague Acolyte','oracle','#5a7a2a','#e8ffb0','orb',{hp:26,atk:5,def:3,mag:12,res:7,spd:8,mov:4,range:[1,3],xp:20,gold:12,healer:true},
    {name:'Festering Prayer',power:6,status:'poison'},'Heals its own. Infects yours.'),
  foe('duelist','Mirror Duelist','assassin','#8a9ab8','#ffffff','sword',{hp:34,atk:15,def:6,mag:6,res:7,spd:13,mov:6,range:[1,1],xp:26,gold:18},
    {name:'Perfect Riposte',power:8,status:null},'Fights exactly like you, a half-second earlier.'),
  foe('mortar','Siege Mortar','mortar','#5c4a3a','#ffb37a','mortar',{hp:30,atk:16,def:4,mag:4,res:3,spd:4,mov:2,range:[3,5],xp:26,gold:18},
    {name:'Incendiary Shell',power:8,status:'burn',radius:1},'Diplomacy, delivered ballistically.'),
  foe('wraith','Starved Wraith','wraith','#2a3a5c','#8ad8ff','claw',{hp:28,atk:14,def:3,mag:12,res:9,spd:12,mov:5,range:[1,2],flying:true,xp:26,gold:16},
    {name:'Soul Rend',power:8,status:'weakened'},'Hunger that learned to fly.'),
  foe('sovereign','The Unmapped Sovereign','boss','#241040','#e0b3ff','staff',{hp:150,atk:16,def:9,mag:19,res:11,spd:9,mov:4,range:[1,4],xp:150,gold:300,boss:true},
    {name:'Erase the Map',power:12,status:'marked',radius:1},'The blank space at the edge of every chart, enthroned.'),
];
export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map(e => [e.id, e]));

// Map glyphs: . meadow  = road  F forest  H hill  ^ spire  ~ water  B bridge
// R ruins  # rampart  L emberflow  % bramble  C aetherite  S shrine
function mission(id, title, biome, objective, deploy, map, foes, intro, reward) {
  return { id, title, biome, objective, deploy, map, foes, intro, reward };
}
export const MISSIONS = [
  mission(1,'I · The Cartographer\'s Road','verdant',{type:'rout',text:'Rout the Hollow host'},
    ['knight','ranger','oracle','alchemist','lancer'],
    ['....FF......','..F....~~...','....==.~~.R.','FF..==.BB...','....==.~~.F.','.R..==.~~...','..F....~~.H.','....FF......'],
    [['husk',8,1],['husk',9,3],['gloomArcher',10,2],['husk',8,5],['imp',10,6]],
    'The road off the edge of the chart is not empty. Draw it anyway.',120),
  mission(2,'II · Bridge of Reeds','river',{type:'rout',text:'Hold the bridge — rout all foes'},
    ['knight','ranger','storm','oracle','assassin','lancer'],
    ['..F..~~..F..','....F~~.....','.H...~~..R..','=====BB=====','..R..~~...H.','....F~~..F..','.F...~~.....','....H~~..F..'],
    [['husk',9,1],['gloomArcher',10,3],['cultist',9,5],['serpent',8,6],['husk',10,6],['imp',9,0]],
    'One bridge, two banks, and something chanting on the far side.',160),
  mission(3,'III · The Sunken Atlas','swamp',{type:'seize',text:'Seize the shrine (end a hero\'s turn on it)'},
    ['knight','druid','ranger','warden','alchemist','assassin'],
    ['.%..~~..%...','..%%~~..F.R.','.F..~~......','....BB..%%..','.%..~~....S.','..F.~~..R...','....~~.%..F.','.R..~~......'],
    [['serpent',7,2],['acolyte',9,3],['husk',8,5],['serpent',10,6],['gloomArcher',10,1],['bat',8,0]],
    'A drowned atlas still points somewhere. The shrine remembers.',200),
  mission(4,'IV · Emberfall Foundry','ember',{type:'rout',text:'Rout the foundry guard'},
    ['knight','storm','warden','artificer','oracle','lancer'],
    ['..R..LL..R..','.F...LL.....','...##LL##...','..R..BB..R..','.....LL.....','.H...LL...H.','...R.LL.R...','..F..LL..F..'],
    [['brute',8,3],['imp',9,1],['imp',9,6],['cultist',10,4],['mortar',11,2],['husk',8,5]],
    'They are forging blank pages into armor. Stop the press.',240),
  mission(5,'V · Frostmere Crossing','frost',{type:'survive',rounds:5,text:'Survive 5 rounds — reinforcements come'},
    ['ranger','storm','druid','knight','seer','assassin'],
    ['..F..~~..F..','.H...~~...H.','....F~~..R..','=====BB=====','..R..~~..F..','....H~~.....','.F...~~..H..','....F~~..F..'],
    [['boneLancer',9,2],['wraith',10,4],['gloomArcher',10,1],['husk',8,5],['bat',9,6],['cultist',11,3]],
    'The ice holds. Barely. Hold with it until the thaw bell.',280),
  mission(6,'VI · The Gilded Dunes','desert',{type:'rout',text:'Rout the dune raiders'},
    ['lancer','assassin','alchemist','oracle','artificer','ranger'],
    ['..H....R....','.R..%%....H.','....%%..F...','==....##....','....C....%%.','.H....R.....','...%%....H..','..R....C....'],
    [['duelist',8,3],['mortar',11,1],['gloomArcher',9,5],['brute',8,6],['imp',10,0],['serpent',9,2],['husk',10,6]],
    'Gold sand, older gold beneath, and raiders who know both.',320),
  mission(7,'VII · Sky-Isle of Bells','sky',{type:'seize',text:'Seize the bell shrine'},
    ['knight','seer','storm','lancer','warden','druid','artificer'],
    ['..C..~~..C..','.H...~~...H.','..R..BB..R..','.....~~..S..','.F...~~.....','..R..BB..R..','.H...~~...H.','..C..~~..C..'],
    [['wraith',8,1],['duelist',9,4],['cultist',10,2],['bat',8,6],['acolyte',10,5],['boneLancer',9,3],['golem',10,6]],
    'Seven bells, one silent. Ring the shrine back into the world.',380),
  mission(8,'VIII · Throne of the Unmapped','void',{type:'boss',text:'Defeat the Unmapped Sovereign'},
    ['knight','ranger','storm','oracle','assassin','seer','warden'],
    ['..C..##..C..','.R...LL...R.','..H..LL..H..','...R.BB.R...','.....LL.....','.H...LL...H.','..R..LL..R..','..C..##..C..'],
    [['sovereign',9,3],['wraith',8,1],['duelist',8,5],['cultist',10,1],['acolyte',10,6],['mortar',11,4],['bat',7,3]],
    'Beyond the last meridian sits the thing that erases maps. End it.',600),
];
export const LOOT_TABLE = [
  { id:'sunsteel', name:'Sunsteel Edge', icon:'⚔', desc:'+3 ATK to the whole company, forever.', apply:'atk' },
  { id:'aegisCharm', name:'Aegis Charm', icon:'⬟', desc:'Every hero starts each battle with a 10 shield.', apply:'shield' },
  { id:'windBoots', name:'Windstep Boots', icon:'»', desc:'+1 movement to the whole company.', apply:'mov' },
  { id:'starLens', name:'Star Lens', icon:'★', desc:'+3 MAG to the whole company, forever.', apply:'mag' },
  { id:'heartwood', name:'Heartwood Core', icon:'♥', desc:'+8 max HP to the whole company.', apply:'hp' },
  { id:'goldCache', name:'Cartographer\'s Cache', icon:'◎', desc:'+250 gold, no questions asked.', apply:'gold' },
];
export const MODES = [
  { id:'campaign', name:'Campaign', desc:'8 missions to the Throne of the Unmapped.' },
  { id:'skirmish', name:'Skirmish', desc:'A fresh random battlefield, rout the foe.' },
  { id:'daily', name:'Daily Seed', desc:'Today\'s chart — same map for every cartographer.' },
  { id:'endless', name:'Endless Meridian', desc:'Wave after wave. How many rounds can you hold?' },
];
export const HERO_SPAWNS = [[1,1],[1,3],[1,5],[0,2],[0,4],[0,6],[2,3],[2,5]];
export const FEATURE_LINE = '11 classes · 33 abilities · 14 enemy kinds · 8 missions · 4 modes';
