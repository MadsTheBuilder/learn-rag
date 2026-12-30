/* Routes: #l<lesson>-<step>, #lab, #practice, #p<exercise>, #pick, #blueprint-<stage>, #cheatsheet */
const $ = s => document.querySelector(s), app = $('#app');
const store = {
  all: (() => { try { return JSON.parse(localStorage.ragCourse) || {}; } catch { return {}; } })(),
  set(k, v) { this.all[k] = v; try { localStorage.ragCourse = JSON.stringify(this.all); } catch { /* private window: keep in memory */ } }
};
const MODS = [['Foundations', '#d3ad72'], ['Build it', '#4a9e52'], ['Types of RAG', '#7d5fc4'], ['Prove it', '#e07b45'], ['Run it', '#2f7fc0'], ['Design lab', '#c2527a']];
const TABS = [['l1-1', 'Learn'], ['lab', 'Lab'], ['practice', 'Practice'], ['blueprint-1', 'Blueprint'], ['cheatsheet', 'Cheatsheet'], ['design', 'Design']];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
let paused = REDUCED, shown = '';

const ready = n => ['p', 's'].every(k => (store.all[`g${n}${k}`] || '').trim().length >= 25);
const seeLink = (l, s) => `<a class="btn" style="font-size:12.5px;padding:3px 9px" href="#l${l}-${s}">See lesson ${l}, step ${s}</a>`;
const hud = (names, vals) => (names || []).map((n, i) => {
  const [v, t] = [].concat(vals && vals[i] || '–');
  return `<div class="metric ${t ? 't-' + t : ''}"><span>${n}</span><b>${esc(v)}</b></div>`;
}).join('');
const panel = p => !p ? '' : `<div class="panel"><h4>${p[0]}</h4>${p.slice(1).map(r => { const h = r[0][0] === '*' ? 'hi' : r[0][0] === '!' ? 'no' : ''; return `<div class="${h}">${r.map((c, i) => `<span>${i || !h ? c : c.slice(1)}</span>`).join('')}</div>`; }).join('')}</div>`;

function sceneCard(nodes, step, names, before) {
  const s = drawScene(nodes, step, before);
  return `<div class="scene"><div class="hud">${hud(names, step.m)}<span class="ctl"><button class="btn" data-do="replay" type="button">Replay</button><button class="btn" data-do="pause" type="button">${paused ? 'Play' : 'Pause'}</button></span></div>${panel(step.panel)}${s.svg}<div class="foot">${s.kinds.map(k => `<span><i style="background:${DOT[k]}"></i>${DOT_NAME[k]}</span>`).join('')}${s.two ? '<span>⟷ asks, then gets a reply</span>' : ''}<span>Example numbers, unless a source is named</span></div></div>`;
}
const syncMotion = () => document.querySelectorAll('.scene svg').forEach(s => paused ? s.pauseAnimations() : s.unpauseAnimations());

const NOTE = { key: 'Key idea', good: 'Good to know', watch: 'Watch out' };
const words = s => `${s.b}${s.note ? `<div class="note ${s.note[0]}"><b>${NOTE[s.note[0]]}</b>${s.note[1]}</div>` : ''}${s.chg ? `<div class="chg"><b>What changed</b>${s.chg.map(c => `<div data-s="${c[0]}">${c.slice(2)}</div>`).join('')}</div>` : ''}${s.src ? `<p class="src">Source: ${s.src.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join(', ')}</p>` : ''}`;
const head = (crumb, l) => `<p class="crumb">${crumb}</p><div class="head"><div><h1>${l.title}</h1><p>${l.sub}</p></div><div class="chips">${(l.chips || []).map((c, i) => `<span class="chip ${['TRADE-OFF', 'SOLUTION', 'INSIGHT'][i]}">${c}</span>`).join('')}</div></div>`;
const rail = (steps, cur, base) => `<div class="card rail" role="group" aria-label="Steps">${steps.map((s, i) => `<button type="button" data-go="${base}-${i + 1}" class="${i <= cur ? 'seen' : ''}" ${i === cur ? 'aria-current="step"' : ''}><i>${i + 1}</i>${s.nav}</button>`).join('')}</div>`;

