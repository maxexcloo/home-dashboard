// Pixel art as SVG, drawn in as few pieces as possible: every pixel of one colour becomes a single <path>
// (a run of neighbouring pixels is one step in it), instead of a <rect> per pixel. The picture is the same;
// the browser has a few shapes to draw rather than thousands.

// cells: [x, y, attrs][]. attrs is the pixel's look as SVG attributes (fill="#fff" class="win"); pixels that
// share it share a path. Where two cells land on the same spot, the later look's path is drawn later.

export function cellPaths(cells) {
  const looks = new Map();
  for (const [x, y, attrs] of cells) {
    if (!looks.has(attrs)) looks.set(attrs, []);
    looks.get(attrs).push([x, y]);
  }
  let out = "";
  for (const [attrs, list] of looks) {
    list.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    let d = "";
    for (let i = 0; i < list.length;) {
      const [x, y] = list[i];
      let w = 1;
      while (++i < list.length && list[i][1] === y && list[i][0] <= x + w)
        if (list[i][0] === x + w) w++;
      d += `M${x} ${y}h${w}v1h-${w}z`;
    }
    out += `<path ${attrs} d="${d}"/>`;
  }
  return out;
}

// rows: strings (or arrays) of letters, one letter per pixel; pal: letter -> colour (letters not in it are
// empty); y0: the first row's y; tag: letter -> class, for pixels that are recoloured from CSS.
export function pixelPaths(rows, pal, y0 = 0, tag = {}) {
  const cells = [];
  rows.forEach((row, y) =>
    [...row].forEach(
      (ch, x) =>
        pal[ch] &&
        cells.push([x, y + y0, `fill="${pal[ch]}"${tag[ch] ? ` class="${tag[ch]}"` : ""}`]),
    ),
  );
  return cellPaths(cells);
}
