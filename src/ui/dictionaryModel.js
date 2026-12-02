/*
  What the Game Dictionary says (Version 1.2). No HTML here: this turns the
  game's data into plain entries, and src/ui/dictionaryView.js draws them.

    sections()        [{ id, name, icon, about, count }]
    entries(id)       [{ id, name, icon, sub, chips: [text], blocks: [{ h, lines: [text] }] }]

  Statistics and Skills are read from the same data the rules use (stats.js,
  skills.js), so the Dictionary can't disagree with the game. Unlike the Skills
  app on the watch, it lists EVERY skill with exact numbers and how to earn it.
*/

import { data } from '../data/index.js';

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// What an attribute does in a challenge: the battle actions it powers
// (data/actions.js, Version 1.6), plus a few rules that read it directly.
const ALSO = {
  charisma: 'Earns Professional Referral at 6. Halves "Will It Sell?" at 6.',
};
function inBattle(key) {
  const acts = data.actions.filter((x) => key in (x.power.per ?? {})).map((x) => `${x.name} (+${x.power.per[key]} per point)`);
  const line = acts.length ? `Powers ${acts.join(', ')}.` : 'No battle action uses it yet.';
  return ALSO[key] ? `${line} ${ALSO[key]}` : line;
}

// The Rulebook's "Battle actions" page, built from data/actions.js.
function actionsPage() {
  const lines = data.actions.map((x) => {
    const from = x.skill ? data.skills.find((k) => k.id === x.skill).name : 'basic';
    return `${x.name} (${from}, ${data.actionTypes[x.type]}): ${x.text}`;
  });
  return { id: 'actions', name: 'Battle actions', icon: 'scroll-text', sub: 'Rule', chips: [], blocks: [{ h: '', lines }] };
}

function statEntries() {
  const attrs = data.attributes.map((a) => {
    return {
      id: a.key, name: a.label, icon: a.key, sub: 'Attribute', chips: [],
      blocks: [
        { h: 'What it is', lines: [a.tip] },
        { h: 'In a challenge', lines: [inBattle(a.key)] },
        { h: 'Rules', lines: ['Never below 0. Having 0 never ends the run.'] },
      ],
    };
  });
  const more = {
    energy: ['In a challenge, 0 Energy loses.', 'Outside one, at 0 you must rest first.', 'Energy carries from one challenge to the next.'],
    money: ['Shown in dollars. Spending down to $0 is fine.', 'A required payment you cannot make is covered by family a limited number of times; after that the run ends.'],
    time: ['College: 8 a year, one for each month from September to April. The same for everyone.', 'Preparation: 4 to 6 a Round, for activities in the city.', 'Leftover Time is lost.'],
  };
  const res = data.resources.map((r) => ({
    id: r.key, name: r.label, icon: r.key, sub: 'Resource', chips: [],
    blocks: [{ h: 'What it is', lines: [r.tip] }, { h: 'Rules', lines: more[r.key] }],
  }));
  return [...attrs, ...res];
}

export const tagsOf = (k) => [...k.tags.classification, ...k.tags.function, cap(k.tags.scaling)];

// "The Architect (INTJ) and the Logician (INTP) start with it." for a personality skill.
function startsWith(id) {
  const types = data.personalityTypes.filter((t) => t.skills.includes(id)).map((t) => `the ${t.title} (${t.code})`);
  return `${types.length > 1 ? `${types.slice(0, -1).join(', ')} and ${types.at(-1)}` : types[0]} start${types.length > 1 ? '' : 's'} with it.`;
}

// Version 1.9: two lines the Dictionary writes from the data itself, so they
// can't disagree with the game: how each challenge counts a skill's action,
// and which events it makes likelier.
const ODDS_WORDS = {
  money: 'money trouble', aid: 'help with money', burnout: 'burnout', academic: 'academic', deadline: 'deadline',
  professional: 'career chance', recruiter: 'recruiter', help: 'someone asking for help', social: 'social',
  equipment: 'broken equipment', ai: 'AI', team: 'teamwork',
};
// "Show Portfolio: x1.5 Job Hunt, Pitch Meeting; x1.25 Technical Interview; not in Deadline..."
function countsLine(actionId) {
  const action = data.actions.find((x) => x.id === actionId);
  const fit = (b) => b.fits?.[action.type] ?? 1;
  const short = (b) => b.name.replace(/^The /, '');
  const values = [...new Set(data.bosses.map(fit))].filter((x) => x !== 1).sort((a, b) => b - a);
  const parts = values.map((x) => `${x === 0 ? 'not in' : `x${x}`} ${data.bosses.filter((b) => fit(b) === x).map(short).join(', ')}`);
  return parts.length ? `${action.name}: ${parts.join('; ')}.` : '';
}
function oddsLine(k) {
  const bits = Object.entries(k.eventOdds ?? {}).map(([tag, x]) => `${ODDS_WORDS[tag] ?? tag} events ${x === 0.5 ? 'half as likely' : `x${x}`}`);
  return bits.length ? `Events: ${bits.join(', ')}.` : '';
}