function gate(n, l) {
  const g = l.gate, box = (k, t, hint) => `<label for="g${n}${k}">${t}</label><textarea id="g${n}${k}" placeholder="${esc(hint)}">${esc(store.all[`g${n}${k}`] || '')}</textarea>`;
  return `<p>Close the picture in your head and write it yourself. One or two sentences each. Don't scroll back yet.</p>${box('p', 'The problem', g.ask[0])}${box('s', 'The solution', g.ask[1])}
  <div id="model" ${ready(n) ? '' : 'hidden'}><div class="note good"><b>Compare with this</b>${g.model}</div><button class="btn" data-do="copy" data-n="${n}" type="button" style="margin-top:10px">Copy to check with an AI chat</button></div><p class="src" id="wait" ${ready(n) ? 'hidden' : ''}>Write both to unlock the comparison and the recap.</p>`;
}

function learn(n, k) {
  const l = LESSONS[n - 1], steps = l.steps; k = Math.min(k, steps.length);
  const s = steps[k - 1], prev = steps[k - 2], gateAt = steps.findIndex(x => x.tag === 'YOUR TURN') + 1;
  if (k > gateAt && !ready(n)) { location.hash = `l${n}-${gateAt}`; return; }
  if (k === steps.length) store.set('d' + n, 1);
  document.title = `${l.title} · RAG, step by step`;
  const done = LESSONS.filter((_, i) => store.all['d' + (i + 1)]).length;
  const side = MODS.map(([m, c], mi) => {
    const ls = LESSONS.map((x, i) => [x, i + 1]).filter(([x]) => x.mod === mi);
    return `<h3><i style="background:${c}"></i>${m}${ls.length ? `<small>${ls.filter(([, i]) => store.all['d' + i]).length}/${ls.length}</small>` : ''}</h3>` + ls.map(([x, i]) => `<a href="#l${i}-1" ${i === n ? 'aria-current="page"' : ''}>${store.all['d' + i] ? '✓' : i + '.'} <span>${x.title}</span></a>`).join('') + (m === 'Design lab' ? '<a href="#design">+ <span>Design your own system</span></a>' : '');
  }).join('');
  const last = k === steps.length, next = last ? (n < LESSONS.length ? [`l${n + 1}-1`, LESSONS[n].title] : ['lab', 'Go to the lab']) : [`l${n}-${k + 1}`, 'Next: ' + steps[k].nav];
  const warm = k === 1 && l.warm ? `<details class="note warm"><summary><strong>Warm-up:</strong> ${l.warm[0]}</summary>${l.warm[1]}</details>` : '';
  app.innerHTML = `<div class="learn"><nav class="side" aria-label="Lessons"><h2>Course <small>${done} / ${LESSONS.length}</small></h2>${side}</nav>
  <section class="card stage">${head(`${MODS[l.mod][0]} / Lesson ${n} of ${LESSONS.length}`, { ...l, chips: [l.mins + ' min', steps.length + ' steps'] })}${sceneCard(l.nodes, s, l.metrics, prev && prev.show)}${rail(steps, k - 1, 'l' + n)}</section>
  <aside class="right"><div class="card step"><div class="row"><span>Step ${k} of ${steps.length}</span><span class="chip ${s.tag.replace(' ', '')}">${s.tag[0] + s.tag.slice(1).toLowerCase()}</span></div><h2>${s.title}</h2>${warm}${s.tag === 'YOUR TURN' ? gate(n, l) : words(s)}
  <div class="nav"><button class="btn" type="button" data-go="l${n}-${k - 1}" ${k === 1 ? 'disabled' : ''}>← Back</button><button class="btn go" type="button" id="next" data-go="${next[0]}" ${k === gateAt && !ready(n) ? 'disabled' : ''}>${next[1]} →</button></div><p class="keys">← → step · R replay · Space pause</p></div>
  <div class="card goals"><h3>You'll learn</h3>${l.goals.map(([t, at]) => `<div class="${k >= at ? 'on' : ''}">${t}</div>`).join('')}</div></aside></div>`;
}

function blueprint(k) {
  const l = BLUEPRINT, s = l.steps[k - 1] || l.steps[0];
  app.innerHTML = `<div class="page"><h1>${l.title}</h1><p>${l.sub}</p><div class="two"><section class="card stage">${sceneCard(l.nodes, s, l.metrics, k > 1 ? l.steps[k - 2].show : '')}${rail(l.steps, k - 1, 'blueprint')}</section>
  <aside class="card step"><div class="row"><span>Stage ${k} of ${l.steps.length}</span></div><h2>${s.title}</h2>${words(s)}<div class="nav"><button class="btn" type="button" data-go="blueprint-${k - 1}" ${k === 1 ? 'disabled' : ''}>← Smaller</button><button class="btn go" type="button" data-go="blueprint-${k + 1}" ${k === l.steps.length ? 'disabled' : ''}>Grow it →</button></div></aside></div></div>`;
}

