/* Design board (#design): place parts from the lessons, connect them, get a check. Saved in the browser. */
// type: [group, shape, colour, title, subtitle, what it does, [lesson, step], LLM calls]
const PARTS = {
  user: ['Ask', 'user', 'orange', 'User', '', 'Asks the question and gets the answer.', [1, 1], 0],
  app: ['Ask', 'box', 'blue', 'App', 'your code', 'Runs the steps in order and enforces the rules, such as limits and permissions.', [1, 3], 0],
  rewriter: ['Ask', 'box', 'pink', 'Rewriter', 'small LLM', 'Turns a messy question into one or more clear searches.', [4, 2], 1],
  router: ['Ask', 'box', 'pink', 'Router', 'picks a path', 'Labels the question and sends it down the cheapest path that can answer it.', [5, 5], 1],
  query: ['Ask', 'docs', 'stone', 'Query', '', 'One search text, when a question is split or reworded.', [4, 4], 0],
  index: ['Search', 'db', 'teal', 'Index', 'vectors', 'Finds the chunks closest in meaning. Always returns something, even when nothing fits.', [1, 3], 0],
  bm25: ['Search', 'db', 'gold', 'BM25', 'exact words', 'Finds exact words, names and codes.', [3, 2], 0],
  fusion: ['Search', 'box', 'orange', 'Fusion', 'RRF', 'Merges two result lists by position. Reads nothing.', [3, 4], 0],
  reranker: ['Search', 'box', 'pink', 'Reranker', 'reads pairs', 'Reads the question with each chunk and keeps the best few.', [3, 6], 0],
  graph: ['Search', 'box', 'green', 'Graph', 'who links to', 'Follows links between people, things and places.', [6, 2], 0],
  summaries: ['Search', 'docs', 'pink', 'Group', 'summaries', 'Summaries written in advance, for questions about everything at once.', [6, 3], 0],
  database: ['Search', 'db', 'purple', 'Database', 'SQL', 'Counts, sums and filters exact rows.', [6, 7], 0],
  other: ['Search', 'box', 'stone', 'Other source', 'web, ticket', 'A second place to look when the index has nothing.', [5, 3], 0],
  cache: ['Search', 'db', 'green', 'Cache', '', 'Returns a saved answer to a repeated question.', [8, 7], 0],
  grader: ['Decide', 'box', 'gold', 'Grader', 'good enough?', 'Judges whether the chunks are enough to answer. Needs a way out for "good" and one for "weak".', [5, 2], 1],
  agent: ['Decide', 'box', 'blue', 'Agent', 'LLM + loop', 'Searches, reads, and decides what to search next.', [5, 7], 1],
  stop: ['Decide', 'box', 'stone', 'Stop', 'I don\'t know', 'The limit in code. Ends a loop with "I don\'t know" or a person.', [5, 8], 0],
  llm: ['Answer', 'box', 'purple', 'LLM', 'writes', 'Writes the final answer from the question and the chunks.', [1, 6], 1],
  docs: ['Prepare', 'docs', 'gold', 'Docs', '', 'Your original documents.', [1, 2], 0],
  parser: ['Prepare', 'box', 'stone', 'Parser', 'file→text', 'Turns PDFs and tables into clean text.', [2, 7], 0],
  chunker: ['Prepare', 'box', 'orange', 'Chunker', 'cuts text', 'Cuts text into passages of one idea each.', [2, 2], 0],
  embedder: ['Prepare', 'box', 'green', 'Embedder', 'text→vector', 'Turns text into a vector that stands for its meaning.', [1, 4], 0],
  sync: ['Prepare', 'box', 'stone', 'Sync job', '', 'Keeps the index up to date, including deletes.', [8, 2], 0],
  golden: ['Test', 'docs', 'gold', 'Golden', 'set', 'Fixed questions with known good answers.', [7, 2], 0],
  searchtest: ['Test', 'box', 'green', 'Search test', 'plain code', 'Measures whether the right chunk arrived.', [7, 4], 0],
  judge: ['Test', 'box', 'pink', 'Judge', 'second LLM', 'Checks whether the answer is supported by the chunks.', [7, 6], 1],
  gate: ['Test', 'box', 'blue', 'Gate', 'ship or stop', 'Blocks a release when the scores drop.', [7, 9], 0],
  traces: ['Test', 'db', 'stone', 'Traces', '', 'Records how each answer was made.', [8, 8], 0],
  enter: ['In and out', 'box', 'blue', 'In', 'from outside', 'What this box receives from the board outside.', [1, 3], 0],
  leave: ['In and out', 'box', 'green', 'Out', 'to outside', 'What this box sends back to the board outside.', [1, 3], 0]
};
const CARRIES = { q: 'question', d: 'documents or chunks', a: 'answer or found text', x: 'weak or failed' };
const NOTES = [['question', 'q'], ['search', 'q'], ['chunks', 'd'], ['question + chunks', 'd'], ['answer', 'a'], ['good', 'a'], ['weak', 'x'], ['limit', 'x']];   // ready-made comments and their dot colour
const SEARCHES = ['index', 'bm25', 'graph', 'summaries', 'database', 'other'];

// an example is parts with positions (and a size), then arrows: from>to|label|carries, and "+" at the end = a reply comes back
const EXAMPLES = {
  'My JVC design, first version': ['user 90 270,index 420 90,rewriter 540 270,grader 700 110,stop 910 120,llm 700 384', 'user>index|how many projects in JVC|q,index>grader|chunks|d,grader>rewriter|weak|x,rewriter>index|question|q,grader>stop|stop after 5|x,grader>llm||a,llm>user|answer|a'],
  'My JVC design + counting': ['user 70 345 .8,router 195 185 .8,index 420 80 .8,database 405 270 .8,rewriter 555 235 .75,grader 715 85 .8,stop 940 235 .8,llm 715 384 .8', 'user>router|question|q,router>index|by meaning|q,router>database|count in JVC|q,database>llm|question + count|a,index>grader|question + chunks|d,grader>rewriter|weak + reason|x,rewriter>index|better search|q,grader>stop|after 5 tries|x,stop>llm|say I don\'t know|x,grader>llm|question + chunks|d,llm>user|answer|a'],
  'Plain RAG': ['user 90 240,app 330 240,index 620 110,llm 880 300', 'user>app|question|q+,app>index|search|q+,app>llm|question + chunks|d+'],
  'My feedback loop': ['user 90 300,rewriter 320 215,index 560 80,grader 850 110,llm 600 380,stop 880 350', 'user>rewriter|question|q,rewriter>index|better search|q,index>grader|question + chunks|d,grader>rewriter|weak + reason|x,grader>llm|good chunks|a,grader>stop|limit|x,llm>user|answer|a'],
  'Router + agent': ['user 90 300,router 300 215,index 560 75,grader 850 110,agent 560 235,llm 660 384,stop 890 330', 'user>router|question|q,router>index|simple|q,index>grader||d,grader>llm|good|a,grader>agent|weak|x,router>agent|hard|q,agent>index||q+,agent>llm||a,agent>stop|limit|x,llm>user|answer|a']
};
// ready-made insides: what you can load after opening a box
const INSIDES = {
  'Meaning search only': ['enter 90 235,embedder 350 235,index 610 235,leave 880 235', 'enter>embedder|question|q,embedder>index|question vector|q,index>leave|chunks|d'],
  'Hybrid search': ['enter 80 235,embedder 270 110,index 500 110,bm25 500 360,fusion 710 235,leave 910 235', 'enter>embedder|question|q,embedder>index|vector|q,enter>bm25|exact words|q,index>fusion|by meaning|d,bm25>fusion|by words|d,fusion>leave|one list|d'],
  'Hybrid search + reranker': ['enter 70 235 .8,embedder 235 90 .8,index 420 90 .8,bm25 420 370 .8,fusion 570 235 .8,reranker 750 100 .8,leave 925 235 .8', 'enter>embedder|question|q,embedder>index|vector|q,enter>bm25|exact words|q,index>fusion|by meaning|d,bm25>fusion|by words|d,fusion>reranker|question + top 50|d,reranker>leave|best 5|d']
};
const STARTER = { index: 'Meaning search only' };   // any other box opens with just In and Out
const canOpen = n => !['user', 'enter', 'leave'].includes(n.t);
const example = name => {
  const [ns, es] = EXAMPLES[name] || INSIDES[name], d = { nodes: {}, edges: [] };
  ns.split(',').forEach(s => { const [t, x, y, size] = s.split(' '); d.nodes[t + '1'] = { t, x: +x, y: +y, ...(size && { s: +size }) }; });
  es.split(',').forEach(s => { const [ends, label, k] = s.split('|'), [f, t] = ends.split('>'); d.edges.push({ f: f + '1', t: t + '1', label, k: k[0], two: k.endsWith('+') }); });
  return d;
};

