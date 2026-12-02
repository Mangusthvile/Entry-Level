/*
  Borrow Money as a moment, not a button (Version 1.6, after review): when a
  required payment is due and you are short, a friend offers a loan on the
  watch. College: the end-of-year bills. The city: the rent, as you leave for
  the fight. The rules (how much, once a year / round, paying it back) stay in
  engine/college.js and engine/career.js (borrowStatus, borrow).

  Use:
    const offer = borrowOffer({ amount, short, what: 'your rent is due', due: 'when the next round starts' });
    openWatchEvent({ event: offer.event, replies: offer.replies, choose: (i) => { if (i === 0) borrow(s); return { close: true }; }, ... });
*/

import { moneyText } from './format.js';

export function borrowOffer({ amount, short, what, due }) {
  return {
    event: {
      name: 'A friend can help',
      sender: 'A friend',
      lead: `I heard ${what} and you're ${moneyText(short)} short. I can lend you ${moneyText(amount)}. Pay me back ${due}.`,
    },
    replies: [
      { label: `Borrow ${moneyText(amount)}`, ok: true, why: '', effectText: `+${moneyText(amount)} · due ${due}` },
      { label: 'No thanks', ok: true, why: '', effectText: "I'll manage." },
    ],
  };
}