function practice() {
  const n = INCIDENTS.filter((_, i) => store.all['i' + (i + 1)]).length;
  app.innerHTML = `<div class="page"><h1>Fix the incident</h1><p>Something is broken. Pick a fix and watch what it does to the system. Wrong picks are worth trying too. ${n} of ${INCIDENTS.length} solved.</p>
  <div class="grid">${INCIDENTS.map((x, i) => `<a class="card tile" href="#p${i + 1}"><h3>${store.all['i' + (i + 1)] ? '✓ ' : ''}${x.title}</h3><p>${x.tease}</p><small>2 min</small></a>`).join('')}</div>
  <h2>Which RAG would you pick?</h2><p style="color:var(--mute)">Eight short cases, mixed up on purpose.</p><a class="btn go" href="#pick">Start the drill</a></div>`;
}
let tried = {};
function incident(n) {
  const x = INCIDENTS[n - 1], pick = tried[n], o = x.options[pick], s = o ? { ...x.start, ...o, title: x.title } : { ...x.start, title: x.title };
  app.innerHTML = `<div class="page"><p class="crumb"><a href="#practice">Practice</a> / ${n} of ${INCIDENTS.length}</p><h1>${x.title}</h1><div class="two" style="margin-top:12px"><section class="card stage">${sceneCard(x.nodes, s, x.metrics, o ? x.start.show : '')}</section>
  <aside class="card step"><p>${x.b}</p><h2>What do you do first?</h2>${x.options.map((q, i) => `<button type="button" class="btn opt ${pick === i ? (q.right ? 'right' : 'wrong') : ''}" data-pick="${i}" aria-pressed="${pick === i}">${'ABCD'[i]}. ${q.t}</button>`).join('')}
  <div aria-live="polite">${o ? `<div class="note ${o.right ? 'good' : 'watch'}"><b>${o.right ? "That's the fix" : 'Not this one'}</b>${o.why}</div>` : ''}</div>${o && o.right ? `<p style="margin-top:9px"><strong>Take away:</strong> ${x.take}</p><p style="margin-top:9px">${seeLink(...x.see)}</p>` : ''}
  <div class="nav"><button class="btn" type="button" data-do="undo" ${o ? '' : 'disabled'}>Undo</button><button class="btn go" type="button" data-go="${n < INCIDENTS.length ? 'p' + (n + 1) : 'pick'}">Next exercise →</button></div></aside></div></div>`;
}
let picks = {};
function drill() {
  const right = DRILL.filter((d, i) => picks[i] === d.a).length, all = Object.keys(picks).length;
  app.innerHTML = `<div class="page"><p class="crumb"><a href="#practice">Practice</a></p><h1>Which RAG would you pick?</h1><p>Pick the simplest one that does the job. First answer counts. ${all ? `${right} right out of ${all}.` : ''}</p>${DRILL.map((d, i) => `<div class="card labstep"><h3>${i + 1}. ${d.q}</h3><div class="chips" style="margin-top:9px">${PICKS.map((p, j) => `<button class="btn ${picks[i] === undefined ? '' : j === d.a ? 'right opt' : j === picks[i] ? 'wrong opt' : ''}" style="width:auto;margin:0" type="button" data-drill="${i}:${j}" ${picks[i] === undefined ? '' : 'disabled'}>${p}</button>`).join('')}</div>${picks[i] === undefined ? '' : `<div class="note ${picks[i] === d.a ? 'good' : 'watch'}">${d.why}</div>`}</div>`).join('')}<button class="btn" data-do="redrill" type="button">Start again</button></div>`;
}

