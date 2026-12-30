// node check.mjs : every scene draws, every link points at a real step
import fs from 'fs'; import vm from 'vm'; import assert from 'assert';
const files = ['assets/phone.js', 'assets/scene.js', ...fs.readdirSync('lessons').sort().map(f => 'lessons/' + f), 'assets/results.js', 'assets/extras.js'];
const src = 'const LESSONS=[],lesson=l=>LESSONS.push(l);' + files.map(f => fs.readFileSync(f, 'utf8')).join('\n') + ';({drawScene,drawPhone,LESSONS,INCIDENTS,BLUEPRINT,DRILL,PICKS,CHEAT,LABMAP})';
const c = vm.runInNewContext(src), at = ([l, s]) => assert(c.LESSONS[l - 1]?.steps[s - 1], `bad link ${l}-${s}`);
let n = 0; const draw = (nodes, s) => { (s.edges || []).forEach(e => { const [ends, label = ''] = e.split('|'); if (/>(llm|index)$/.test(ends) && /chunks$|filter|access =|year =|best \d/.test(label) && !/^(docs|embed|chunk)>/.test(ends)) assert(/question|fees/.test(label), `arrow hides the question: ${e}`); }); for (const f of [c.drawScene, c.drawPhone]) assert(!/NaN|undefined/.test(f(nodes, { title: '', ...s }).svg), s.title); n++; };
const html = fs.readFileSync('index.html', 'utf8');
files.forEach(f => assert(html.includes(f), f + ' missing from index.html'));
c.LESSONS.forEach(l => { l.steps.forEach(s => { draw(l.nodes, s); assert(s.tag === 'YOUR TURN' || s.b, s.title); }); l.goals.forEach(g => assert(l.steps[g[1] - 1])); assert.equal(l.steps.at(-2).tag, 'YOUR TURN'); assert(l.gate.model); });
c.INCIDENTS.forEach(i => { at(i.see); assert.equal(i.options.filter(o => o.right).length, 1, i.title); draw(i.nodes, i.start); i.options.forEach(o => draw(i.nodes, { ...i.start, ...o })); });
c.BLUEPRINT.steps.forEach(s => draw(c.BLUEPRINT.nodes, s)); c.CHEAT.pick.forEach(r => at(r[4])); c.CHEAT.fail.forEach(r => at(r[3])); c.DRILL.forEach(d => assert(c.PICKS[d.a]));
console.log(`${c.LESSONS.length} lessons, ${n} scenes ok (wide and phone), ${c.LESSONS.reduce((s, l) => s + l.mins, 0)} min of lessons`);