const nameOf = n => n.name || PARTS[n.t][3];
const boardScene = d => ({
  nodes: Object.fromEntries(Object.entries(d.nodes).map(([id, n]) => [id, [n.x, n.y, PARTS[n.t][1], PARTS[n.t][2], nameOf(n), PARTS[n.t][4], n.s || 1]])),
  step: { title: 'Your design', show: Object.keys(d.nodes).join(' '), edges: d.edges.map(e => `${e.f}>${e.t}|${e.label.replace(/\|/g, '/')}|${e.two ? { q: 'qa', d: 'dqa', a: 'qa', x: 'qx' }[e.k] : e.k}`) }
});

/* ---- check my design ---- */
function facts(d) {
  const ids = Object.keys(d.nodes), type = id => d.nodes[id].t, all = t => ids.filter(i => type(i) === t);
  const next = (id, back) => d.edges.flatMap(e => e.f === id ? [e.t] : back && e.two && e.t === id ? [e.f] : []);
  const reach = (from, back, skip) => { const seen = new Set(), todo = next(from, back); while (todo.length) { const i = todo.pop(); if (!seen.has(i) && !(skip && type(i) === skip)) { seen.add(i); todo.push(...next(i, back)); } } return seen; };
  return {
    d, ids, all, next, reach, type,
    has: t => all(t).length > 0,
    // a loop = you can leave a box and come back to it. The answer going back to the user doesn't count.
    hasLoop: ids.some(i => type(i) !== 'user' && reach(i, false, 'user').has(i))
  };
}

const TOP_RULES = [
  g => g.has('user') ? '' : 'Nobody asks a question yet. Add a User.',
  g => g.has('llm') ? '' : 'Nothing writes the answer. Add an LLM.',
  g => g.has('user') && g.d.edges.length && !g.d.edges.some(e => g.type(e.t) === 'user' || e.two && g.type(e.f) === 'user') ? 'The answer never gets back to the User. Draw an arrow to them, or make their arrow two-way.' : '',
  g => { const s = g.ids.filter(i => SEARCHES.includes(g.type(i))); return s.length && g.has('llm') && !s.some(i => g.all('llm').some(l => g.reach(i, true).has(l))) ? 'The LLM never receives what the search found.' : ''; }
];
const INSIDE_RULES = [
  g => g.has('enter') ? '' : 'Nothing comes in. Add an In box.',
  g => g.has('leave') ? '' : 'Nothing goes back out. Add an Out box.',
  g => g.has('enter') && g.has('leave') && !g.all('enter').some(i => g.all('leave').some(o => g.reach(i, true).has(o))) ? 'There is no path from In to Out yet.' : '',
  g => g.ids.filter(i => SEARCHES.includes(g.type(i))).length > 1 && !['fusion', 'reranker', 'agent', 'router'].some(g.has) ? 'Two searches give two lists, and nothing merges them. Add Fusion.' : ''
];
const RULES = [
  g => { const lone = g.ids.filter(i => !g.d.edges.some(e => e.f === i || e.t === i)); return lone.length ? `Not connected to anything: ${lone.map(i => nameOf(g.d.nodes[i])).join(', ')}.` : ''; },
  g => g.all('grader').some(i => g.next(i).length < 2) ? 'A Grader needs two ways out: one for "good" and one for "weak".' : '',
  g => g.all('agent').some(i => !g.d.edges.some(e => e.two && (e.f === i && SEARCHES.includes(g.type(e.t)) || e.t === i && SEARCHES.includes(g.type(e.f))))) ? 'An Agent has to read what it finds. Give it a two-way arrow to something it can search.' : '',
  g => g.hasLoop && !g.has('stop') ? 'This design goes round in a loop and nothing ends it. Add a Stop box, so it gives up after a few tries.' : ''
];
const parts = d => Object.values(d.nodes).filter(n => !['enter', 'leave'].includes(n.t)).length;
const opened = d => Object.values(d.nodes).filter(n => n.inside && parts(n.inside));
const checkDesign = (d, inside) => { const g = facts(d); return [...(inside ? INSIDE_RULES : TOP_RULES), ...RULES].map(r => r(g)).filter(Boolean).concat(opened(d).flatMap(n => checkDesign(n.inside, true).map(t => `Inside ${nameOf(n)}: ${t}`))); };
const llmBoxes = d => Object.values(d.nodes).reduce((s, n) => s + Math.max(PARTS[n.t][7], n.inside ? llmBoxes(n.inside) : 0), 0);

/* ---- organize layout ----
   When something answers the User, the board becomes a loop: the question runs along the
   top, the box that answers sits at the bottom, retries sit under the middle, and the answer comes back to the User.
   Boards with no way back (the inside of a box) run strictly left to right, one column for each step. */
