// Every Dictionary page on the title screen's Dictionary: measured, and a few pictures.
// Run: node scripts/edge/run.mjs scripts/edge/dictionary.mjs (with npm run dev on port 5173).
export default async ({ go, ev, shot, clickSel, clickText, wait, log }) => {
  await go('http://localhost:5173/');
  await clickText('Dictionary');
  await wait(1200);
  const secs = await ev(`[...document.querySelectorAll('[data-sec]')].map((b) => b.dataset.sec)`);
  log('sections', secs);
  const bad = [];
  for (const sec of secs) {
    await clickSel(`[data-sec="${sec}"]`);
    await wait(200);
    let n = 0;
    for (;;) {
      const r = await ev(`(() => {
        const page = document.querySelector('.db__page--right');
        const over = [];
        const pr = page.getBoundingClientRect();
        for (const e of page.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (r.height && r.bottom > pr.bottom + 1) over.push(Math.round(r.bottom - pr.bottom)); }
        const left = document.querySelector('.db__page--left');
        const lr = left.getBoundingClientRect();
        for (const e of left.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (r.height && r.bottom > lr.bottom + 1) over.push('L' + Math.round(r.bottom - lr.bottom)); }
        const name = page.querySelector('h3')?.textContent;
        const next = document.querySelector('[data-step="1"]');
        return { name, over: over.length ? Math.max(...over.map((x) => Number(String(x).replace('L', '')))) : 0, scroll: document.documentElement.scrollHeight > innerHeight, last: next.disabled };
      })()`);
      if (r.over || r.scroll) bad.push(`${sec}: ${r.name} over by ${r.over}${r.scroll ? ' (page scrolls)' : ''}`);
      if (n === 0 && sec === 'facts') log(await shot('dict-facts-first'));
      n++;
      if (r.last) break;
      await clickSel('[data-step="1"]');
    }
    log(sec, n, 'pages');
  }
  // the longest fact page
  await clickSel('[data-sec="facts"]');
  await ev(`(() => { const b = [...document.querySelectorAll('[data-entry]')].find((x) => x.dataset.entry === 'AI04'); })()`);
  log('BAD', bad);
};
