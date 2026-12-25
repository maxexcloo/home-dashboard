// Turning a sensor's history into a smooth line.

export function bucket(points, start, size) {
  const buckets = new Map();
  for (const p of points) {
    const i = Math.max(0, Math.floor((p.t - start) / size));
    const b = buckets.get(i) ?? { sum: 0, n: 0 };
    b.sum += p.v;
    b.n++;
    buckets.set(i, b);
  }
  return [...buckets.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([i, b]) => ({ t: start + i * size, v: b.sum / b.n }));
}

export function smoothPath(pts) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const [p1, p2] = [pts[i], pts[i + 1]];
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

export const mixHex = (a, b, t) =>
  "#" +
  [1, 3, 5]
    .map((k) =>
      Math.round(parseInt(a.slice(k, k + 2), 16) * (1 - t) + parseInt(b.slice(k, k + 2), 16) * t)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