const STEPX = 60, STEPY = 45;
function clutter(ns, es, back, loop) {   // loop = { end: boxes that answer the User, retry: boxes that send work back }   // lower is better
  const list = Object.values(ns), half = n => 58 * (n.s || 1);
  const pts = Object.fromEntries(Object.entries(ns).map(([id, n]) => [id, [n.x, n.y, , , , , n.s || 1]])), all = Object.values(pts);
  const hit = (a, b) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0 && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > 0;   // [left, right, top, bottom]
  const area = n => [n.x - half(n), n.x + half(n), n.y - half(n), n.y + half(n) * (n.t === 'user' ? 1.6 : 1)];
  const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  const cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  const boxes = list.map(area), lines = [], labels = [], ends = [];
  let bad = 0;
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach(b => { if (hit([a[0] - 25, a[1] + 25, a[2] - 25, a[3] + 25], b)) bad += 1000; }));
  es.forEach((e, i) => {
    const p = trim(route(pts[e.f], pts[e.t], all), 64 * pts[e.f][6], 64 * pts[e.t][6]), long = p.slice(1).reduce((sum, q, k) => sum + Math.hypot(q[0] - p[k][0], q[1] - p[k][1]), 0);
    bad += long * .12 + (p.length > 2 ? (loop ? 110 : 15) : 0) + (long < 45 ? 80 : 0);   // short arrows, but long enough to see
    const dx = ns[e.t].x - ns[e.f].x, dy = ns[e.t].y - ns[e.f].y;
    if (!loop) { if (!back.has(i)) bad += (dx <= 0 ? 130 : 0) + Math.min(60, Math.abs(dy) * .35); }   // left to right, and flat
    else if (loop.end.has(e.t)) bad += dy < 100 ? 100 + (100 - dy) * .5 : 0;   // down into the box that answers
    else if (loop.retry.has(e.t)) bad += dy < 100 || dx > -60 ? 260 : 0;   // a retry goes down and back
    else if (!back.has(i)) bad += dx < 0 || dx < 60 && dy < 100 ? 130 : dx >= 60 ? Math.min(60, Math.abs(dy) * .3) : 0;   // everything else goes right, or straight down
    list.forEach((n, k) => { if (n !== ns[e.f] && n !== ns[e.t] && p.slice(1).some((q, j) => gap([n.x, n.y], p[j], q) < half(n) + 12)) bad += 150; });
    p.slice(1).forEach((q, j) => lines.push([p[j], q, i]));
    ends.push([e.f, Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0])], [e.t, Math.atan2(p.at(-2)[1] - p.at(-1)[1], p.at(-2)[0] - p.at(-1)[0])]);
    if (e.label) { const { lx, ly } = labelSpot(p, e.label), w = e.label.length * 3.95 + 14; labels.push([lx - w, lx + w, ly - 15, ly + 15, i]); }
  });
  lines.forEach((a, i) => lines.slice(i + 1).forEach(b => { if (a[2] !== b[2] && cross(a[0], a[1], b[0], b[1])) bad += 160; }));
  ends.forEach((a, i) => ends.slice(i + 1).forEach(b => { if (a[0] === b[0] && Math.cos(a[1] - b[1]) > .97) bad += 70; }));   // two arrows on top of each other at the same box
  labels.forEach((l, i) => {
    boxes.forEach(b => { if (hit(l, b)) bad += 70; });
    labels.slice(i + 1).forEach(m => { if (hit(l, m)) bad += 120; });
    lines.forEach(([a, b, k]) => { if (k !== l[4] && (cross(a, b, [l[0], l[2]], [l[1], l[3]]) || cross(a, b, [l[0], l[3]], [l[1], l[2]]))) bad += 35; });
  });
  list.forEach(n => { if (n.t === 'user' || n.t === 'enter') bad += 60 * list.filter(m => m.x < n.x).length; if (n.t === 'leave') bad += 60 * list.filter(m => m.x > n.x).length; });
  const xs = [...boxes.flatMap(b => [b[0], b[1]]), ...labels.flatMap(l => [l[0], l[1]])], ys = [...boxes.flatMap(b => [b[2], b[3]]), ...labels.flatMap(l => [l[2], l[3]]), ...lines.flatMap(l => [l[0][1], l[1][1]])];
  const wide = Math.max(...xs) - Math.min(...xs), high = Math.max(...ys) - Math.min(...ys);
  if (loop) list.forEach(n => { if (n.t === 'user') loop.end.forEach(id => { bad += ns[id].x - n.x < 300 ? 150 : 0; }); });   // room for the answer to come back
  bad += 22 * new Set(list.map(n => n.y)).size + 16 * new Set(list.map(n => n.x)).size;   // neat rows and columns
  return bad + wide * .05 + high * .1 + Math.max(0, wide - 960) * .8 + Math.max(0, high - 640) * .8;   // bigger than one screen costs a lot
}
function organize(d, budget = 2000) {   // moves the boxes of d; everything else stays as it was
  const ids = Object.keys(d.nodes), ns = d.nodes;
  if (!ids.length) return d;
  // arrows that go back to an earlier box (loops, and the answer returning) don't count for the order
  const back = new Set(), state = {}, order = [];
  const walk = id => { state[id] = 1; d.edges.forEach((e, i) => { if (e.f !== id) return; if (state[e.t] === 1 || ns[e.t].t === 'user') back.add(i); else if (!state[e.t]) walk(e.t); }); state[id] = 2; order.unshift(id); };
  const first = ids.filter(i => ['user', 'enter'].includes(ns[i].t)), roots = ids.filter(i => !d.edges.some(e => e.t === i));
  [...first, ...roots, ...ids].forEach(i => state[i] || walk(i));
  const col = Object.fromEntries(ids.map(i => [i, 0]));
  order.forEach(id => d.edges.forEach((e, i) => { if (e.f === id && !back.has(i)) col[e.t] = Math.max(col[e.t], col[id] + 1); }));
  const deep = Math.max(...Object.values(col)), ROWS = Math.floor((LAND.y1 - LAND.y0 - 200) / STEPY);
  ids.filter(i => !d.edges.some(e => e.f === i || e.t === i)).forEach((i, k) => { col[i] = k % (deep + 1); });   // boxes with no arrows: spread out
  // a gap is as wide as the longest comment between its two columns, so the board stays small
  const gaps = Array.from({ length: deep }, (_, c) => Math.max(150, ...d.edges.filter(e => col[e.f] === c && col[e.t] === c + 1).map(e => { const both = (ns[e.f].s || 1) + (ns[e.t].s || 1); return Math.max(64 * both + 64, 58 * both + e.label.length * 7.9 + 30); })));
  const squeeze = Math.min(1, (LAND.x1 - LAND.x0 - 200) / (gaps.reduce((a, b) => a + b, 0) || 1)), at = [LAND.x0 + 80];
  gaps.forEach(g => at.push(at.at(-1) + g * squeeze));
  const end = new Set(d.edges.filter(e => ns[e.t].t === 'user' && ns[e.f].t !== 'user' && !e.two).map(e => e.f));
  const loop = end.size ? { end, retry: new Set(d.edges.filter((e, i) => back.has(i) && !e.two && ns[e.t].t !== 'user').map(e => e.f).filter(i => !end.has(i) && ns[i].t !== 'grader')) } : null;
  if (loop) {   // free to move sideways: the columns become a fine grid
    const COLS = Math.floor((LAND.x1 - LAND.x0 - 160) / STEPX), wide = Math.min(4, Math.floor(COLS / Math.max(1, deep))), left = Math.floor((COLS - deep * wide) / 2);
    ids.forEach(i => { col[i] = left + (end.has(i) ? Math.round(deep * wide / 2) : col[i] * wide); });
    at.length = 0; for (let c = 0; c <= COLS; c++) at.push(LAND.x0 + 80 + c * STEPX);
  }
  const row = {}, used = {}, put = i => { ns[i].x = at[col[i]]; ns[i].y = LAND.y0 + 90 + row[i] * STEPY; };
  ids.forEach(i => { const k = used[col[i]] = (used[col[i]] || 0) + 1; row[i] = Math.floor(ROWS / 2) + (k % 2 ? -1 : 1) * Math.floor(k / 2) * 4 + (end.has(i) ? 7 : loop && loop.retry.has(i) ? 4 : 0); put(i); });
  let seed = 7; const rnd = n => (seed = seed * 16807 % 2147483647) % n;   // same board in, same layout out
  const spots = () => ids.map(i => [col[i], row[i]]), go = to => ids.forEach((i, k) => { [col[i], row[i]] = to[k]; put(i); });
  let now = clutter(ns, d.edges, back, loop), best = now, keepIt = spots();
  // early on it also accepts worse layouts now and then, so it doesn't get stuck; "heat" is how often
  const tries = 14000, start = Date.now();
  for (let t = 0; t < tries && ids.length > 1; t++) {
    const done = Math.max(t / tries, (Date.now() - start) / budget); if (done >= 1) break;
    const heat = 160 * Math.pow(.01, done), was = spots(), i = ids[rnd(ids.length)], j = ids[rnd(ids.length)], kind = rnd(10);
    if (kind < 2) { [row[i], row[j]] = [row[j], row[i]]; if (loop) [col[i], col[j]] = [col[j], col[i]]; }
    else { const far = kind < 6 ? 2 : 8; row[i] = Math.max(0, Math.min(ROWS, row[i] + rnd(2 * far + 1) - far)); if (loop) col[i] = Math.max(0, Math.min(at.length - 1, col[i] + rnd(2 * far + 1) - far)); }
    put(i); put(j);
    const next = clutter(ns, d.edges, back, loop);
    if (next < now || rnd(10000) / 10000 < Math.exp((now - next) / heat)) { now = next; if (now < best) { best = now; keepIt = spots(); } } else go(was);
  }
  go(keepIt);
  const mid = k => (Math.min(...ids.map(i => ns[i][k])) + Math.max(...ids.map(i => ns[i][k]))) / 2, dx = 500 - mid('x'), dy = 235 - mid('y');
  ids.forEach(i => { ns[i].x = clampX(ns[i].x + dx); ns[i].y = clampY(ns[i].y + dy); });
  return d;
}

