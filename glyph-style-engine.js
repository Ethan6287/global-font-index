(function (root) {
  const side = 96;
  const recipes = {
    ink: { accent: '#8f6b45', shadow: [2, 3, .42], rough: .18, outline: 0, gap: 5 },
    seal: { accent: '#734627', shadow: [1, 2, .5], rough: .04, outline: 1, gap: 7 },
    song: { accent: '#8d6d51', shadow: [1, 2, .32], rough: .02, outline: 0, gap: 7 },
    bold: { accent: '#7d421f', shadow: [2, 3, .5], rough: .03, outline: 2, gap: 3 },
    grid: { accent: '#477b9e', shadow: [1, 2, .38], rough: 0, outline: 0, gap: 8 },
    playful: { accent: '#b85c42', shadow: [2, 2, .35], rough: .05, outline: 1, gap: 4 },
    classic: { accent: '#8b704c', shadow: [1, 2, .35], rough: 0, outline: 0, gap: 6 },
    editorial: { accent: '#9c5e58', shadow: [1, 2, .35], rough: .02, outline: 0, gap: 8 },
    condensed: { accent: '#776f63', shadow: [1, 2, .48], rough: .03, outline: 1, gap: 3 },
    ornate: { accent: '#9a6d2f', shadow: [2, 3, .5], rough: .06, outline: 1, gap: 6 },
    script: { accent: '#a94c61', shadow: [2, 2, .28], rough: .12, outline: 0, gap: 4 },
    pop: { accent: '#c54d37', shadow: [3, 3, .5], rough: .03, outline: 2, gap: 3 },
    mono: { accent: '#4e7188', shadow: [1, 2, .4], rough: 0, outline: 0, gap: 5 },
  };
  const recipeFor = key => recipes[key] || recipes.classic;
  function hex(value) {
    const clean = String(value || '#eee7d6').replace('#', '').padEnd(6, 'e');
    return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)].map(n => Number.isFinite(n) ? n : 238);
  }
  function dilate(mask, amount) {
    if (!amount) return mask;
    const out = new Uint8Array(mask.length);
    for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
      let value = 0;
      for (let dy = -amount; dy <= amount; dy++) for (let dx = -amount; dx <= amount; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < side && yy < side) value = Math.max(value, mask[yy * side + xx]);
      }
      out[y * side + x] = value;
    }
    return out;
  }
  function paint(canvas, glyphs, color, key) {
    const recipe = recipeFor(key), rgb = hex(color), count = Math.max(1, glyphs?.length || 1), gap = recipe.gap;
    canvas.width = side * count + gap * Math.max(0, count - 1); canvas.height = side;
    const ctx = canvas.getContext('2d'), image = ctx.createImageData(canvas.width, side), accent = hex(recipe.accent);
    const setPixel = (x, y, c, a) => {
      if (x < 0 || y < 0 || x >= canvas.width || y >= side || a <= 0) return;
      const i = (y * canvas.width + x) * 4;
      image.data[i] = c[0]; image.data[i + 1] = c[1]; image.data[i + 2] = c[2]; image.data[i + 3] = Math.max(image.data[i + 3], Math.min(255, a));
    };
    glyphs.forEach((glyph, column) => {
      const mask = glyph.mask || new Uint8Array(side * side), outline = dilate(mask, recipe.outline);
      for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
        const i = y * side + x, alpha = mask[i], outer = outline[i], ox = column * (side + gap);
        if (outer && outer > alpha) setPixel(x + ox, y, [22, 19, 18], Math.round((outer - alpha) * .7));
        if (!alpha) continue;
        const t = y / Math.max(1, side - 1), c = [Math.round(rgb[0] * (1 - t) + accent[0] * t), Math.round(rgb[1] * (1 - t) + accent[1] * t), Math.round(rgb[2] * (1 - t) + accent[2] * t)];
        const noise = recipe.rough ? 1 - recipe.rough * (((x * 17 + y * 31 + column * 13) % 19) / 19) : 1;
        setPixel(x + ox, y, c, Math.round(alpha * noise));
        if (recipe.shadow[2]) setPixel(x + ox + recipe.shadow[0], y + recipe.shadow[1], [0, 0, 0], Math.round(alpha * recipe.shadow[2]));
      }
    });
    ctx.putImageData(image, 0, 0);
  }
  root.GfiGlyphStyleEngine = { recipes, recipeFor, paint };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.GfiGlyphStyleEngine;
})(globalThis);
