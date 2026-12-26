// Turns saved workouts into a graph.
// Returns text only, so the same drawing is used on the screen and in the exported picture.
(function (root) {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const from = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const monday = d => new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7);
  const short = d => d.toLocaleDateString('en', { day: 'numeric', month: 'short' });

  // entries: [{ on: '2026-01-31', value: number }], oldest first.
  const lastWorkouts = (entries, count = 10) => entries.slice(-count).map(e => ({ label: short(from(e.on)), value: e.value }));
  // mode says how one week's workouts become one number. A week without any is 0 for a sum, and a gap otherwise.
  function weeks(entries, mode, now = new Date(), count = 12) {
    if (!entries.length) return [];
    const first = Math.min(...entries.map(e => monday(from(e.on)).getTime())), out = [], end = monday(now);
    for (let n = count - 1; n >= 0; n--) {
      const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 7 * n);
      if (start.getTime() < first) continue;
      const v = entries.filter(e => monday(from(e.on)).getTime() === start.getTime()).map(e => e.value);
      const sum = v.reduce((a, b) => a + b, 0);
      out.push({ label: short(start), value: mode === 'sum' ? sum : !v.length ? null : mode === 'max' ? Math.max(...v) : Math.round(sum / v.length) });
    }
    return out;
  }

  // Round numbers for the side of the graph.
  function scale(values, { line, max }) {
    let lo = line ? Math.min(...values) : 0, hi = max || Math.max(...values, 1);
    if (line && hi === lo) { lo = Math.max(0, lo - 5); hi += 5; }
    const raw = (hi - lo) / 4, ten = 10 ** Math.floor(Math.log10(raw));
    const step = Math.max(line ? 0.5 : 1, [1, 2, 2.5, 5, 10].map(m => m * ten).find(s => s >= raw - 1e-9));
    lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step - 1e-9) * step;
    const ticks = []; for (let t = lo; t <= hi + 1e-9; t += step) ticks.push(Math.round(t * 100) / 100);
    return ticks;
  }

  function layout(points, w, size, ticks) {
    const left = Math.max(...ticks.map(t => t.toLocaleString('en').length)) * size * 0.62 + size;
    return { left, slot: (w - left) / Math.max(points.length, 5) };
  }

  // o: { w, h, size, line, max, sel, c: { mark, dim, ink, soft, line, bg } }
  function svg(points, o) {
    const values = points.map(p => p.value).filter(v => v !== null);
    if (!values.length) return '';
    const { w, h, size, c } = o, ticks = scale(values, o), lo = ticks[0], hi = ticks[ticks.length - 1];
    const { left, slot } = layout(points, w, size, ticks), k = size / 13;
    const top = size * 2, base = h - size * 2;
    const x = n => left + slot * (n + 0.5), y = v => base - (v - lo) / (hi - lo) * (base - top);
    const text = (tx, ty, s, anchor, fill, bold) => `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${anchor}" font-size="${size}" ${bold ? 'font-weight="700"' : ''} style="fill:${fill}">${esc(s)}</text>`;
    let out = ticks.map(t => `<path d="M${left} ${y(t).toFixed(1)}H${w}" fill="none" stroke-width="${k}" style="stroke:${c.line}"/>` + text(left - size * 0.5, y(t) + size * 0.35, t.toLocaleString('en'), 'end', c.soft)).join('');
    if (o.line) {
      const dots = points.map((p, n) => [n, p.value]).filter(p => p[1] !== null);
      out += `<path d="M${dots.map(([n, v]) => x(n).toFixed(1) + ' ' + y(v).toFixed(1)).join('L')}" fill="none" stroke-width="${2 * k}" stroke-linejoin="round" stroke-linecap="round" style="stroke:${c.mark}"/>`;
      out += dots.map(([n, v]) => `<circle cx="${x(n).toFixed(1)}" cy="${y(v).toFixed(1)}" r="${(n === o.sel ? 7 : 5) * k}" stroke-width="${2 * k}" style="fill:${c.mark};stroke:${c.bg}"/>`).join('');
    } else {
      const b = Math.min(24 * k, slot * 0.7);
      out += points.map((p, n) => {
        if (!p.value) return '';
        const t = y(p.value), r = Math.min(4 * k, base - t), l = x(n) - b / 2;
        return `<path d="M${l.toFixed(1)} ${base}V${(t + r).toFixed(1)}q0 ${-r} ${r} ${-r}h${(b - 2 * r).toFixed(1)}q${r} 0 ${r} ${r}V${base}z" style="fill:${o.dim && n !== o.sel ? c.dim : c.mark}"/>`;
      }).join('');
    }
    const p = points[o.sel];
    if (p && p.value !== null) {
      const s = p.value.toLocaleString('en'), half = s.length * size * 0.32;
      out += text(Math.min(x(o.sel), w - half), y(p.value) - size * (o.line ? 0.9 : 0.5), s, 'middle', c.ink, true);
    }
    // Dates: as many as fit, counting back from the newest one.
    const every = Math.ceil(size * 4 / slot);
    points.forEach((q, n) => { if ((points.length - 1 - n) % every === 0) out += text(Math.min(x(n), w - size * 1.7), h - size * 0.5, q.label, 'middle', c.soft); });
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="system-ui,Roboto,sans-serif" aria-hidden="true">${out}</svg>`;
  }
  // Which point is under a finger or mouse.
  function at(points, o, px) {
    const values = points.map(p => p.value).filter(v => v !== null);
    const { left, slot } = layout(points, o.w, o.size, scale(values, o));
    return Math.min(points.length - 1, Math.max(0, Math.floor((px - left) / slot)));
  }

  // The exported picture: always light, made to look right in a chat or a post.
  function poster(points, o, { title, sub, foot }) {
    const c = { mark: '#c4161c', ink: '#1b1617', soft: '#625759', line: '#ddd3d4', bg: '#ffffff' };
    const chart = svg(points, { ...o, dim: false, c, w: 960, h: 640, size: 28 }).replace('<svg ', '<svg x="60" y="300" ');
    // Long exercise names get smaller letters instead of running off the picture.
    const big = Math.min(56, 960 / (title.length * 0.56));
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080" font-family="system-ui,Roboto,sans-serif"><path d="M0 0H1080V1080H0z" fill="#fff"/><path d="M0 0H1080V96H0z" fill="#c4161c"/>
      <text x="60" y="62" font-size="38" font-weight="700" fill="#fff">Fritz FitPlan</text>
      <text x="60" y="190" font-size="${big.toFixed(1)}" font-weight="700" fill="${c.ink}">${esc(title)}</text>
      <text x="60" y="244" font-size="32" fill="${c.soft}">${esc(sub)}</text>${chart}
      <text x="60" y="1020" font-size="30" fill="${c.ink}">${esc(foot)}</text></svg>`;
  }

  const api = { lastWorkouts, weeks, scale, svg, at, poster };
  if (typeof module !== 'undefined') module.exports = api; else root.FitGraph = api;
})(this);