/* ---- the page ---- */
let sel = '', from = '', said = '', past = [], future = [];
let path = [];   // the boxes you opened to get here, outermost first
const root = () => { const d = store.all.design; return d && d.nodes && Array.isArray(d.edges) ? d : { nodes: {}, edges: [] }; };
const board = () => { let d = root(); for (const [i, id] of path.entries()) { const n = d.nodes[id]; if (!n || !n.inside) { path = path.slice(0, i); break; } d = n.inside; } return d; };
const snap = () => [JSON.stringify(root()), [...path]];   // undo also remembers which board you were on
const remember = was => { past.push(was); past = past.slice(-50); future = []; };
const put = d => { if (!path.length) return store.set('design', d); const r = root(); let n, at = r; for (const id of path) { n = at.nodes[id]; at = n.inside; } n.inside = d; store.set('design', r); };
const keep = (d, msg = '') => { board(); remember(snap()); put(d); said = msg; design(); };
const edit = (fn, msg) => { const d = JSON.parse(JSON.stringify(board())); fn(d); keep(d, msg); };
function openBox(id) {
  const n = board().nodes[id]; if (!n || !canOpen(n)) return;
  closeMenu();
  if (!n.inside || !Object.keys(n.inside.nodes).length) {
    remember(snap());
    n.inside = STARTER[n.t] ? example(STARTER[n.t]) : { nodes: { enter1: { t: 'enter', x: 90, y: 235 }, leave1: { t: 'leave', x: 880, y: 235 } }, edges: [] };
    store.set('design', root());
  }
  path.push(id); sel = from = ''; said = `You are inside ${nameOf(n)}. Add parts between In and Out.`; design(); $('#board').focus({ preventScroll: true });
}
function goOut(level) { closeMenu(); sel = path[level] || ''; path = path.slice(0, level); from = said = ''; design(); $('#board').focus({ preventScroll: true }); }
const clampS = s => Math.round(Math.max(.5, Math.min(1.8, s)) * 100) / 100;
const OUT = { x: 66, top: 68, bottom: 76, user: 96 };   // the outline around a box at normal size
let menu = null;   // the "what comes next?" menu: { id: from this box, x, y: spot on the board, cx, cy: spot on the page, group }
// the board is 4 times wider and taller than one screen; view = the part you are looking at (w = 1000 is normal size)
const LAND = { x0: -1500, x1: 2500, y0: -700, y1: 1180 }, TALL = .47;
let LANDGRID = '';
const views = {};   // one view for each board you opened, kept until you reload
const fitView = d => {
  const ns = Object.values(d.nodes), ext = (k, m, pad) => Math[m](...ns.map(n => n[k] + pad * (n.s || 1)));
  if (!ns.length) return { x: 0, y: 0, w: 1000 };
  const l = ext('x', 'min', -80), r = ext('x', 'max', 80), t = ext('y', 'min', -80), b = ext('y', 'max', 105);
  if (l >= -20 && r <= 1020 && t >= -20 && b <= 495) return { x: 0, y: 0, w: 1000 };
  const el = $('#board svg'), box = el && el.getBoundingClientRect(), shape = box && box.width ? box.height / box.width : TALL;   // use the real shape of the board on screen
  const w = Math.min(4000, Math.max(1000, (r - l) * Math.min(1, shape / TALL), (b - t) / Math.max(TALL, shape)));
  return { x: (l + r - w) / 2, y: (t + b - w * TALL) / 2, w };
};
const view = () => views[path.join('/')] || (views[path.join('/')] = fitView(board()));
const viewBox = () => { const v = view(); return [v.x, v.y, v.w, v.w * TALL].map(n => Math.round(n * 10) / 10).join(' '); };
function look(x, y, w) {
  const v = view(), mid = (n, half, lo, hi) => Math.max(lo - half, Math.min(hi - half, n));   // the middle of the screen never leaves the board
  v.w = w; v.x = mid(x, w / 2, LAND.x0, LAND.x1); v.y = mid(y, w * TALL / 2, LAND.y0, LAND.y1);
  $('#board svg').setAttribute('viewBox', viewBox()); $('#d-zoom').textContent = Math.round(1e5 / w) + '%';
}
function zoom(by, p) {   // the point under the cursor stays where it is
  const v = view(), w = Math.max(400, Math.min(4000, v.w * by)), [px, py] = p || [v.x + v.w / 2, v.y + v.w * TALL / 2], k = w / v.w;
  look(px - (px - v.x) * k, py - (py - v.y) * k, w);
}
let overBin = false, wire = null;   // wire = where the arrow being pulled out ends right now
const clampX = x => Math.round(Math.max(LAND.x0 + 60, Math.min(LAND.x1 - 60, x))), clampY = y => Math.round(Math.max(LAND.y0 + 62, Math.min(LAND.y1 - 90, y)));