function lab() {
  const R = RESULTS, m = Object.entries(R.summary), i = store.all.lq | 0, row = R.rows[i];
  const mine = n => ready(n) ? esc(store.all[`g${n}s`]) : `<em>Not written yet. ${seeLink(n, LESSONS[n - 1].steps.length - 1)}</em>`;
  app.innerHTML = `<div class="page"><h1>Lab: build it on your PC</h1><p>About 30 minutes. One Python file, Ollama, no API keys. The lab proves what the lessons said, so do lessons 1 to 3 and 7 first.</p>${LAB.map((s, k) => `<div class="card labstep"><h3>Step ${k + 1}. ${s.t}</h3><p>${s.b}</p>${s.c ? `<pre>${esc(s.c)}</pre>` : ''}${s.see ? `<p><strong>You should see:</strong> ${s.see}</p>` : ''}<p class="src">Proves: ${s.proves}</p></div>`).join('')}
  <h2>Measured on the author’s PC</h2><p style="color:var(--mute);margin-bottom:9px">12 questions, 16 public chunks, ${R.embed === 'rag-embed' ? 'nomic-embed-text-v1.5' : R.embed} for vectors, llama3.1:8b as reranker. A tiny set, so read it as a demonstration, not a benchmark.</p>
  <div class="card scroll"><table><tr><th>Method</th><th>Recall@${R.k}</th><th>MRR</th></tr>${m.map(([k, [r, q]]) => `<tr><td>${k}</td><td><span class="bar" style="width:${r * 110}px"></span>${r.toFixed(2)}</td><td><span class="bar" style="width:${q * 110}px"></span>${q.toFixed(2)}</td></tr>`).join('')}</table></div>
  <h2><label for="lq" style="font-size:inherit">Look at one question</label></h2><select id="lq" class="btn" style="max-width:100%">${R.rows.map((r, j) => `<option value="${j}" ${j === i ? 'selected' : ''}>${esc(r.q)} (${r.kind})</option>`).join('')}</select>
  <div class="card scroll tight" style="margin-top:10px"><table><tr><th>Rank</th>${m.map(([k]) => `<th>${k}</th>`).join('')}</tr>${[0, 1, 2].map(r => `<tr><td>${r + 1}</td>${m.map(([k]) => { const c = row.top[k][r]; return `<td class="${row.need.includes(c) ? 'y' : ''}">${c || '–'}</td>`; }).join('')}</tr>`).join('')}</table></div><p class="src">Green = a chunk the answer needs: ${row.need.join(' + ')}</p>
  <h2>Your words, then the proof</h2><p style="color:var(--mute);margin-bottom:9px">Read this before Practice.</p><div class="card scroll"><table><tr><th>What you wrote</th><th>Lab step</th><th>What proved it</th></tr>${LABMAP.map(([n, st, p]) => `<tr><td>${mine(n)}</td><td>${st}</td><td>${p}</td></tr>`).join('')}</table></div></div>`;
}

