/* Phone layout (screens up to 640px). The wide scene is turned on its side: left-to-right becomes top-to-bottom.
   drawScene() hands over to drawPhone() here, so wider screens never run this code. */
const PHONE = typeof matchMedia === 'function' ? matchMedia('(max-width:640px)') : { matches: false };
const PW = 360, NODE = .8, PITCH = .56, CHAR = 7.3;

function drawPhone(nodes, step, before = '') {
  const all = Object.values(nodes), lo = f => Math.min(...all.map(f)), hi = f => Math.max(...all.map(f));
  const y0 = lo(n => n[1]), y1 = hi(n => n[1]), x0 = lo(n => n[0]), H = Math.round((hi(n => n[0]) - x0) * PITCH + 164);
  const at = ([x, y]) => [y1 - y0 < 60 ? PW / 2 : 62 + (y - y0) / (y1 - y0) * (PW - 124), 88 + (x - x0) * PITCH].map(Math.round);
  const inside = ([x, y]) => [Math.max(14, Math.min(PW - 14, x)), y];
  const show = step.show.split(' '), was = before.split(' '), B = step.badge || {}, kinds = new Set(), taken = [];
  const overlap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const bodies = show.map(id => {
    const n = nodes[id], [x, y] = at(n), user = n[2] === 'user', left = x > PW * .6;
    taken.push([[x - 44, y - 46, x + 44, y + 50], 1], [[x - 42, y - 6, x + 42, y + 26], 12]);
    if (user) taken.push([left ? [x - 54 - n[4].length * 9, y + 14, x - 48, y + 34] : [x + 48, y + 14, x + 54 + n[4].length * 9, y + 34], 12]);
    const body = drawNode(id, user ? [x, y, 'user', n[3], ''] : [x, y, ...n.slice(2)], B[id] && B[id][1] === 'bad', before && !was.includes(id)).replace(`translate(${x} ${y})`, `translate(${x} ${y}) scale(${NODE})`);
    return user ? body.replace(/<\/g><\/g>$/, `<text class="who" x="${left ? -64 : 64}" y="35" style="fill:var(--ink);text-anchor:${left ? 'end' : 'start'}">${esc(n[4])}</text></g></g>`) : body;
  }).join('');

  // a pill goes to the free spot nearest to where it belongs
  const place = (text, fill, cls, spots) => {
    const w = text.length * CHAR + 18, half = w / 2 + 3;
    let best;
    spots(w).forEach(([x, y, cost]) => {
      x = Math.max(half, Math.min(PW - half, x)); y = Math.max(16, Math.min(H - 16, y));
      const box = [x - w / 2 - 2, y - 14, x + w / 2 + 2, y + 14];
      cost += taken.reduce((s, [b, k]) => s + overlap(box, b) * k, 0);
      if (!best || cost < best.cost) best = { x, y, cost, box };
    });
    taken.push([best.box, 20]);
    return `<g class="${cls}"><rect x="${best.x - w / 2}" y="${best.y - 12}" width="${w}" height="24" rx="12" fill="${fill}" stroke="#1d1b18" stroke-width="1.4"/><text x="${best.x}" y="${best.y + 4.5}">${esc(text)}</text></g>`;
  };
  const badges = Object.entries(B).map(([id, [t, tone]]) => { const [x, y] = at(nodes[id]); return place(t, TONE[tone], 'bdg', w => [[x, y - 62, 0], [x, y + 62, 60], [x + w / 2 + 34, y - 44, 90], [x - w / 2 - 34, y - 44, 90], [x + w / 2 + 34, y + 48, 120], [x - w / 2 - 34, y + 48, 120]]); }).join('');

  let lines = '', dots = '', two = false;
  const wanted = [];
  (step.edges || []).forEach((e, i) => {
    const [ends, label, kind = 'q'] = e.split('|'), dash = ends.startsWith('--'), [f, t] = ends.replace('--', '').split('>');
    const p = trim(route(nodes[f], nodes[t], show.map(id => nodes[id])).map(q => inside(at(q))), 52), d = 'M' + p.map(q => q.map(Math.round).join(' ')).join('L');
    lines += `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="2" ${dash ? 'stroke-dasharray="6 6" opacity=".6"' : ''} marker-end="url(#arr)" ${twoWay(kind) ? 'marker-start="url(#arr)"' : ''}/>`;
    two = two || twoWay(kind);
    if (label) wanted.push([label, kind, p]);
    const long = p.slice(1).reduce((s, q, n) => s + Math.hypot(q[0] - p[n][0], q[1] - p[n][1]), 0), dur = Math.max(1.3, long / 90).toFixed(2);
    [...kind].filter(k => DOT[k]).forEach((k, j, ks) => {
      kinds.add(k);
      dots += `<circle r="5" fill="${DOT[k]}" stroke="#1d1b18" stroke-width="1.4"><animateMotion dur="${dur}s" begin="-${(i * .35 + j * dur / ks.length).toFixed(2)}s" repeatCount="indefinite" path="${d}" ${isReply(kind, j) ? 'keyPoints="1;0" keyTimes="0;1" calcMode="linear"' : ''}/></circle>`;
    });
  });
  const labels = wanted.sort((a, b) => b[0].length - a[0].length).map(([label, kind, p]) => place(label, kind.includes('x') ? TONE.bad : TONE.info, 'lab', w => p.slice(1).flatMap((v, n) => {
    const u = p[n];
    return [.5, .35, .65, .2, .8].flatMap(s => { const x = u[0] + (v[0] - u[0]) * s, y = u[1] + (v[1] - u[1]) * s, c = Math.abs(s - .5) * 60; return [[x, y, c + 25], [x + w / 2 + 9, y, c], [x - w / 2 - 9, y, c], [x + w / 2 + 9, y + 12, c + 15], [x - w / 2 - 9, y + 12, c + 15], [x + w / 2 + 9, y - 12, c + 15], [x - w / 2 - 9, y - 12, c + 15], [x + w / 2 + 32, y - 8, c + 45], [x - w / 2 - 32, y - 8, c + 45], [x + w / 2 + 56, y - 4, c + 70], [x - w / 2 - 56, y - 4, c + 70], [x, y - 60, c + 90], [x, y + 60, c + 90]]; });
  }))).join('');

  let grid = '';
  for (let i = -H * 2; i < PW; i += 40) grid += `M${i} ${H}l${H * 2} ${-H}M${i} 0l${H * 2} ${H}`;
  return {
    svg: `<svg viewBox="0 0 ${PW} ${H}" role="img" aria-label="${esc(step.title)}"><defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="var(--ink)"/></marker></defs><path d="${grid}" stroke="var(--grid)" fill="none"/>${lines}${dots}${bodies}${labels}${badges}</svg>`,
    kinds: [...kinds], two
  };
}