function boardSvg() {
  const d = board(), { nodes, step } = boardScene(d), n = d.nodes[sel];
  let ring = '';
  if (n) {
    const s = n.s || 1, l = n.x - OUT.x * s, t = n.y - OUT.top * s, w = 2 * OUT.x * s, h = (OUT.top + (n.t === 'user' ? OUT.user : OUT.bottom)) * s;
    ring = `<rect x="${l}" y="${t}" width="${w}" height="${h}" rx="6" fill="none" stroke="#4b82c4" stroke-width="2.5" stroke-dasharray="7 5" pointer-events="none"/>` + [['nw', l, t], ['ne', l + w, t], ['sw', l, t + h], ['se', l + w, t + h]].map(([c, x, y]) => `<rect class="grip ${c}" data-grip="${c}" x="${x - 8}" y="${y - 8}" width="16" height="16" rx="3" fill="#fffaf1" stroke="#4b82c4" stroke-width="2.5"/>`).join('');
    const wx = l + w, wy = t + h / 2;
    ring += (wire ? `<path d="M${wx} ${wy}L${wire[0]} ${wire[1]}" stroke="#4b82c4" stroke-width="3" stroke-dasharray="7 5" marker-end="url(#arr)" pointer-events="none"/>` : '') + `<g class="wire" data-wire="1" transform="translate(${wx} ${wy})"><title>Pull an arrow from here to another box</title><circle r="13" fill="#4b82c4" stroke="#fffaf1" stroke-width="2.5"/><path d="M-6 0H5M1-4l4 4-4 4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  }
  const inside = opened(d).map(n => `<g class="inside" transform="translate(${n.x} ${n.y - 64 * (n.s || 1)})" pointer-events="none"><rect x="-37" y="-11" width="74" height="21" rx="10.5"/><text y="4" text-anchor="middle">${parts(n.inside)} inside</text></g>`).join('');
  const s = drawScene(nodes, step, '', { lim: [LAND.x0, LAND.x1], grid: LANDGRID = LANDGRID || floor(LAND.x0 - 1000, LAND.x1 + 1000, LAND.y0 - 1000, LAND.y1 + 1000), box: viewBox() }), hits = s.spots.map((p, i) => `<path data-edge="${i}" d="${p.d}" fill="none" stroke="transparent" stroke-width="20" pointer-events="stroke"/>`).join('');
  const marks = s.spots.map((p, i) => {
    const w = d.edges[i].label.length * 7.9 + 24;
    return d.edges[i].label ? `<rect data-edge="${i}" x="${p.x - w / 2}" y="${p.y - 13}" width="${w}" height="27" fill="transparent"><title>Click to change this comment</title></rect>`
      : `<g class="plus" data-edge="${i}" transform="translate(${p.x} ${p.y})"><title>Add a comment to this arrow</title><circle r="11"/><path d="M-5 0H5M0-5V5"/></g>`;
  }).join('');
  return s.svg.replace('<g class="node', () => hits + '<g class="node').replace('</svg>', () => marks + inside + ring + '</svg>');
}
const paint = () => { $('#board').innerHTML = boardSvg(); $('.bin').classList.toggle('over', overBin); syncMotion(); };

function place(c, t, x, y) {
  let i = 1; while (c.nodes[t + i]) i++;
  c.nodes[t + i] = { t, x: clampX(x), y: clampY(y), ...(i > 1 ? { name: `${PARTS[t][3]} ${i}`.slice(0, 14) } : {}) };
  return t + i;
}
const carries = t => t === 'llm' ? 'a' : ['docs', 'parser', 'chunker', 'embedder', 'fusion', 'reranker', 'sync', ...SEARCHES].includes(t) ? 'd' : 'q';
const closeMenu = () => { menu = wire = null; };
function openMenu(id, e, at) {
  const [x, y] = at(e), s = $('.stage').getBoundingClientRect();
  from = ''; sel = id; wire = [x, y];
  menu = { id, x, y, cx: e.clientX - s.left, cy: e.clientY - s.top, group: '' };
  said = 'What comes next? Pick a group, then a part.'; design();
  $('#d-menu button').focus({ preventScroll: true });
}
function openNote(i, e) {
  const s = $('.stage').getBoundingClientRect();
  sel = from = ''; wire = null; menu = { edge: i, cx: e.clientX - s.left, cy: e.clientY - s.top + 16 };
  said = 'Pick a comment for this arrow, or write your own.'; design();
  $('#d-note').focus({ preventScroll: true }); $('#d-note').select();
}
function setNote(i, label, k) { closeMenu(); edit(c => { c.edges[i].label = label; if (k) c.edges[i].k = k; }, label ? 'Comment added.' : 'Comment removed.'); }
function addNext(t) {   // the part you picked lands where you let go, already connected
  const { id, x, y } = menu, a = board().nodes[id], far = Math.hypot(x - a.x, y - a.y) || 1, k = Math.max(1, 170 / far);
  closeMenu();
  edit(c => { sel = place(c, t, a.x + (x - a.x) * k, a.y + (y - a.y) * k); c.edges.push({ f: id, t: sel, label: '', k: carries(a.t), two: false }); }, `${nameOf(a)} → ${PARTS[t][3]}. Pull the blue dot again to keep going.`);
}
function addPart(t, x, y) {
  const d = board(), ns = Object.values(d.nodes);
  if (x === undefined) {
    const v = view(), cx = v.x + v.w / 2, cy = v.y + v.w * TALL / 2, spots = [240, 90, 384].flatMap(b => [90, 250, 410, 570, 730, 900].map(a => [v.x + a * v.w / 1000, v.y + b * v.w / 1000]));
    const more = []; for (let a = LAND.x0 + 100; a < LAND.x1 - 60; a += 160) for (let b = LAND.y0 + 90; b < LAND.y1 - 90; b += 150) more.push([a, b]);
    spots.push(...more.sort((p, q) => Math.hypot(p[0] - cx, p[1] - cy) - Math.hypot(q[0] - cx, q[1] - cy)));   // no room on screen: the nearest free spot outside it
    const free = spots.find(([a, b]) => ns.every(n => Math.hypot(n.x - a, n.y - b) > 125));
    if (!free) { said = 'The board is full. Move or remove a box first.'; return design(); }
    [x, y] = free;
    if (x < v.x + 50 || x > v.x + v.w - 50 || y < v.y + 50 || y > v.y + v.w * TALL - 50) delete views[path.join('/')];   // show everything, so the new box is on screen
  }
  from = '';
  edit(c => { sel = place(c, t, x, y); }, `${PARTS[t][3]} added. Drag it where you want it.`);
}
function connect(f, t) {
  from = '';
  const d = board(), back = d.edges.findIndex(e => e.f === t && e.t === f);
  if (f === t || d.edges.some(e => e.f === f && e.t === t)) { said = 'Those two are already connected that way.'; return design(); }
  if (back >= 0) return edit(c => { c.edges[back].two = true; }, 'There was already an arrow the other way, so it is now two-way: asks, then gets a reply.');
  edit(c => { c.edges.push({ f, t, label: '', k: carries(d.nodes[f].t), two: false }); }, `${nameOf(d.nodes[f])} → ${nameOf(d.nodes[t])} connected. You can label it below.`);
}

const icon = p => `<svg viewBox="-64 -66 128 140" aria-hidden="true">${drawNode('', [0, 0, p[1], p[2], ''], false, false)}</svg>`;
function design() {
  const d = board(), ids = Object.keys(d.nodes), n = d.nodes[sel] || (sel = ''), g = facts(d), found = checkDesign(d, path.length > 0);
  if (from && !d.nodes[from]) from = '';
  if (menu && !(menu.edge === undefined ? d.nodes[menu.id] : d.edges[menu.edge])) closeMenu();
  const focus = document.activeElement && document.activeElement.id, y = scrollY;
  const calls = llmBoxes(d), trail = [];
  let up = root(); path.forEach(id => { trail.push([nameOf(up.nodes[id]), up, id]); up = up.nodes[id].inside; });
  const [title, outer, me] = trail.at(-1) || [], said1 = (a, b) => [...new Set(outer.edges.filter(e => e[a] === me || e.two && e[b] === me).map(e => e.label).filter(Boolean))].join(', ');
  const gets = title && said1('t', 'f'), sends = title && said1('f', 't');
  const groups = [...new Set(Object.values(PARTS).map(p => p[0]))].filter(gr => path.length || gr !== 'In and out');
  const partBtn = ([t, p], drag) => `<button type="button" ${drag ? 'draggable="true" data-part' : 'data-next'}="${t}" title="${esc(p[5])}">${icon(p)}${p[3]}</button>`;
  const inGroup = gr => Object.entries(PARTS).filter(([, p]) => p[0] === gr);
  const e0 = menu && d.edges[menu.edge];
  const pop = !menu ? '' : e0 ? `<div class="card menu" id="d-menu" role="dialog" aria-label="Comment on this arrow"><strong>${esc(nameOf(d.nodes[e0.f]))} ${e0.two ? '⟷' : '→'} ${esc(nameOf(d.nodes[e0.t]))}</strong>
  <div class="chips quick">${NOTES.map(([t, k], i) => `<button class="btn" type="button" data-note="${i}"><i style="background:${DOT[k]}"></i>${t}</button>`).join('')}</div>
  <label for="d-note">or write your own, then Enter</label><input id="d-note" class="full" maxlength="26" value="${esc(e0.label)}">
  <div class="chips"><button class="btn" type="button" data-note="none" ${e0.label ? '' : 'disabled'}>No comment</button><button class="btn" type="button" data-b="cut" data-i="${menu.edge}">Remove arrow</button></div></div>` : `<div class="card menu" id="d-menu" role="dialog" aria-label="What comes next?">${menu.group
    ? `<div class="row"><button class="btn" type="button" data-group="">← Back</button><strong>${menu.group}</strong></div><div class="parts">${inGroup(menu.group).map(p => partBtn(p)).join('')}</div>`
    : `<strong>What comes next?</strong><div class="groups">${groups.map(gr => `<button class="btn" type="button" data-group="${gr}">${gr}<small>${inGroup(gr).map(([, p]) => p[3]).slice(0, 3).join(', ')}</small></button>`).join('')}</div>`}</div>`;
  const opt = (v, t, on) => `<option value="${v}" ${on ? 'selected' : ''}>${esc(t)}</option>`;
  const { hideL, hideR } = store.all, fold = (side, hidden, name) => `<button class="btn fold" type="button" id="d-fold${side}" data-b="fold" data-i="${side}" aria-expanded="${!hidden}" title="${hidden ? 'Show' : 'Hide'} ${name.toLowerCase()}">${(side === 'L') === !hidden ? '«' : '»'}${hidden ? ` <span>${name}</span>` : ' Hide'}</button>`;
  app.innerHTML = `<div class="learn${hideL ? ' noL' : ''}${hideR ? ' noR' : ''}"><nav class="side lib" aria-label="Parts">${fold('L', hideL, 'Parts')}${hideL ? '' : `<h2>Parts <small>click or drag</small></h2>`}${hideL ? '' : groups.map(gr => `<h3>${gr}</h3><div class="parts">${inGroup(gr).map(p => partBtn(p, true)).join('')}</div>`).join('')}</nav>
  <section class="card stage">${title ? `<nav class="trail" aria-label="Where you are"><button class="btn" type="button" data-b="out" data-i="${path.length - 1}">← Back out</button>${['My system', ...trail.map(t => t[0])].map((t, i) => i === path.length ? `<strong aria-current="page">${esc(t)}</strong>` : `<button type="button" class="lnk" data-b="out" data-i="${i}">${esc(t)}</button> › `).join('')}</nav>` : '<p class="crumb">Design lab</p>'}<div class="head"><div><h1>${title ? `Inside ${esc(title)}` : 'Design your own system'}</h1><p>${title ? esc([gets && `Gets: ${gets}.`, sends && `Sends: ${sends}.`].filter(Boolean).join(' ') || 'This box is not connected on the board outside yet.') : 'Place parts, drag them around, and draw arrows between them. Double-click a box to design what is inside it. It saves by itself in this browser.'}</p></div></div>
  <div class="scene"><div class="hud">${hud(['Boxes', 'Arrows', 'Boxes using an LLM'], [ids.length + '', d.edges.length + '', calls + ''])}<span class="ctl"><button class="btn" type="button" data-b="organize" ${ids.length > 1 ? '' : 'disabled'} title="Spread the boxes out and untangle the arrows">Organize layout</button><button class="btn" type="button" data-b="undo" ${past.length ? '' : 'disabled'} title="Ctrl + Z">Undo</button><button class="btn" type="button" data-b="redo" ${future.length ? '' : 'disabled'} title="Ctrl + Y">Redo</button><button class="btn" type="button" data-b="clear" ${ids.length ? '' : 'disabled'}>Clear</button></span></div>
  <div class="deck"><div id="board" class="${from ? 'linking' : ''}" tabindex="0" aria-label="Your design. Arrow keys move the selected box, plus and minus resize it, Enter opens it, Escape goes back out, Delete removes it.">${boardSvg()}</div>
  <div class="tools"><button class="btn" type="button" data-b="zoom" data-i="1.25" aria-label="Zoom out">−</button><span id="d-zoom">${Math.round(1e5 / view().w)}%</span><button class="btn" type="button" data-b="zoom" data-i="0.8" aria-label="Zoom in">+</button><button class="btn" type="button" data-b="fit" title="Show every box">Fit</button>
  <svg class="bin" viewBox="-22 -24 44 48" role="img" aria-label="Dustbin: drop a box here to remove it"><path d="M-15-12h30M-5-12v-6h10v6M-11-12l2 28h18l2-28M-4-5v14M4-5v14"/></svg></div></div>
  <div class="foot"><span role="status">${esc(from ? `Now click the box that ${nameOf(d.nodes[from])} sends to.` : said || (ids.length ? 'To draw an arrow: click a box, then Shift + click another. Or pull the blue dot onto a box, or into empty space to add one. Click an arrow to comment on it. Backspace removes the selected box. Pinch to zoom, slide two fingers to move around.' : 'Empty board. Click a part on the left, or load an example.'))}</span></div></div>
  <div class="chips" style="margin-top:12px"><label for="d-ex">Start from</label><select id="d-ex" class="btn">${opt('', 'an example…')}${Object.keys(path.length ? INSIDES : EXAMPLES).map(k => opt(k, k)).join('')}</select><button class="btn" type="button" data-b="copy" ${ids.length ? '' : 'disabled'}>Copy to check with an AI chat</button></div>
  ${d.edges.length ? `<h2 class="h">Arrows</h2>${d.edges.map((e, i) => `<div class="arrow"><strong>${esc(nameOf(d.nodes[e.f]))} ${e.two ? '⟷' : '→'} ${esc(nameOf(d.nodes[e.t]))}</strong><input id="d-label-${i}" aria-label="What it carries, in your words" placeholder="label" maxlength="26" value="${esc(e.label)}"><select id="d-kind-${i}" aria-label="Kind">${Object.entries(CARRIES).map(([k, t]) => opt(k, t, k === e.k)).join('')}</select><label><input type="checkbox" id="d-two-${i}" ${e.two ? 'checked' : ''}> reply comes back</label><button class="btn" type="button" data-b="cut" data-i="${i}" aria-label="Remove this arrow">✕</button></div>`).join('')}` : ''}${pop}</section>
  <aside class="right">${fold('R', hideR, found.length ? `Details (${found.length} to check)` : 'Details')}${hideR ? '' : `<div class="card step"><label for="d-sel">Selected box</label><select id="d-sel" class="btn full">${opt('', ids.length ? 'none' : 'nothing on the board yet')}${ids.map(i => opt(i, nameOf(d.nodes[i]), i === sel)).join('')}</select>
  ${n ? `<p style="margin-top:9px">${PARTS[n.t][5]}</p><p style="margin:9px 0">${seeLink(...PARTS[n.t][6])}</p>${canOpen(n) ? `<button class="btn go full" type="button" data-b="open">${n.inside ? 'Open this box' : 'Design the inside'}</button>` : ''}<label for="d-size">Size</label><input type="range" id="d-size" class="slide" min="50" max="180" step="5" value="${Math.round((n.s || 1) * 100)}"><label for="d-name">Name</label><input id="d-name" class="full" maxlength="14" value="${esc(nameOf(n))}">
  ${ids.length > 1 ? `<button class="btn go full" type="button" data-b="link">${from ? 'Cancel the arrow' : 'Draw an arrow from here'}</button><label for="d-to">or pick where it goes</label><select id="d-to" class="btn full">${opt('', 'choose a box…')}${ids.filter(i => i !== sel).map(i => opt(i, nameOf(d.nodes[i]))).join('')}</select>` : ''}<button class="btn full" type="button" data-b="drop">Remove this box</button>` : ''}</div>
  <div class="card step" style="margin-top:12px"><h2 style="margin-top:0">Check my design</h2>${!ids.length ? '<p>Put some parts on the board and I will point out what is missing.</p>' : found.length ? found.map(f => `<div class="note watch">${esc(f)}</div>`).join('') : '<div class="note good">No common mistakes found. That doesn\'t prove it works: test it on a golden set.</div>'}${g.hasLoop ? '<p class="src">This design has a loop, so real LLM calls depend on how many rounds it takes.</p>' : ''}</div>`}</aside></div>`;
  syncMotion(); scrollTo(0, y);
  if (menu) {   // keep the menu inside the card and the window
    const m = $('#d-menu'), s = $('.stage').getBoundingClientRect(), b = m.getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(menu.cx, s.width - b.width - 8)) + 'px';
    m.style.top = Math.max(8 - Math.min(0, s.top), Math.min(menu.cy, innerHeight - s.top - b.height - 8)) + 'px';
  }
  if (focus && $('#' + focus)) $('#' + focus).focus({ preventScroll: true });
}

function step(take, give, msg) {
  if (!take.length) return;
  give.push(snap());
  const [was, p] = take.pop();
  path = p; from = ''; closeMenu(); store.set('design', JSON.parse(was)); said = msg; design();
}
const boardAct = {
  undo() { step(past, future, 'Undone.'); },
  organize() { delete views[path.join('/')]; edit(organize, 'Organized. Undo puts every box back where it was.'); },
  redo() { step(future, past, 'Done again.'); },
  clear() { sel = from = ''; keep({ nodes: {}, edges: [] }, 'Cleared. Undo brings it back.'); },
  zoom(b) { zoom(+b.dataset.i); },
  fit() { delete views[path.join('/')]; const v = view(); look(v.x, v.y, v.w); },
  fold(b) { const k = 'hide' + b.dataset.i; closeMenu(); store.set(k, !store.all[k]); design(); },
  open() { openBox(sel); },
  out(b) { goOut(+b.dataset.i); },
  link() { from = from ? '' : sel; design(); },
  drop() { const id = sel; sel = from = ''; edit(c => { delete c.nodes[id]; c.edges = c.edges.filter(e => e.f !== id && e.t !== id); }, 'Box removed. Undo brings it back.'); },
  cut(b) { closeMenu(); edit(c => c.edges.splice(+b.dataset.i, 1), 'Arrow removed.'); },
  copy(b) {
    const tell = (d, where) => { const nm = i => nameOf(d.nodes[i]); return `${where}\nBoxes: ${Object.values(d.nodes).map(n => nameOf(n) === PARTS[n.t][3] ? nameOf(n) : `${nameOf(n)} (${PARTS[n.t][3]})`).join(', ')}\nArrows:\n${d.edges.map(e => `- ${nm(e.f)} ${e.two ? '<->' : '->'} ${nm(e.t)}${e.label ? `: ${e.label}` : ''} [${CARRIES[e.k]}]`).join('\n')}\n${opened(d).map(n => '\n' + tell(n.inside, `Inside ${nameOf(n)}:`)).join('')}`; };
    const text = `My RAG design. Tell me what works, what breaks, and what I could remove.\n${tell(root(), 'The whole system:')}\nThe board's own check says: ${checkDesign(root()).join(' ') || 'no common mistakes'}`;
    navigator.clipboard.writeText(text).then(() => b.textContent = 'Copied. Paste it in the chat', () => b.textContent = 'Copy blocked by the browser');
  }
};

