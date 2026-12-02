// Every fact in the watch's result box after an event: does the box and its button stay inside the dial?
// Run: node scripts/edge/run.mjs scripts/edge/watch-facts.mjs (with npm run dev on port 5173).
export default async ({ go, ev, shot, wait, log }) => {
  await go('http://localhost:5173/');
  const res = await ev(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const st = await import('/src/state.js');
    st.newRun({ name: 'Sam', interest: 'software', finance: 'middleClass', type: 'INTJ' });
    const router = await import('/src/ui/router.js');
    router.showScreen('college');
    await sleep(1200);
    document.querySelector('.wtip [data-tip-close]')?.click();
    const W = await import('/src/ui/watch.js');
    const { data } = await import('/src/data/index.js');
    const ids = process_ids; const ROLL = process_roll;
    const out = [];
    for (const id of ids) {
      let closed = false;
      W.openWatchEvent({
        event: { name: 'A Test Event With a Long Name', sender: 'Someone', lead: 'Something happens and you have to decide what to do about it.' },
        replies: [{ label: 'Do the sensible thing', ok: true, why: '', effectText: '' }],
        choose: () => (ROLL ? { die: 4, success: true, rollText: 'Rolled 4 + 2 = 6. It worked, and better than you hoped.', effectText: 'Charisma +1 · Knowledge +1 · Energy -6', fact: id } : { die: null, effectText: 'Charisma +1 · Knowledge +1 · Energy -6', fact: id }),
        onClose: () => { closed = true; },
      });
      await sleep(1400);
      document.querySelector('.wev__reply')?.click(); if (ROLL) await sleep(1600);
      await sleep(900);
      const m = (() => {
        const screen = document.querySelector('.watch__screen').getBoundingClientRect();
        const r = screen.width / 2, cx = screen.left + r, cy = screen.top + r;
        const box = document.querySelector('.wev__result')?.getBoundingClientRect();
        const btn = document.querySelector('.wev__reply--go')?.getBoundingClientRect();
        // the corners of the box must be inside the round dial
        const inside = (x, y) => Math.hypot(x - cx, y - cy) <= r + 1;
        const corners = box ? [[box.left, box.top], [box.right, box.top], [box.left, box.bottom], [box.right, box.bottom]] : [];
        const out = corners.filter(([x, y]) => !inside(x, y)).length;
        const btnIn = btn ? inside(btn.left + btn.width / 2, btn.bottom) : false;
        return { out, btnIn, h: box ? Math.round(box.height) : 0 };
      })();
      if (m.out || !m.btnIn) out.push(id + ' ' + JSON.stringify(m));
      if (id === ids[0]) window.__first = true;
      document.querySelector('.wev__reply--go')?.click();
      await sleep(500);
    }
    return out;
  })()`.replace('process_ids', JSON.stringify(process.env.IDS ? process.env.IDS.split(',') : [])).replace('process_roll', process.env.ROLL ? 'true' : 'false'));
  log('BAD', JSON.stringify(res));
};