function skillEntries() {
  return data.skills.map((k) => ({
    id: k.id, name: k.name, icon: k.icon, sub: `${cap(k.type)} · ${data.skillGroups.find((g) => g.id === k.group).name}`, chips: tagsOf(k),
    blocks: [
      { h: 'What it is', lines: [k.description, ...(k.merged?.length ? [`Also covers: ${k.merged.join(', ')}.`] : [])] },
      // Battle actions are part of the exact effects ('Battle Action "Write Code": ...').
      { h: k.battle ? 'Exact effects and battle actions' : 'Exact effects (no battle action)', lines: [...k.exact, ...(k.battle?.actions ?? []).map(countsLine), oddsLine(k)].filter(Boolean) },
      { h: 'How you earn it', lines: [k.acquisition.personality ? `${k.acquisition.text} ${startsWith(k.id)}` : k.acquisition.text] },
      { h: 'How you lose it', lines: [k.loss?.text ?? 'It cannot be lost.'] },
      { h: 'Scaling and limits', lines: [`Scaling: ${k.scaling} Fed by ${k.tags.association.join(', ')}.`, `Limits: ${k.limits}`] },
    ],
  }));
}

function tagEntries() {
  return data.dictionary.tags.map((t) => {
    const having = data.skills.filter((k) => tagsOf(k).includes(t.name)).map((k) => k.name);
    // Version 1.9: with 84 skills a tag can have 50; the page names the first 24.
    const SHOWN = 24;
    const list = having.length > SHOWN ? `${having.slice(0, SHOWN).join(', ')}, and ${having.length - SHOWN} more (search the Skills section for "${t.name}").` : having.join(', ');
    return {
      id: t.name, name: t.name, icon: 'tag', sub: t.category, chips: [],
      blocks: [{ h: 'Meaning', lines: [t.text] }, ...(having.length ? [{ h: `Skills with this tag (${having.length})`, lines: [list] }] : [])],
    };
  });
}

// Version 1.10: every fact and quote from the two papers, with its full source.
const TOPIC_ICONS = {
  college: 'graduation-cap', internships: 'briefcase', jobs: 'badge-dollar-sign', projects: 'hammer', development: 'code-xml',
  teamwork: 'users', ai: 'bot', games: 'gamepad-2', wellbeing: 'heart', vr: 'glasses',
};
function factEntries() {
  return data.facts.map((f) => {
    const src = data.sources.find((x) => x.id === f.source);
    const topic = data.factTopics.find((x) => x.id === f.topic);
    const paper = data.papers.find((x) => x.id === src.paper);
    return {
      id: f.id, name: f.title, icon: TOPIC_ICONS[f.topic], sub: data.factTypes[f.type], chips: [topic.name, f.id],
      blocks: [
        { h: data.factTypes[f.type], lines: [f.text] },
        { h: 'Source', lines: [`${src.cite}${src.link ? ` ${src.link}` : ''}`] },
        { h: 'Where it comes up', lines: [`${f.where}. From the ${paper.name}.`] },
      ],
    };
  });
}

// The facts a skill names, as a block for its page (Version 1.10).
export function skillFactBlock(k) {
  const f = k.facts?.length ? data.facts.find((x) => x.id === k.facts[0]) : null;
  if (!f) return null;
  const src = data.sources.find((x) => x.id === f.source);
  return { h: data.factTypes[f.type], lines: [`${f.text} (${src.name})`] };
}

const BUILDERS = {
  rulebook: () => {
    const rules = data.dictionary.rulebook.map((r) => ({ id: r.id, name: r.name, icon: 'scroll-text', sub: 'Rule', chips: [], blocks: [{ h: '', lines: r.text }] }));
    const at = rules.findIndex((r) => r.id === 'challenge') + 1;
    return [...rules.slice(0, at), actionsPage(), ...rules.slice(at)];
  },
  statistics: statEntries,
  skills: skillEntries,
  tags: tagEntries,
  facts: factEntries,
  terms: () => data.dictionary.terms.map((t) => ({ id: t.name, name: t.name, icon: 'book-a', sub: 'Term', chips: [], blocks: [{ h: '', lines: [t.text] }] })),
};

export function entries(sectionId) {
  return BUILDERS[sectionId]();
}

export function sections() {
  return data.dictionary.sections.map((s) => ({ ...s, count: entries(s.id).length }));
}
