/* global FurnitureRegistry, FurnitureModelKit */
/** Potted plants and flowers. */
(function (registry, kit) {
  'use strict';

  const { range } = kit;

  const GREENS = ['#2F6B2E', '#3F7F37', '#57944A'];
  const pick = (list, random) => list[Math.floor(random() * list.length)];

  /** Hollow pot with rim and soil. Returns the soil height. */
  function pot(m, { radius, height, material, palette, saucer, style }) {
    const lift = saucer ? 0.014 : 0;
    const r = radius;
    const profiles = {
      classic: [[0, 0], [r * 0.66, 0], [r * 0.9, height * 0.78], [r * 0.9, height * 0.79], [r, height * 0.8], [r, height], [r * 0.9, height], [r * 0.86, height * 0.8]],
      round: [[0, 0], [r * 0.5, 0], [r * 0.82, height * 0.18], [r, height * 0.5], [r * 0.95, height * 0.8], [r * 0.82, height], [r * 0.75, height], [r * 0.86, height * 0.78]],
      tapered: [[0, 0], [r * 0.7, 0], [r * 0.72, 0.006], [r, height - 0.006], [r * 0.99, height], [r * 0.9, height], [r * 0.88, height * 0.8]],
    };
    m.lathe(profiles[style], material, [0, lift, 0], { segments: 40, hard: style !== 'round' });
    if (saucer) m.lathe([[0, 0], [r * 0.86, 0], [r * 1.02, 0.022], [r * 0.97, 0.022], [r * 0.84, 0.008], [0, 0.008]], material, [0, 0, 0], { segments: 40 });
    const soilY = lift + height * 0.87;
    m.lathe([[r * 0.93, 0], [r * 0.5, height * 0.03], [0, height * 0.04]], palette.finish('rubber', '#4A3324'), [0, soilY, 0], { segments: 24 });
    return soilY;
  }

  /** Rose-like bloom of layered petals opening along +y. */
  function bloom(m, { size, material, centre, position, rotation, random }) {
    m.at(position, rotation, () => {
      [[7, 1, 1.35], [6, 0.8, 0.85], [4, 0.55, 0.4]].forEach(([count, scale, open], layer) => {
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + layer * 0.5 + random() * 0.2;
          m.at([0, layer * size * 0.05, 0], [0, a, 0], () => {
            m.leaf(size * scale, size * scale * 1.05, -0.7, material, [0, 0, size * 0.04], { rot: [open, 0, 0], segments: 4, widest: 0.62, fold: 0.3 });
          });
        }
      });
      m.sphere(size * 0.17, centre, [0, size * 0.16, 0], { segments: 8 });
    });
  }

  /** Domed cluster of leaves, optionally dotted with blooms. */
  function floweringBush(m, { base, radius, height, palette, random, blooms, petals }) {
    const leafSize = radius * 0.42;
    for (let i = 0; i < 95; i++) {
      const a = i * 2.39996;
      const t = (i + 0.5) / 95;
      const reach = Math.sqrt(t);
      const tilt = 0.25 + reach * 1.15;
      const y = base + height * (0.34 + 0.5 * (1 - t) * (0.55 + random() * 0.45));
      m.at([Math.sin(a) * reach * radius * 0.68, y, Math.cos(a) * reach * radius * 0.68], [0, a, 0], () => {
        m.leaf(leafSize * (0.8 + random() * 0.5), leafSize * 0.55, 0.6, palette.finish('leaf', pick(GREENS, random)), null, { rot: [tilt, 0, 0], segments: 4 });
      });
    }
    range(0, 1, 10).forEach((t) => {
      const a = t * Math.PI * 2;
      m.leg([Math.sin(a) * radius * 0.45, base + height * 0.6, Math.cos(a) * radius * 0.45], [Math.sin(a) * radius * 0.12, base, Math.cos(a) * radius * 0.12], 0.003, 0.004, palette.finish('leaf', '#4E7A3A'), 5);
    });
    for (let i = 0; i < blooms; i++) {
      const a = i * 2.39996 + 0.4;
      const reach = Math.sqrt((i + 0.4) / blooms);
      const size = radius * 0.3 * (0.85 + random() * 0.3);
      bloom(m, {
        size, random,
        material: palette.finish('leaf', pick(petals, random)),
        centre: palette.finish('leaf', '#E9B949'),
        position: [Math.sin(a) * reach * radius * 0.74, base + height * (0.97 - 0.42 * reach * reach) - size * 0.2, Math.cos(a) * reach * radius * 0.74],
        rotation: [Math.cos(a) * reach * 0.9, 0, -Math.sin(a) * reach * 0.9],
      });
    }
  }

  registry.register('flowerPot', (m, { w, h, d, palette, premium, random }) => {
    const radius = Math.min(w, d) / 2;
    const base = pot(m, { radius: radius * 0.78, height: h * 0.4, material: palette.primary('clay'), palette, saucer: true, style: 'classic' });
    floweringBush(m, {
      base, radius, height: h - base, palette, random,
      blooms: premium ? 22 : 13,
      petals: premium ? ['#D6336C', '#F06595', '#FFF0F3'] : ['#D94841', '#F2784B'],
    });
  });

  registry.register('pottedPlant', (m, { w, h, d, palette, random }) => {
    // Ficus: braided trunk below a full, rounded crown.
    const radius = Math.min(w, d) / 2;
    const base = pot(m, { radius: radius * 0.62, height: h * 0.24, material: palette.primary('clay'), palette, saucer: true, style: 'classic' });
    const crownR = Math.min(radius * 0.88, h * 0.27);
    const crownY = h - crownR * 1.04;
    const bark = palette.finish('wood', '#8A6B4A');
    [0, 1, 2].forEach((strand) => m.tube(range(0, 1, 16).map((t) => {
      const a = t * Math.PI * 5 + (strand * Math.PI * 2) / 3;
      return [Math.cos(a) * 0.011, base + t * (crownY - base), Math.sin(a) * 0.011];
    }), 0.009, bark, { segments: 40, sides: 6 }));
    m.sphere(crownR * 0.62, palette.finish('leaf', '#1F4A22'), [0, crownY, 0], { segments: 12 });
    const leaves = 380;
    for (let i = 0; i < leaves; i++) {
      const y = 1 - (2 * (i + 0.5)) / leaves;
      const a = i * 2.39996;
      const shell = 0.62 + random() * 0.3;
      const ring = Math.sqrt(1 - y * y);
      const size = crownR * 0.36 * (0.8 + random() * 0.4);
      m.at([Math.sin(a) * ring * crownR * shell, crownY + y * crownR * shell, Math.cos(a) * ring * crownR * shell], [0, a, 0], () => {
        m.leaf(size, size * 0.48, 0.7, palette.finish('leaf', pick(GREENS, random)), null, { rot: [Math.acos(y) * 0.75 + 0.35 + (random() - 0.5) * 0.7, 0, 0], segments: 3 });
      });
    }
  });

  registry.register('indoorPlant', (m, { w, h, d, palette, random }) => {
    // Rubber plant: upright stems with broad glossy leaves.
    const radius = Math.min(w, d) / 2;
    const base = pot(m, { radius: radius * 0.72, height: h * 0.26, material: palette.primary('ceramic'), palette, style: 'tapered' });
    const stem = palette.finish('wood', '#6E5A3C');
    [[0, 1], [2.1, 0.8], [4.2, 0.66]].forEach(([turn, tall]) => {
      const top = base + (h * 0.86 - base) * tall;
      const lean = radius * 0.28;
      const at = (t) => [Math.sin(turn) * lean * (0.25 + t), base + (top - base) * t, Math.cos(turn) * lean * (0.25 + t)];
      m.tube([at(0), at(0.5), at(1)], 0.009, stem, { sides: 6 });
      const count = Math.round(11 * tall);
      for (let i = 0; i < count; i++) {
        const t = 0.24 + (0.76 * i) / (count - 1);
        const a = i * 2.39996 + turn;
        const size = radius * (0.95 - 0.35 * t);
        m.at(at(t), [0, a, 0], () => {
          m.leaf(size, size * 0.46, 0.75, palette.finish('leaf', pick(['#1F4D2B', '#2C6236', '#3B7440'], random)), [0, 0, 0.008], { rot: [1.05 - t * 0.75, 0, 0], segments: 6, widest: 0.48 });
        });
      }
    });
  });

  /** Heart-shaped monstera blade with deep side splits, growing along +y. */
  function monsteraOutline(size) {
    const lobes = 6;
    const right = [[0, -0.02]];
    const edge = (t) => 0.52 * Math.pow(Math.sin(Math.PI * Math.pow(0.1 + t * 0.9, 0.68)), 0.75);
    right.push([0.16, -0.14], [0.34, -0.1]);
    for (let i = 0; i < lobes; i++) {
      const start = i / lobes;
      const end = (i + 0.78) / lobes;
      const cut = (i + 0.9) / lobes;
      right.push([edge(start), start * 0.92 + 0.02], [edge((start + end) / 2) * 1.03, (start + end) * 0.46 + 0.05], [edge(end), end * 0.92 + 0.05]);
      if (i < lobes - 1) right.push([edge(cut) * 0.36, cut * 0.92 - 0.04]);
    }
    const tip = [[0, 1.03]];
    const left = right.slice(1).reverse().map(([x, y]) => [-x, y]);
    return right.concat(tip, left).map(([x, y]) => [x * size, y * size]);
  }

  registry.register('monstera', (m, { w, h, d, palette, random }) => {
    const radius = Math.min(w, d) / 2;
    const base = pot(m, { radius: radius * 0.66, height: h * 0.22, material: palette.primary('ceramic'), palette, style: 'round' });
    const stem = palette.finish('leaf', '#4C7A3D');
    const leaves = 13;
    for (let i = 0; i < leaves; i++) {
      const t = i / (leaves - 1);
      const a = i * 2.39996;
      const reach = radius * (0.52 - 0.4 * t);
      const y = base + (h - base) * (0.26 + 0.6 * t);
      const size = Math.min(radius * 0.78, h * 0.25) * (0.8 + random() * 0.3);
      const tip = [Math.sin(a) * reach, y, Math.cos(a) * reach];
      m.tube([[Math.sin(a) * 0.02, base, Math.cos(a) * 0.02], [tip[0] * 0.35, base + (y - base) * 0.62, tip[2] * 0.35], tip], 0.0055, stem, { sides: 6, segments: 12 });
      m.at(tip, [0, a, 0], () => {
        const blade = palette.finish('leaf', pick(['#1F5A2C', '#2B6E35', '#3A8042'], random));
        m.at(null, [1.25 - t * 0.55, 0, (random() - 0.5) * 0.5], () => {
          m.extrude(monsteraOutline(size), 0.003, blade);
          m.leg([0, 0, 0.003], [0, size * 0.95, 0.003], 0.0035, 0.0012, stem, 5);
        });
      });
    }
  });

  registry.register('snakePlant', (m, { w, h, d, palette, random }) => {
    const radius = Math.min(w, d) / 2;
    const base = pot(m, { radius: radius * 0.85, height: h * 0.32, material: palette.primary('ceramic'), palette, style: 'tapered' });
    const edge = palette.finish('leaf', '#C9C46A');
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996;
      const reach = radius * 0.6 * Math.sqrt(i / 16);
      const tall = (h - base) * (1 - 0.5 * (i / 16)) * (0.88 + random() * 0.12);
      const wide = radius * 0.34;
      const lean = 0.05 + (i / 16) * 0.2;
      m.at([Math.sin(a) * reach, base - 0.01, Math.cos(a) * reach], [0, a, 0], () => {
        const shape = { segments: 10, widest: 0.42, fold: 0.35, rot: [lean, (random() - 0.5) * 1.2, 0] };
        m.leaf(tall, wide * 1.2, 0.1, edge, [0, 0, -0.0015], shape);
        const blade = palette.finish('leaf', pick(['#2F5D3A', '#3C6E45', '#28503A'], random));
        [0.0015, -0.0045].forEach((z) => m.leaf(tall * 0.985, wide * 0.9, 0.1, blade, [0, 0, z], shape));
      });
    }
  });

  registry.register('arecaPalm', (m, { w, h, d, palette, random }) => {
    const radius = Math.min(w, d) / 2;
    const base = pot(m, { radius: radius * 0.42, height: h * 0.18, material: palette.primary('clay'), palette, style: 'round' });
    const cane = palette.finish('leaf', '#A9A555');
    const fronds = 15;
    for (let i = 0; i < fronds; i++) {
      const a = i * 2.39996;
      const t = i / (fronds - 1);
      const reach = radius * (1.02 - 0.5 * t);
      const top = base + (h - base) * (0.52 + 0.48 * t);
      const at = (s) => [
        Math.sin(a) * (0.03 + reach * Math.pow(s, 2.2)),
        base + (top - base) * (Math.sin(Math.min(1, s * 1.12) * Math.PI / 2) - 0.16 * Math.pow(s, 5)),
        Math.cos(a) * (0.03 + reach * Math.pow(s, 2.2)),
      ];
      m.tube(range(0, 1, 6).map(at), 0.005, cane, { segments: 14, sides: 5 });
      const green = palette.finish('leaf', pick(['#4B8B3B', '#5E9E45', '#3D7A35'], random));
      range(0.4, 0.99, 13).forEach((s) => {
        const size = radius * 0.62 * Math.sin(Math.PI * Math.min(0.94, 0.22 + (s - 0.4) * 1.2));
        [-1, 1].forEach((side) => m.at(at(s), [0, a, 0], () => {
          m.leaf(size, size * 0.13, 0.5, green, null, { rot: [Math.PI / 2 - 0.35 + s * 0.5, 0, 0].map((v, k) => (k === 2 ? -side * 0.85 : v)), segments: 3 });
        }));
      });
    }
  });

  registry.register('flowerVase', (m, { w, h, d, palette, random }) => {
    const radius = Math.min(w, d) / 2;
    const tall = h * 0.46;
    m.lathe([[0, 0], [radius * 0.36, 0], [radius * 0.42, 0.006], [radius * 0.62, tall * 0.35], [radius * 0.56, tall * 0.62], [radius * 0.3, tall * 0.88], [radius * 0.36, tall], [radius * 0.31, tall], [radius * 0.25, tall * 0.88], [0, tall * 0.7]],
      palette.primary('ceramic'), null, { segments: 40 });
    const stem = palette.finish('leaf', '#4E7A3A');
    for (let i = 0; i < 11; i++) {
      const a = i * 2.39996;
      const reach = Math.sqrt((i + 0.2) / 11);
      const head = [Math.sin(a) * reach * radius * 0.78, h - radius * 0.24 - reach * reach * h * 0.16, Math.cos(a) * reach * radius * 0.78];
      m.tube([[0, tall * 0.8, 0], [head[0] * 0.4, (tall + head[1]) / 2, head[2] * 0.4], head], 0.0035, stem, { sides: 5, segments: 10 });
      bloom(m, {
        size: radius * 0.36, random,
        material: palette.finish('leaf', pick(['#F4C6CF', '#E58A9B', '#FBF3E6', '#C9435E'], random)),
        centre: palette.finish('leaf', '#E9B949'),
        position: head, rotation: [Math.cos(a) * reach * 0.8, 0, -Math.sin(a) * reach * 0.8],
      });
      m.at([head[0] * 0.6, tall + (head[1] - tall) * 0.45, head[2] * 0.6], [0, a + 1, 0], () => {
        m.leaf(radius * 0.55, radius * 0.22, 0.6, palette.finish('leaf', pick(GREENS, random)), null, { rot: [0.9, 0, 0], segments: 4 });
      });
    }
  });
})(FurnitureRegistry, FurnitureModelKit);
