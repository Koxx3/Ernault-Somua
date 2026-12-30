/* Le ruban : cinq bandes parallèles le long d'une ligne brisée à angles arrondis.
   points : [[x, y], ...] ; r : rayon au milieu du ruban ; w : largeur d'une bande ; gap : jour entre deux bandes. */
const COLORS = ['var(--b1)', 'var(--b2)', 'var(--b3)', 'var(--b4)', 'var(--b5)'];

export function ribbon(points, { r = 220, w = 22, gap = 5, colors = COLORS } = {}) {
  const pitch = w + gap;
  return colors.map((color, i) => {
    const off = (i - (colors.length - 1) / 2) * pitch;
    const at = (k) => points[k];
    let d = '';
    for (let k = 0; k < points.length; k++) {
      const p = at(k);
      const a = points[k - 1];
      const b = points[k + 1];
      const dir = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; };
      const d1 = a ? dir(a, p) : dir(p, b);
      const d2 = b ? dir(p, b) : d1;
      const n1 = [-d1[1], d1[0]];
      const n2 = [-d2[1], d2[0]];
      if (!a || !b) { d += `${k ? 'L' : 'M'}${p[0] + n1[0] * off} ${p[1] + n1[1] * off}`; continue; }
      const cross = d1[0] * d2[1] - d1[1] * d2[0];
      const turn = Math.atan2(cross, d1[0] * d2[0] + d1[1] * d2[1]);
      if (Math.abs(turn) < 0.01) continue;
      const t = r * Math.tan(Math.abs(turn) / 2);
      const s = Math.sign(turn);
      const rad = Math.max(0.1, r - s * off);
      d += `L${p[0] - d1[0] * t + n1[0] * off} ${p[1] - d1[1] * t + n1[1] * off}`;
      d += `A${rad} ${rad} 0 0 ${s > 0 ? 1 : 0} ${p[0] + d2[0] * t + n2[0] * off} ${p[1] + d2[1] * t + n2[1] * off}`;
    }
    return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
  }).join('');
}

/** Cercles concentriques (face dressée) : mêmes couleurs, même pas. */
export function rings(cx, cy, r, { w = 22, gap = 5, colors = COLORS } = {}) {
  return colors.map((c, i) => `<circle cx="${cx}" cy="${cy}" r="${r - i * (w + gap)}" fill="none" stroke="${c}" stroke-width="${w}"/>`).join('');
}
