// Every Rulebook page beside the watch in a run (the watch's Dictionary app): does each fit?
// Run: node scripts/edge/run.mjs scripts/edge/rulebook-beside-watch.mjs (with npm run dev on port 5173).
export default async ({ go, ev, shot, wait, log }) => {
  await go('http://localhost:5173/');
  const r = await ev(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const st = await import('/src/state.js');
    st.newRun({ name: 'Sam', interest: 'software', finance: 'middleClass', type: 'INTJ' });
    const router = await import('/src/ui/router.js');
    router.showScreen('college');
    await sleep(1200);
    const apps = await import('/src/ui/watchApps.js');
    const { entries } = await import('/src/ui/dictionaryModel.js');
    const bad = [];
    for (const id of entries('rulebook').map((e) => e.id)) {
      apps.openApps({ app: 'dictionary', entry: id });
      await sleep(350);
      const side = document.querySelector('.side');
      const box = side.getBoundingClientRect();
      let over = 0;
      for (const e of side.querySelectorAll('*')) { const b = e.getBoundingClientRect(); if (b.height) over = Math.max(over, b.bottom - innerHeight, b.bottom - box.bottom); }
      if (over > 1 || side.scrollHeight > side.clientHeight + 2) bad.push(id + ' ' + Math.round(over));
    }
    apps.openApps({ app: 'dictionary', entry: 'watch' });
    await sleep(400);
    return bad;
  })()`);
  log('BAD', JSON.stringify(r));
  log(await shot('book-watch'));
};
