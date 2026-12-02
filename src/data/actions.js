/*
  Battle actions (Version 1.6; design document "Battle System").

  What you can do in a fight. Every action either comes from a skill you hold
  (skill: 'portfolio') or is a basic action everyone has (skill: null). Its
  power comes from your attributes. The engine (src/engine/battle.js) picks
  which one to use each turn; you never choose.

  Fields:
    id, name, icon   icon is a Lucide name (src/ui/icons.js)
    skill            the skill that gives it, or null for a basic action
    kind             'attack'   uses your turn and fills the meter
                     'ally'     your Teammate: its own timer, fills the meter
                     'guard'    support: the next attack costs this % less
                     'recover'  support: Energy back
                     Support actions don't use your turn: when one is ready and
                     its moment has come, it happens just before your action.
    type             what sort of work it is. Each boss counts some types extra
                     and some less (`fits` in bosses.js):
                     technical, practical, presentation, team, creative, steady
    power            { base, per: { attribute: amount }, max }
                     = base + amount x attribute for each (+ max caps it).
                     Attack: how much it adds to the meter. Guard: the % taken
                     off the next attack. Recover: Energy.
    every            how many of your turns between uses. 1 = every turn.
                     An attack is first ready on your `every`-th turn (Show
                     Portfolio: turn 3, 6, 9...); a support action from turn 1.
    when             support only: 'hitComing' (the boss is charging an attack
                     that costs Energy) or { energyBelowPct } (Energy is low)
    text             one line for the tooltip, the Dictionary and the "why" card

  The engine uses an attack only when it is ready and nothing ready adds more,
  so an action can never make you weaker. Write Code is always ready.
*/

export const ACTIONS = [
  {
    id: 'writeCode',
    name: 'Write Code',
    icon: 'code-xml',
    skill: 'programming',
    kind: 'attack',
    type: 'technical',
    power: { base: 3, per: { knowledge: 1.2 } },
    every: 1,
    text: 'Your basic action, every turn. 3 + 1.2 x Knowledge.',
  },
  {
    id: 'debug',
    name: 'Debug',
    icon: 'bug',
    skill: null,
    kind: 'attack',
    type: 'practical',
    power: { base: 2, per: { experience: 1.4 } },
    every: 2,
    text: 'Find what is actually broken. Every 2nd turn. 2 + 1.4 x Experience.',
  },
  {
    id: 'pitchIdea',
    name: 'Pitch an Idea',
    icon: 'lightbulb',
    skill: null,
    kind: 'attack',
    type: 'creative',
    power: { base: 2, per: { creativity: 1.4, charisma: 0.4 } },
    every: 3,
    text: 'Suggest something nobody had thought of. Every 3rd turn. 2 + 1.4 x Creativity + 0.4 x Charisma.',
  },
  {
    id: 'stayOnTrack',
    name: 'Stay on Track',
    icon: 'list-checks',
    skill: null,
    kind: 'guard',
    type: 'steady',
    power: { base: 0, per: { discipline: 3 }, max: 40 },
    every: 4,
    when: 'hitComing',
    text: 'Plan before it hits: the next attack costs less. Every 4th turn, free. 3% x Discipline (at most 40%).',
  },
  {
    id: 'regroup',
    name: 'Regroup',
    icon: 'life-buoy',
    skill: null,
    kind: 'recover',
    type: 'steady',
    power: { base: 0, per: { adaptability: 1.2 } },
    every: 5,
    when: { energyBelowPct: 40 },
    text: 'Step back, breathe, adjust. While your Energy is under 40%: Energy back every 5th turn, free. 1.2 x Adaptability.',
  },
  {
    id: 'showPortfolio',
    name: 'Show Portfolio',
    icon: 'presentation',
    skill: 'portfolio',
    kind: 'attack',
    type: 'presentation',
    power: { base: 4, per: { projects: 1.6, creativity: 0.5 } },
    every: 3,
    text: 'Show finished work. Every 3rd turn. 4 + 1.6 x Portfolio strength + 0.5 x Creativity.',
  },
  {
    id: 'present',
    name: 'Present',
    icon: 'mic',
    skill: 'publicSpeaking',
    kind: 'attack',
    type: 'presentation',
    power: { base: 3, per: { charisma: 1.2 } },
    every: 2, // Version 1.11: every 3rd turn -> every 2nd (Charisma did a third of what Knowledge does)
    text: 'Stand up and explain it to the room. Every 2nd turn. 3 + 1.2 x Charisma.',
  },
  {
    // Version 1.9: the one new action, from the Research skill. Discipline now
    // counts on the attack side too (it was only Stay on Track).
    id: 'lookItUp',
    name: 'Look It Up',
    icon: 'search',
    skill: 'research',
    kind: 'attack',
    type: 'technical',
    power: { base: 2, per: { knowledge: 0.8, discipline: 1.2 } },
    every: 3,
    text: 'Find the paper, the docs, the answer someone already wrote. Every 3rd turn. 2 + 0.8 x Knowledge + 1.2 x Discipline.',
  },
  {
    id: 'teammate',
    name: 'Teammate',
    icon: 'users',
    skill: 'teamwork',
    kind: 'ally',
    type: 'team',
    power: { base: 2, per: { charisma: 1.1 } }, // Version 1.11: 0.8 -> 1.1 per Charisma
    text: 'A teammate works beside you on their own timer. 2 + 1.1 x Charisma.',
  },
];

// The order of the action types, and what each is called on screen.
export const ACTION_TYPES = {
  technical: 'technical',
  practical: 'hands-on',
  presentation: 'presentation',
  creative: 'creative',
  team: 'teamwork',
  steady: 'steady',
};
