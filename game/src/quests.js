// quests.js — the lantern route: a five-chapter quest chain that walks the
// player across the whole vale, plus the small talk of everyone who lives here.

export const QUESTS = [
  {
    id: 'mayor',
    title: 'Chapter I — The Mayor\u2019s Worry',
    objective: 'Speak with Mayor Bram in Emberfall Town',
    target: { x: 760, y: 1120 },
    talkTo: 'bram',
    lines: [
      ['Mayor Bram', 'Lanternkeeper! Thank the stars. The Starspire beacon went dark three nights ago, and the vale has felt\u2026 watched.'],
      ['Mayor Bram', 'Its light was fed by ember shards scattered when the old lantern fell. Gather 3 shards from the meadows, then take them north to Mira at the Gale Windmill.'],
      ['You', 'On foot, by horse or by boat \u2014 I\u2019ll cross the whole vale if I must.'],
    ],
  },
  {
    id: 'shards',
    title: 'Chapter I — Ember Shards',
    objective: 'Gather ember shards in the meadows',
    need: { kind: 'shards', count: 3 },
    target: { x: 520, y: 1420 },
  },
  {
    id: 'mira',
    title: 'Chapter II — The Miller\u2019s Wolves',
    objective: 'Bring the shards to Mira at the Gale Windmill',
    target: { x: 1210, y: 640 },
    talkTo: 'mira',
    lines: [
      ['Mira the Miller', 'Three shards, still warm. You really are the lanternkeeper\u2019s heir.'],
      ['Mira the Miller', 'But wolves have denned by my grain road. Drive off 3 of them \u2014 click or press Space to swing your lantern staff. They circle, then crouch and flash their eyes before lunging: press F to dodge-roll through the lunge, then strike a flashing wolf for double counter damage. Gather moonherbs and press C to craft a healing tonic, Q to drink it.'],
    ],
  },
  {
    id: 'wolves',
    title: 'Chapter II — Drive Off the Wolves',
    objective: 'Drive off wolves near the windmill road',
    need: { kind: 'wolves', count: 3 },
    target: { x: 1280, y: 700 },
  },
  {
    id: 'shrine',
    title: 'Chapter III — Mothlight Shrine',
    objective: 'Light the 3 braziers at Mothlight Shrine',
    need: { kind: 'braziers', count: 3 },
    target: { x: 560, y: 500 },
    lines: [
      ['Old Odo', 'Hush. The moths are listening. Light my three braziers, child, and the shrine will remember the way east.'],
    ],
    talkTo: 'odo',
  },
  {
    id: 'harbor',
    title: 'Chapter IV — Across the Water',
    objective: 'Sail from Lantern Harbor and speak with Selin',
    target: { x: 2280, y: 1900 },
    talkTo: 'selin',
    lines: [
      ['Selin of the Harbor', 'The shrine smoke rose straight as a mast this morning. The vale is waking, lanternkeeper.'],
      ['Selin of the Harbor', 'Take my boat whenever you like \u2014 press E at the dock. The tower pass is east, past Whisper Grove. Mind the wolves, and light that beacon!'],
    ],
  },
  {
    id: 'tower',
    title: 'Chapter V — The Starspire Beacon',
    objective: 'Climb to Starspire Tower and relight the beacon (press E)',
    target: { x: 2860, y: 430 },
    need: { kind: 'beacon', count: 1 },
  },
  {
    id: 'free',
    title: 'The Vale Is Lit',
    objective: 'Free roam: find all 12 ember shards and enjoy the vale',
    target: null,
  },
];

export const SMALL_TALK = {
  pip: [
    ['Pip', 'I counted 41 lanterns on the road today. Tomorrow I\u2019ll count the moths!'],
    ['Pip', 'Your horse is called Biscuit. I decided. He looks like a Biscuit.'],
  ],
  wren: [
    ['Wren', 'Press M for the big map. The dotted gold line is your route \u2014 it never lies.'],
    ['Wren', 'At night the fireflies gather by the river. Best show in the vale, and it\u2019s free.'],
  ],
  tomas: [
    ['Farmer Tomas', 'Wheat\u2019s high, river\u2019s kind. If the beacon lights again, I\u2019ll bake for the whole town.'],
    ['Farmer Tomas', 'Hold Shift to run, but mind your stamina bar. Biscuit the horse never tires, though.'],
  ],
  juno: [
    ['Juno', 'Whisper Grove hums when the wind is right. Stand still and listen sometime.'],
    ['Juno', 'The ruins under the lake were a lantern hall once. Sail over them at dusk \u2014 they glow.'],
  ],
  bram: [['Mayor Bram', 'The whole town is behind you, lanternkeeper.']],
  mira: [['Mira the Miller', 'Wind\u2019s fair today. The sails are singing.']],
  odo: [['Old Odo', 'The moths say hello. They rarely bother.']],
  selin: [['Selin of the Harbor', 'Boat\u2019s yours. Bring her back with stories.']],
  fenn: [
    ['Fenn the Fisher', 'Press F at the jetty to cast. When the bobber flashes, press F again \u2014 fast!'],
    ['Fenn the Fisher', 'Golden koi? One in seven, maybe. Selin trades a tonic for one.'],
  ],
  alba: [
    ['Alba', 'Star motes drift where the roads don\u2019t go. Twenty-four of them. I\u2019ve found three.'],
    ['Alba', 'Your journal \u2014 press J \u2014 keeps count of everything. Landmarks too.'],
  ],
  rowan: [
    ['Rowan', 'The grove path forks three ways. Every fork pays: motes, herbs, or trouble.'],
    ['Rowan', 'Ember the fox follows lanternkeepers. She digs up moonherbs. Good girl.'],
  ],
  sable: [
    ['Sable', 'Fourteen named places in this vale. Walk close and the journal names them for you.'],
    ['Sable', 'Crystal Hollow glitters east of the lake. Go at dusk. Trust me.'],
  ],
};

export const CONTROLS = [
  ['W A S D / Arrows', 'Move'],
  ['Shift', 'Run (stamina)'],
  ['E', 'Talk · interact · mount horse · board boat'],
  ['Click / Space', 'Swing lantern staff'],
  ['C / Q', 'Craft tonic (3 moonherbs) / drink it'],
  ['F', 'Dodge roll (fish at jetties)'],
  ['J', 'Traveller\u2019s journal'],
  ['M / N / Esc', 'Map of the vale · sound · close'],
];
