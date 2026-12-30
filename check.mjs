// node check.mjs : every scene draws, every link points at a real step
import fs from 'fs'; import assert from 'assert';
const files = ['assets/phone.js', 'assets/scene.js', ...fs.readdirSync('lessons').sort().map(f => 'lessons/' + f), 'assets/results.js', 'assets/extras.js', 'assets/design.js'];
const src = 'const LESSONS=[],lesson=l=>LESSONS.push(l);' + files.map(f => fs.readFileSync(f, 'utf8')).join('\n') + ';return ({drawScene,drawPhone,LESSONS,INCIDENTS,BLUEPRINT,DRILL,PICKS,CHEAT,LABMAP,PARTS,EXAMPLES,INSIDES,example,boardScene,checkDesign,facts,organize})';
const c = new Function(src)(), at = ([l, s]) => assert(c.LESSONS[l - 1]?.steps[s - 1], `bad link ${l}-${s}`);
let n = 0; const draw = (nodes, s, wideOnly) => { (s.edges || []).forEach(e => { assert(!/^app>(index|llm|sql)\|/.test(e) || /q.*[ax]/.test(e.split('|')[2]), `request without a reply: ${e}`); const [ends, label = ''] = e.split('|'); if (/>(llm|index)$/.test(ends) && /chunks$|filter|access =|year =|best \d/.test(label) && !/^(docs|embed|chunk)>/.test(ends)) assert(/question|fees/.test(label), `arrow hides the question: ${e}`); }); for (const f of wideOnly ? [c.drawScene] : [c.drawScene, c.drawPhone]) assert(!/NaN|undefined/.test(f(nodes, { title: '', ...s }).svg), s.title); n++; };
const html = fs.readFileSync('index.html', 'utf8');
files.forEach(f => assert(html.includes(f), f + ' missing from index.html'));
c.LESSONS.forEach(l => { l.steps.forEach(s => { draw(l.nodes, s); assert(s.tag === 'YOUR TURN' || s.b, s.title); }); l.goals.forEach(g => assert(l.steps[g[1] - 1])); assert.equal(l.steps.at(-2).tag, 'YOUR TURN'); assert(l.gate.model); });
c.INCIDENTS.forEach(i => { at(i.see); assert.equal(i.options.filter(o => o.right).length, 1, i.title); draw(i.nodes, i.start); i.options.forEach(o => draw(i.nodes, { ...i.start, ...o })); });
c.BLUEPRINT.steps.forEach(s => draw(c.BLUEPRINT.nodes, s)); c.CHEAT.pick.forEach(r => at(r[4])); c.CHEAT.fail.forEach(r => at(r[3])); c.DRILL.forEach(d => assert(c.PICKS[d.a]));
// design board: every part links to a real step, every example draws and passes its own check, broken designs are caught
Object.values(c.PARTS).forEach(p => at(p[6]));
Object.keys(c.EXAMPLES).forEach(k => { const d = c.example(k), s = c.boardScene(d); draw(s.nodes, s.step, true); assert.equal(c.checkDesign(d).join(), '', k); });
{ const s = c.boardScene({ nodes: {}, edges: [] }); draw(s.nodes, s.step, true); }   // an empty board must draw too
Object.keys(c.INSIDES).forEach(k => { const d = c.example(k), s = c.boardScene(d); draw(s.nodes, s.step, true); assert.equal(c.checkDesign(d, true).join(), '', k); });
{ const d = c.example('Plain RAG'), i = d.nodes.index1.inside = c.example('Hybrid search'); assert.equal(c.checkDesign(d).join(), ''); delete i.nodes.fusion1; i.edges = i.edges.filter(e => e.f !== 'fusion1' && e.t !== 'fusion1'); assert.match(c.checkDesign(d).join(' '), /Inside Index: There is no path.*nothing merges/); }
{ // organize: a pile of boxes must come apart, and nothing but positions may change
  const pile = [...Object.keys(c.EXAMPLES), ...Object.keys(c.INSIDES)].map(k => [k, c.example(k)]);
  const big = { nodes: {}, edges: [] }; for (let i = 0; i < 30; i++) { big.nodes['b' + i] = { t: 'app' }; if (i) big.edges.push({ f: 'b' + (i - 1), t: 'b' + i, label: 'step', k: 'q', two: false }); }
  [...pile, ['30 boxes', big], ['no arrows', { nodes: Object.fromEntries([1, 2, 3, 4, 5].map(i => ['c' + i, { t: 'cache' }])), edges: [] }]].forEach(([k, d]) => {
    Object.values(d.nodes).forEach(n => { n.x = 400; n.y = 200; }); const was = JSON.stringify(d.edges); c.organize(d, 9000); assert.equal(JSON.stringify(d.edges), was);
    const ns = Object.values(d.nodes); ns.forEach((a, i) => ns.slice(i + 1).forEach(b => assert(Math.hypot(a.x - b.x, a.y - b.y) > 100, `${k}: boxes overlap`)));
    const loop = d.edges.some(e => e.t === 'user1' && !e.two);
    if (loop) { Object.keys(d.nodes).forEach(i => assert(d.nodes[i].x >= d.nodes.user1.x, `${k}: the user is on the left`)); d.edges.filter(e => e.t === 'llm1').forEach(e => assert(d.nodes[e.f].y < d.nodes.llm1.y, `${k}: ${e.f} is above the box that answers`)); }
    if (d.nodes.enter1) d.edges.forEach(e => assert(d.nodes[e.f].x < d.nodes[e.t].x, `${k}: ${e.f} is left of ${e.t}`));
    const s = c.boardScene(d); draw(s.nodes, s.step, true);
  });
}
const broken = (k, f) => { const d = c.example(k); f(d); return c.checkDesign(d).join(' '); };
assert.match(broken('Plain RAG', d => { d.edges[0].two = false; }), /never gets back/);
assert.match(broken('Plain RAG', d => { d.edges.splice(2, 1); }), /Not connected.*LLM/);
assert.match(broken('My feedback loop', d => { d.edges = d.edges.filter(e => e.f !== 'grader1' || e.t === 'llm1'); }), /two ways out/);
assert.match(broken('My feedback loop', d => { delete d.nodes.stop1; d.edges = d.edges.filter(e => e.t !== 'stop1'); }), /nothing ends it/);
assert(c.facts(c.example('My feedback loop')).hasLoop && !c.facts(c.example('Plain RAG')).hasLoop);
console.log(`${c.LESSONS.length} lessons, ${n} scenes ok (wide and phone), ${c.LESSONS.reduce((s, l) => s + l.mins, 0)} min of lessons`);