const tbl = (h, rows) => `<div class="card scroll cards"><table><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => `<td data-l="${h[i]}">${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
function cheats() {
  const L = ([l, s]) => seeLink(l, s);
  app.innerHTML = `<div class="page"><h1>RAG on a page</h1><p>For when you know it but need it in front of you.</p>
  <h2>Which one do I pick?</h2><p style="margin-bottom:9px">Start at the top. Move down only when your evaluation shows the row above failing.</p>${tbl(['Type', 'Pick it when', 'Skip it when', 'What it costs', ''], CHEAT.pick.map(r => [`<strong>${r[0]}</strong>`, r[1], r[2], r[3], L(r[4])]))}
  <h2>Symptom, cause, fix</h2>${tbl(['Symptom', 'Likely cause', 'First fix', ''], CHEAT.fail.map(r => [r[0], r[1], r[2], L(r[3])]))}
  <h2>What to measure</h2>${tbl(['Metric', 'Question it answers', 'Which half'], CHEAT.metrics)}
  <h2>Before you ship</h2><div class="card labstep"><ul>${CHEAT.ship.map(x => `<li>${x}</li>`).join('')}</ul></div>
  <h2>Words</h2>${tbl(['Word', 'Plain meaning'], CHEAT.words)}
  <h2>Sources and people</h2><div class="card labstep"><ul>${CHEAT.sources.map(([t, u, w]) => `<li><a href="${u}" target="_blank" rel="noopener">${t}</a>: ${w}</li>`).join('')}</ul></div></div>`;
}

function render() {
  const h = location.hash.slice(1) || (store.all.at || 'l1-1'), m = h.match(/^(l|p|blueprint-)(\d+)(?:-(\d+))?$/);
  const changed = h !== shown, from = changed && shown; shown = h;
  const group = h[0] === 'l' && h !== 'lab' ? 0 : h === 'lab' ? 1 : h[0] === 'b' ? 3 : h === 'cheatsheet' ? 4 : h === 'design' ? 5 : m || h === 'practice' || h === 'pick' ? 2 : 0;
  $('#tabs').innerHTML = TABS.map(([r, t], i) => `<a href="#${i ? r : /^l\d/.test(store.all.at) ? store.all.at : r}" ${i === group ? 'aria-current="page"' : ''}>${t}</a>`).join('');
  document.title = 'RAG, step by step';
  if (m && m[1] === 'l' && LESSONS[m[2] - 1]) { store.set('at', h); learn(+m[2], Math.max(1, +m[3] || 1)); }
  else if (m && m[1] === 'p' && INCIDENTS[m[2] - 1]) incident(+m[2]);
  else if (m && m[1] === 'blueprint-' && BLUEPRINT.steps[m[2] - 1]) blueprint(+m[2]);
  else (({ lab, practice, pick: drill, cheatsheet: cheats, design })[h] || (() => learn(1, 1)))();
  syncMotion();
  if (changed && group) scrollTo(0, 0);
  // on a phone the next diagram is above the button just tapped, so bring it back into view
  if (PHONE.matches && from && from[0] === h[0]) $(/-1$/.test(h) ? '.stage' : '.rail')?.scrollIntoView();
  const cur = document.querySelector('.rail [aria-current]');
  if (cur) cur.parentNode.scrollLeft = cur.offsetLeft - cur.parentNode.clientWidth / 2;
}

const act = {
  replay() { render(); },
  pause() { paused = !paused; syncMotion(); document.querySelectorAll('[data-do=pause]').forEach(b => b.textContent = paused ? 'Play' : 'Pause'); },
  undo() { delete tried[shown.slice(1)]; render(); },
  redrill() { picks = {}; render(); },
  copy(b) {
    const n = b.dataset.n, text = `RAG lesson ${n} (${LESSONS[n - 1].title}). Check my words, confirm or correct.\nProblem: ${store.all[`g${n}p`]}\nSolution: ${store.all[`g${n}s`]}`;
    navigator.clipboard.writeText(text).then(() => b.textContent = 'Copied. Paste it in the chat', () => b.textContent = 'Copy blocked. Select the text instead');
  }
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.go) location.hash = d.go;
  else if (d.do) act[d.do](b);
  else if (d.pick) { const n = shown.slice(1); tried[n] = +d.pick; if (INCIDENTS[n - 1].options[d.pick].right) store.set('i' + n, 1); render(); if (PHONE.matches) $('.stage').scrollIntoView(); }
  else if (d.drill) { const [i, j] = d.drill.split(':'); picks[i] = +j; const y = scrollY; render(); scrollTo(0, y); }
});
document.addEventListener('input', e => {
  const m = e.target.id.match(/^g(\d+)[ps]$/); if (!m) return;
  store.set(e.target.id, e.target.value);
  const ok = ready(m[1]); $('#model').hidden = !ok; $('#wait').hidden = ok; $('#next').disabled = !ok;
});
document.addEventListener('change', e => { if (e.target.id === 'lq') { store.set('lq', +e.target.value); const y = scrollY; render(); scrollTo(0, y); $('#lq').focus(); } });
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /TEXTAREA|SELECT|INPUT|BUTTON|SUMMARY|^A$/.test(e.target.tagName) && !/^Arrow/.test(e.key) || /TEXTAREA|SELECT|INPUT/.test(e.target.tagName)) return;
  const nav = document.querySelectorAll('.nav button');
  if (e.key === 'ArrowRight' && nav[1]) nav[1].click();
  else if (e.key === 'ArrowLeft' && nav[0] && nav[0].dataset.go) nav[0].click();
  else if (e.key === 'r') act.replay();
  else if (e.key === ' ' && $('[data-do=pause]')) { e.preventDefault(); act.pause(); }
});
const setTheme = t => { document.documentElement.dataset.theme = t; $('#theme').textContent = t === 'dark' ? 'Light' : 'Dark'; };
setTheme(store.all.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
$('#theme').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('theme', t); setTheme(t); };
addEventListener('hashchange', render);
PHONE.addEventListener('change', render);
render();
