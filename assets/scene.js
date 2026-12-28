/* Draws one step of a system as an isometric SVG scene with moving dots.
   NODES: id -> [x, y, shape, colour, title, subtitle]
   step.show  = "user api llm"                 nodes on stage
   step.edges = ["user>api|question|q", ...]   from>to | label | dot kind(s)  ("--" prefix = dashed)
   step.badge = {llm: ["text", "ok|bad|warn"]} pill above a node; bad also turns the node red */
const COL = {blue:'#a9c8ea',green:'#b3d695',gold:'#f3cf86',purple:'#c9bbe6',orange:'#f2b483',pink:'#eeb1bd',teal:'#9fd3cb',stone:'#e6dccd',red:'#eda29a'};
const DOT = {q:'#f0a868',a:'#8cc17c',d:'#6d8fd1',x:'#d9544a'};
const DOT_NAME = {q:'question',a:'answer / found text',d:'documents',x:'bad or risky'};
const TONE = {ok:'#d5ecc6',bad:'#f9d3cd',warn:'#fbe3b0',info:'#fffaf1'};
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

const pill = (x, y, text, fill, cls) => {
  const w = text.length * 7.9 + 24;
  x = Math.max(w / 2 + 6, Math.min(994 - w / 2, x));
  return `<g class="${cls}"><rect x="${x - w / 2}" y="${y - 13}" width="${w}" height="27" rx="13.5" fill="${fill}" stroke="#1d1b18" stroke-width="1.6"/><text x="${x}" y="${y + 5}">${esc(text)}</text></g>`;
};

function drawNode(id, n, bad, isNew) {
  const [x, y, shape, colour, title, sub] = n, c = bad ? COL.red : COL[colour], S = 'stroke="#1d1b18" stroke-width="2.2" stroke-linejoin="round"';
  let g = '';
  if (shape === 'box') g = `<path d="M0-58 54-30V30L0 58-54 30V-30Z" fill="${c}" ${S}/><path d="M0-58 54-30 0-4-54-30Z" fill="#fff" opacity=".45"/><path d="M54-30V30L0 58V-4Z" fill="#000" opacity=".07"/>`;
  if (shape === 'db') g = `<path d="M-46-34V34C-46 60 46 60 46 34V-34" fill="${c}" ${S}/><ellipse cy="-34" rx="46" ry="19" fill="${c}" ${S}/><ellipse cy="-34" rx="46" ry="19" fill="#fff" opacity=".45"/>`;
  if (shape === 'docs') g = [16, 8, 0].map(o => `<path d="M${-36 + o} ${-46 - o}h52l20 20v72h-72z" fill="${o ? '#fffaf1' : c}" ${S}/>`).join('') + `<path d="M16-46v20h20" fill="none" ${S}/>`;
  if (shape === 'user') g = `<path d="M0 10 58 38 0 66-58 38Z" fill="${COL.stone}" ${S}/><path d="M-17 38V4a17 17 0 0 1 34 0V38a17 8 0 0 1-34 0Z" fill="${c}" ${S}/><circle cy="-24" r="14" fill="#fffaf1" ${S}/>`;
  const ty = shape === 'user' ? 86 : shape === 'docs' ? 12 : sub ? 12 : 18;
  return `<g class="node${isNew ? ' pop' : ''}" ${isNew ? 'data-new' : ''}><g transform="translate(${x} ${y})"><title>${esc(title + (sub ? ': ' + sub : ''))}</title>${g}<text y="${ty}" ${shape === 'user' ? 'style="fill:var(--ink)"' : ''}>${esc(title)}</text>${sub ? `<text class="s" y="${ty + 16}">${esc(sub)}</text>` : ''}</g></g>`;
}

/* two iso-direction legs when they fit, a straight line when they don't */
function route(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], s = (dx + 2 * dy) / 2, t = (dx - 2 * dy) / 2;
  if (Math.abs(dx) > 300 && s * dx > 0 && t * dx > 0 && Math.min(Math.abs(s), Math.abs(t)) > 70)
    return [a, [a[0] + s, a[1] + s / 2], b];
  return [a, b];
}
function trim(p, r) {
  const cut = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * r / L, a[1] + (b[1] - a[1]) * r / L]; };
  const q = p.slice(); q[0] = cut(p[0], p[1]); q[q.length - 1] = cut(p[p.length - 1], p[p.length - 2]); return q;
}

function drawScene(nodes, step, before = '') {
  if (PHONE.matches) return drawPhone(nodes, step, before);
  const show = step.show.split(' '), was = before.split(' '), B = step.badge || {};
  let lines = '', labels = '', dots = '';
  const kinds = new Set();
  (step.edges || []).forEach((e, i) => {
    const [ends, label, kind = 'q'] = e.split('|'), dash = ends.startsWith('--'), [f, t] = ends.replace('--', '').split('>');
    if (!nodes[f] || !nodes[t]) throw Error('unknown node in edge ' + e);
    const p = trim(route(nodes[f], nodes[t]), 64), d = 'M' + p.map(q => q.map(Math.round).join(' ')).join('L');
    lines += `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="2.2" ${dash ? 'stroke-dasharray="6 6" opacity=".6"' : ''} marker-end="url(#arr)"/>`;
    const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [u, v] = p.length > 2 && len(p[1], p[2]) > len(p[0], p[1]) ? [p[1], p[2]] : [p[0], p[1]];
    const steep = Math.abs(v[0] - u[0]) < 60;   // near-vertical line: label goes beside it
    if (label) labels += pill((u[0] + v[0]) / 2 + (steep ? label.length * 4 + 24 : 0), (u[1] + v[1]) / 2 + (steep ? -8 : 24), label, kind.includes('x') ? TONE.bad : TONE.info, 'lab');
    [...kind].filter(k => DOT[k]).forEach((k, j, all) => {
      kinds.add(k);
      const dur = Math.max(1.3, p.slice(1).reduce((s, q, n) => s + len(p[n], q), 0) / 130).toFixed(2);
      dots += `<circle r="5.5" fill="${DOT[k]}" stroke="#1d1b18" stroke-width="1.5"><animateMotion dur="${dur}s" begin="-${(i * .35 + j * dur / all.length).toFixed(2)}s" repeatCount="indefinite" path="${d}" ${k === 'a' && all.length > 1 ? 'keyPoints="1;0" keyTimes="0;1" calcMode="linear"' : ''}/></circle>`;
    });
  });
  const bodies = show.map(id => {
    if (!nodes[id]) throw Error('unknown node ' + id);
    return drawNode(id, nodes[id], B[id] && B[id][1] === 'bad', before && !was.includes(id));
  }).join('');
  const badges = Object.entries(B).map(([id, [t, tone]]) => pill(nodes[id][0], nodes[id][1] - 80, t, TONE[tone], 'bdg')).join('');
  let grid = '';
  for (let i = -600; i < 1100; i += 40) grid += `M${i} 480L${i + 960} 0M${i} 0L${i + 960} 480`;
  return {
    svg: `<svg viewBox="0 0 1000 470" role="img" aria-label="${esc(step.title)}"><defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="var(--ink)"/></marker></defs><path d="${grid}" stroke="var(--grid)" fill="none"/>${lines}${dots}${bodies}${labels}${badges}</svg>`,
    kinds: [...kinds]
  };
}