if (typeof document !== 'undefined') {
  const on = () => shown === 'design';
  const at = e => { const s = $('#board svg'), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse()); return [p.x, p.y]; };
  let drag = null, tap = {};
  const slide = (dx, dy) => { const v = view(), k = 1 / $('#board svg').getScreenCTM().a; look(v.x + dx * k, v.y + dy * k, v.w); };
  // trackpad: a pinch arrives as a wheel event with ctrlKey set, a two-finger slide as a plain one
  document.addEventListener('wheel', e => {
    if (!on() || !e.target.closest('#board')) return;
    e.preventDefault();
    if (menu || drag) return;
    const u = e.deltaMode === 1 ? 16 : 1;   // some mice count in lines, not pixels
    if (e.ctrlKey || e.metaKey) zoom(Math.exp(Math.max(-40, Math.min(40, e.deltaY * u)) * .01), at(e));
    else e.shiftKey && !e.deltaX ? slide(e.deltaY * u, 0) : slide(e.deltaX * u, e.deltaY * u);
  }, { passive: false });
  document.addEventListener('click', e => { const b = e.target.closest('[data-part],[data-b],[data-group],[data-next],[data-note]'); if (!on() || !b) return; if (b.dataset.note) return setNote(menu.edge, ...(NOTES[b.dataset.note] || [''])); if (b.dataset.next) return addNext(b.dataset.next); if ('group' in b.dataset) { menu.group = b.dataset.group; design(); return $('#d-menu .parts button, #d-menu .groups button').focus({ preventScroll: true }); } b.dataset.part ? addPart(b.dataset.part) : boardAct[b.dataset.b](b); });
  document.addEventListener('pointerdown', e => {
    if (!on() || e.button || !e.isPrimary) return;   // a two-finger tap is a right-click: its release may never arrive, and the box would stick to the cursor
    const note = $('#d-note');
    if (note && !e.target.closest('#d-menu') && note.value.trim() !== board().edges[menu.edge].label) return setNote(menu.edge, note.value.trim());   // clicking away keeps what you typed
    if (menu && !e.target.closest('#d-menu')) { closeMenu(); said = ''; if (!e.target.closest('#board')) return design(); $('#d-menu').remove(); }
    if (!e.target.closest('#board')) return;
    if (document.activeElement.matches('input,select')) document.activeElement.blur();   // save what you typed, and give the keys back to the board
    if (e.target.closest('[data-wire]')) { e.preventDefault(); drag = { wire: true, id: sel, moved: false, x0: e.clientX, y0: e.clientY }; return; }
    if (e.target.closest('[data-grip]') && board().nodes[sel]) {
      e.preventDefault();
      const [x, y] = at(e), n = board().nodes[sel];
      drag = { id: sel, size: n.s || 1, far: Math.hypot(x - n.x, y - n.y) || 1, before: snap(), moved: false, x0: e.clientX, y0: e.clientY };
      return;
    }
    const arrow = e.target.closest('[data-edge]');
    if (arrow && !from) { e.preventDefault(); drag = { edge: +arrow.dataset.edge }; return; }
    const hit = e.target.closest('[data-id]'), id = hit && hit.dataset.id;
    if (!id && from) return openMenu(from, e, at);
    if (!id) { e.preventDefault(); drag = { pan: true, x: e.clientX, y: e.clientY, moved: false, x0: e.clientX, y0: e.clientY }; return; }   // empty floor: drag to move around
    if (from && from !== id) return connect(from, id);
    if (e.shiftKey && sel && sel !== id) { e.preventDefault(); const f = sel; sel = id; return connect(f, id); }   // the second box stays selected, so you can keep going: A, B, C
    e.preventDefault();
    const [x, y] = at(e), n = board().nodes[id];
    drag = { id, dx: n.x - x, dy: n.y - y, before: snap(), moved: false, x0: e.clientX, y0: e.clientY };
    sel = id; paint();
  });
  document.addEventListener('pointermove', e => {
    if (drag && !e.buttons) return drop();   // the release happened outside the window
    if (!drag || drag.edge !== undefined || !drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 4) return;
    drag.moved = true;
    if (drag.pan) { slide(drag.x - e.clientX, drag.y - e.clientY); drag.x = e.clientX; drag.y = e.clientY; return; }
    if (drag.wire) { wire = at(e); return paint(); }
    const [x, y] = at(e), n = board().nodes[drag.id];
    if (drag.size) n.s = clampS(drag.size * Math.hypot(x - n.x, y - n.y) / drag.far);
    else { n.x = clampX(x + drag.dx); n.y = clampY(y + drag.dy); const b = $('.bin').getBoundingClientRect(); overBin = e.clientX > b.left - 8 && e.clientX < b.right + 8 && e.clientY > b.top - 8 && e.clientY < b.bottom + 8; }
    paint();
  });
  const drop = e => {
    if (!drag) return;
    if (drag.pan) { const { moved } = drag; drag = null; if (!moved && sel) { sel = ''; design(); } return; }
    if (drag.edge !== undefined) { const i = drag.edge; drag = null; return e ? openNote(i, e) : undefined; }
    if (drag.wire) {
      const to = e && document.elementFromPoint(e.clientX, e.clientY), box = to && to.closest('#board [data-id]'), { id, moved } = drag;
      drag = wire = null;
      if (box && box.dataset.id !== id) return connect(id, box.dataset.id);
      if (moved) return box || !e || !to || !to.closest('#board') ? design() : openMenu(id, e, at);
      from = id; return design();   // a plain click on the dot: next click picks the target
    }
     if (overBin) { store.set('design', JSON.parse(drag.before[0])); sel = drag.id; drag = null; overBin = false; return boardAct.drop(); } if (drag.moved) { remember(drag.before); store.set('design', root()); }
    const id = e && !drag.moved && !drag.size && drag.id, twice = id && tap.id === id && e.timeStamp - tap.t < 450;
    tap = { id, t: e ? e.timeStamp : 0 }; drag = null;
    if (twice) return openBox(id);   // our own double-click: the board redraws on the first click, so the browser's never lands on the box
    if (on()) design(); };
  document.addEventListener('pointerup', drop);
  document.addEventListener('pointercancel', () => { overBin = false; if (drag && drag.wire) { drag = wire = null; design(); } else drop(); });
  document.addEventListener('dragstart', e => { const b = e.target.closest && e.target.closest('[data-part]'); if (b) e.dataTransfer.setData('text/plain', b.dataset.part); });
  document.addEventListener('dragover', e => { if (on() && e.target.closest('#board')) e.preventDefault(); });
  document.addEventListener('drop', e => { if (!on() || !e.target.closest('#board')) return; e.preventDefault(); const t = e.dataTransfer.getData('text/plain'); if (Object.hasOwn(PARTS, t)) addPart(t, ...at(e)); });
  document.addEventListener('change', e => {
    if (!on()) return;
    const v = e.target.value, [, what, i] = e.target.id.match(/^d-(\w+)-?(\d*)$/) || [];
    if (what === 'ex' && v) { sel = from = ''; delete views[path.join('/')]; keep(example(v), `${v} loaded. Change anything you like.`); }
    else if (what === 'sel') { sel = v; from = ''; design(); }
    else if (what === 'to' && v) connect(sel, v);
    else if (what === 'name' && board().nodes[sel]) edit(c => { c.nodes[sel].name = v.trim(); });
    else if (what === 'size' && board().nodes[sel]) edit(c => { c.nodes[sel].s = clampS(v / 100); });
    else if (what === 'note') { if (menu) setNote(menu.edge, v.trim()); }
    else if (what === 'label') edit(c => { c.edges[i].label = v.trim(); });
    else if (what === 'kind') edit(c => { c.edges[i].k = v; });
    else if (what === 'two') edit(c => { c.edges[i].two = e.target.checked; });
  });
  document.addEventListener('keydown', e => {
    if (!on()) return;
    const field = e.target.closest('input,select,textarea'), writing = field && field.matches('textarea,input:not([type=checkbox]):not([type=range])'), key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !writing && (key === 'z' || key === 'y')) { e.preventDefault(); if (!drag) boardAct[key === 'y' || e.shiftKey ? 'redo' : 'undo'](); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.id === 'd-note' && !e.target.value && !e.repeat && (e.key === 'Backspace' || e.key === 'Delete')) { e.preventDefault(); return boardAct.cut({ dataset: { i: menu.edge } }); }   // arrow with no text: remove the arrow
    if (e.key === 'Escape' && menu) { closeMenu(); said = ''; return design(); }
    if (e.key === 'Escape' && from) { from = ''; return design(); }
    if (field || menu || drag) return;
    if (e.key === 'Escape' && path.length) return goOut(path.length - 1);
    if (!board().nodes[sel]) return;
    if (e.key === 'Enter') { if (e.target.closest('button,a')) return; e.preventDefault(); return openBox(sel); }
    const step = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
    if (step) { e.preventDefault(); edit(c => { const n = c.nodes[sel]; n.x = clampX(n.x + step[0]); n.y = clampY(n.y + step[1]); }); }
    else if (e.key === '+' || e.key === '=' || e.key === '-') { e.preventDefault(); edit(c => { const n = c.nodes[sel]; n.s = clampS((n.s || 1) + (e.key === '-' ? -.1 : .1)); }); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); boardAct.drop(); }
  });
}
