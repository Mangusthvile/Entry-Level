// A whole run played through the real screens with DOM clicks: the run is started by
// script, then four college years, graduation, five rounds of city and challenge, the ending.
// Run: node scripts/edge/run.mjs scripts/edge/play.mjs (with npm run dev on port 5173).
// Logs what happened and any page errors (run.mjs prints those at the end).
const CHAR = JSON.parse(process.env.CHAR ?? '{"name":"Bot","interest":"games","finance":"middleClass","type":"ENFP"}');
export default async ({ go, ev, shot, wait, log, measure }) => {
  await go('http://localhost:5173/');
  const result = await ev(`(async () => {
    const CHAR = ${JSON.stringify(CHAR)};
    const out = [];
    const push = out.push.bind(out);
    out.push = (...a) => { console.log('@', ...a); return push(...a); };
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => [...document.querySelectorAll(s)];
    const screen = () => document.body.dataset.screen;
    const until = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = fn(); if (v) return v; await sleep(120); } return null; };
    const visible = (e) => e && !e.closest('[hidden]') && e.getBoundingClientRect().width > 0;
    // Close tutorial notes as they come (they never block clicks, but keep the screen clear).
    const tipCloser = setInterval(() => $('.wtip [data-tip-close]')?.click(), 400);
    // An event on the watch: pick the first reply that can be picked, then the button back.
    async function answerWatch(tag) {
      let steps = 0;
      while (document.body.classList.contains('has-event') && steps < 12) {
        steps++;
        const go = $$('.wev__reply--go').find(visible);
        if (go) { go.click(); await sleep(700); continue; }
        const r = $$('.wev__reply:not(.wev__reply--go)').find((b) => visible(b) && !b.disabled);
        if (r) { r.click(); await sleep(2600); continue; }
        await sleep(400);
      }
      if (steps) out.push(tag + ': answered a message in ' + steps + ' clicks');
    }
    const st = await import('/src/state.js');
    st.newRun(CHAR);
    const router = await import('/src/ui/router.js');
    router.showScreen('college');
    await sleep(1500);
    // ---------------- college
    let guard = 0;
    while (screen() === 'college' && guard++ < 200) {
      await answerWatch('college');
      if (screen() !== 'college') break;
      const s = st.state;
      // something to do: classes first, then the other places in turn
      let did = false;
      // Short for this year's bill: a job first (a sensible player would).
      const C = await import('/src/engine/college.js');
      const short = C.billStatus(s).short > 0;
      const cats = $$('.cm-pin:not(.is-closed)').map((p) => p.dataset.cat).sort((a, b) => (short ? (b === 'employment') - (a === 'employment') : 0));
      for (const cat of cats) {
        if (s.college.timeLeft <= 0) break;
        $('.cm-pin[data-cat="' + cat + '"]').click(); await sleep(250);
        const depts = $$('[data-dept]').map((b) => b.dataset.dept);
        for (const dept of depts.length ? depts : [null]) {
          if (dept) { $('[data-dept="' + dept + '"]').click(); await sleep(200); }
          const row = $$('.cm-row').find((r) => r.getAttribute('aria-disabled') !== 'true');
          if (row) { row.click(); await sleep(2200); await answerWatch('activity'); did = true; break; }
        }
        if (did) break;
      }
      if (!did) {
        const end = $('[data-end-year]');
        if (!end) { out.push('no End year button'); break; }
        end.click(); await sleep(600);
        if ($('[data-end-year]') && $('[data-cancel-end]')) { $('[data-end-year]').click(); await sleep(600); }
        await answerWatch('year end');
        await sleep(800);
        out.push('ended year, now ' + screen() + ' year ' + st.state.college.year + ' GPA ' + (st.state.college.classes.length ? 'set' : '-'));
      }
    }
    out.push('after college: ' + screen());
    if (CHAR.boost) Object.assign(st.state.stats, { knowledge: 24, charisma: 12, experience: 12, discipline: 10, creativity: 10, maxEnergy: 140, energy: 140 });
    if (screen() === 'graduation') { $('[data-action="career"]').click(); await sleep(1500); }
    // ---------------- career
    guard = 0;
    while (['prep', 'fight'].includes(screen()) && guard++ < 300) {
      await answerWatch('city');
      if (screen() === 'prep') {
        const r = st.state.career.round;
        if (r && r.timeLeft > 0) {
          const places = $$('[data-place]').filter((p) => p.dataset.place !== 'hq');
          let did = false;
          for (const id of places.map((p) => p.dataset.place).sort(() => Math.random() - 0.5)) {
            const p = $('[data-place="' + id + '"]'); if (!p) continue;
            p.click(); await sleep(400);
            const a = $$('.ax[data-act]').find((b) => b.getAttribute('aria-disabled') !== 'true');
            if (a) { a.click(); await sleep(900); await answerWatch('place'); did = true; }
            $('[data-city]')?.click(); await sleep(300);
            if (did) break;
          }
          if (did) continue;
        }
        if (!$('[data-go]')) { $('[data-hq]')?.click(); await sleep(500); }
        const go = $('[data-go]');
        if (go) { go.click(); await sleep(500); }
        if ($('[data-go]')) { $('[data-go]').click(); await sleep(500); }
        await answerWatch('leaving');
        await sleep(1500);
        continue;
      }
      if (screen() === 'fight') {
        await until(() => $('[data-act="start"]'), 4000);
        $('[data-act="start"]')?.click(); await sleep(300);
        $('[data-act="skip"]')?.click();
        await sleep(2500);
        const cont = await until(() => $$('[data-act="continue"]').find((b) => visible(b) && !b.disabled), 8000);
        cont?.click();
        await sleep(1500);
        const next = await until(() => $('[data-why-act]'), 5000);
        out.push('fight ' + (st.state.career.bossIndex + 1) + ': ' + (next ? 'card, ' + $('.why__ribbon')?.textContent : 'no card (lost?)'));
        next?.click();
        await sleep(2000);
      }
    }
    clearInterval(tipCloser);
    out.push('ended on ' + screen() + ', stars ' + JSON.stringify(st.state.career.stars) + ', facts seen ' + (st.state.factsSeen?.length ?? 0));
    return out;
  })()`);
  log(result.join('\n'));
  log(await measure());
  log(await shot(`play-end-${CHAR.finance}`));
};
