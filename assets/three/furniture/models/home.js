/* global FurnitureRegistry, FurnitureModelKit */
/** Household extras: hallway, nursery, gym, prayer and feature pieces. */
(function (registry, kit) {
  'use strict';

  const { range } = kit;
  const CORNERS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  registry.register('kitchenIsland', (m, { w, h, d, palette, premium }) => {
    const wood = palette.primary('wood');
    const top = 0.04;
    const plinth = 0.08;
    const bodyD = d * 0.72;
    const bodyZ = -d / 2 + bodyD / 2 + 0.02;
    const bodyH = h - top - plinth;
    const front = bodyZ + bodyD / 2;
    m.box(w, top, d, palette.finish('marble', '#F5F3EF'), [0, h - top / 2, 0], { r: 0.006, smooth: 2 });
    m.box(w - 0.1, plinth, bodyD - 0.08, palette.finish('paint', '#2A2A2C'), [0, plinth / 2, bodyZ], { r: 0.002 });
    m.box(w - 0.04, bodyH, bodyD, wood, [0, plinth + bodyH / 2, bodyZ], { r: 0.004, grain: 'y' });
    // Fluted seating side below the overhang, drawers on the working side.
    const flutes = Math.round((w - 0.06) / 0.05);
    range(-1, 1, flutes - 1).forEach((t) => m.cylinder(0.019, 0.019, bodyH - 0.02, wood, [t * (w / 2 - 0.045), plinth + bodyH / 2, front], { segments: 10 }));
    const columns = Math.max(2, Math.round(w / 0.6));
    const columnW = (w - 0.06) / columns;
    const back = bodyZ - bodyD / 2;
    for (let c = 0; c < columns; c++) {
      const x = -(w - 0.06) / 2 + columnW * (c + 0.5);
      [[0.14, 0.27], [0.5, 0.42], [0.86, 0.27]].forEach(([level, share]) => {
        m.box(columnW - 0.008, bodyH * share - 0.008, 0.018, wood, [x, plinth + bodyH * (1 - level), back - 0.006], { r: 0.003, grain: 'x' });
        m.cylinder(0.005, 0.005, columnW * 0.4, palette.hardware(), [x, plinth + bodyH * (1 - level + share * 0.3), back - 0.03], { rot: [0, 0, Math.PI / 2], segments: 10 });
      });
    }
    m.box(w * 0.2, 0.018, d * 0.3, palette.finish('wood', '#A97C50'), [-w * 0.24, h + 0.009, 0], { r: 0.006, rot: [0, 0.2, 0] });
    m.lathe([[0.04, 0], [0.09, 0.03], [0.13, 0.075], [0.125, 0.075], [0.08, 0.03], [0, 0.014]], palette.finish('ceramic', premium ? '#2F4858' : '#EDE6DA'), [w * 0.2, h, 0]);
    range(0, 1, 4).forEach((t, i) => m.sphere(0.036, palette.finish('gloss', i % 2 ? '#7FA33A' : '#E0A52B'), [w * 0.2 + Math.cos(t * 5) * 0.05, h + 0.06, Math.sin(t * 5) * 0.05], { segments: 12 }));
  });

  registry.register('coatRack', (m, { w, h, d, palette }) => {
    const wood = palette.primary('wood');
    const reach = Math.min(w, d) / 2;
    m.lathe([[0.02, 0.12], [0.022, 0.2], [0.018, h * 0.5], [0.022, h - 0.06], [0.014, h - 0.03], [0.02, h - 0.015], [0, h]], wood, null, { segments: 20 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const c = Math.cos(a);
      const s = Math.sin(a);
      m.tube([[c * 0.015, 0.22, s * 0.015], [c * reach * 0.6, 0.12, s * reach * 0.6], [c * reach * 0.95, 0.014, s * reach * 0.95]], 0.014, wood);
      [[h * 0.94, 0.62], [h * 0.76, 0.5]].forEach(([y, far], ring) => {
        const b = a + ring * (Math.PI / 4);
        const cb = Math.cos(b) * reach * far;
        const sb = Math.sin(b) * reach * far;
        m.tube([[cb * 0.05, y - 0.05, sb * 0.05], [cb * 0.6, y - 0.05, sb * 0.6], [cb, y + 0.03, sb]], 0.009, wood);
        m.sphere(0.015, palette.hardware(), [cb, y + 0.035, sb], { segments: 10 });
      });
    }
    // A coat hung on one arm and a hat on another.
    const a = Math.PI / 4;
    const coat = palette.finish('fabric', '#5B6B73');
    m.at([Math.cos(a) * reach * 0.62, h * 0.94, Math.sin(a) * reach * 0.62], [0, Math.PI / 2 - a, 0], () => m.surface(range(0, 1, 14), range(0, Math.PI * 2, 28), (t, b) => {
      const flare = 0.03 + 0.12 * Math.pow(t, 0.45) + 0.03 * t;
      const fold = 1 + 0.12 * t * Math.sin(b * 7);
      return [Math.cos(-b) * flare * fold, -t * h * 0.46, Math.sin(-b) * flare * 0.5 * fold];
    }, coat));
    m.at([Math.cos(a) * reach * 0.62, h * 0.94, Math.sin(a) * reach * 0.62], [0, Math.PI / 2 - a, 0], () => [-1, 1].forEach((s) => m.tube([[s * 0.05, -0.03, 0], [s * 0.13, -0.1, 0.01], [s * 0.17, -h * 0.2, 0.03], [s * 0.175, -h * 0.34, 0.05]], 0.034, coat, { sides: 10 })));
    m.lathe([[0.15, 0], [0.152, 0.006], [0.085, 0.012], [0.078, 0.07], [0.055, 0.095], [0, 0.09]], palette.finish('fabric', '#B08A5B'), [-Math.cos(a) * reach * 0.6, h * 0.96, -Math.sin(a) * reach * 0.6], { segments: 28 });
  });

  registry.register('babyCrib', (m, { w, h, d, palette }) => {
    const wood = palette.primary('wood');
    const post = 0.04;
    const baseY = h * 0.36;
    const railY = h - 0.05;
    CORNERS.forEach(([sx, sz]) => {
      m.box(post, h, post, wood, [sx * (w / 2 - post / 2), h / 2, sz * (d / 2 - post / 2)], { r: 0.01, smooth: 2 });
    });
    const barsAlong = Math.round(w / 0.075);
    const barsAcross = Math.round(d / 0.075);
    [-1, 1].forEach((s) => {
      [baseY - 0.05, railY].forEach((y) => {
        m.box(w - post, 0.035, 0.022, wood, [0, y, s * (d / 2 - post / 2)], { r: 0.008 });
        m.box(0.022, 0.035, d - post, wood, [s * (w / 2 - post / 2), y, 0], { r: 0.008 });
      });
      const barH = railY - baseY + 0.05;
      const barY = baseY - 0.05 + barH / 2;
      range(-1, 1, barsAlong).slice(1, -1).forEach((t) => m.cylinder(0.007, 0.007, barH, wood, [t * (w / 2 - post / 2), barY, s * (d / 2 - post / 2)], { segments: 8 }));
      range(-1, 1, barsAcross).slice(1, -1).forEach((t) => m.cylinder(0.007, 0.007, barH, wood, [s * (w / 2 - post / 2), barY, t * (d / 2 - post / 2)], { segments: 8 }));
    });
    m.box(w - post * 1.6, 0.02, d - post * 1.6, wood, [0, baseY - 0.04, 0], { r: 0.003 });
    m.cushion(w - post * 2.2, 0.12, d - post * 2.2, palette.finish('fabric', '#FBF9F4'), [0, baseY + 0.03, 0], { k: 9, segments: 10 });
    m.box(w * 0.46, 0.03, d - post * 2.6, palette.finish('fabric', '#A9C3CF'), [w * 0.16, baseY + 0.095, 0], { r: 0.014, smooth: 2 });
    m.pillow(d * 0.5, 0.2, 0.07, palette.finish('fabric', '#F3E3D3'), [-w * 0.36, baseY + 0.115, 0], { rot: [-Math.PI / 2, 0, Math.PI / 2] });
    // Teddy bear
    const fur = palette.finish('fabric', '#B07D4F');
    m.at([-w * 0.2, baseY + 0.09, d * 0.16], [0, 0.6, 0], () => {
      m.sphere(0.055, fur, [0, 0.05, 0]);
      m.sphere(0.042, fur, [0, 0.13, 0]);
      m.sphere(0.018, palette.finish('fabric', '#E3C7A2'), [0, 0.122, 0.034], { segments: 10 });
      [-1, 1].forEach((s) => {
        m.sphere(0.017, fur, [s * 0.032, 0.166, 0], { segments: 10 });
        m.sphere(0.022, fur, [s * 0.056, 0.066, 0.02], { segments: 10 });
        m.sphere(0.025, fur, [s * 0.034, 0.018, 0.05], { segments: 10 });
        m.sphere(0.005, palette.finish('gloss', '#111111'), [s * 0.015, 0.14, 0.039], { segments: 6 });
      });
    });
  });

  registry.register('bunkBed', (m, { w, h, d, palette }) => {
    // Runs along z with the ladder on the +x side, near the foot.
    const wood = palette.primary('wood');
    const post = 0.07;
    const white = palette.finish('fabric', '#FBFAF7');
    CORNERS.forEach(([sx, sz]) => m.box(post, h, post, wood, [sx * (w / 2 - post / 2), h / 2, sz * (d / 2 - post / 2)], { r: 0.012, smooth: 2 }));
    [[h * 0.17, '#6C8EA4'], [h * 0.68, '#C98B4B']].forEach(([y, blanket], bunk) => {
      [-1, 1].forEach((s) => {
        m.box(0.03, 0.13, d - post, wood, [s * (w / 2 - post / 2), y, 0], { r: 0.008 });
        m.box(w - post, 0.13, 0.03, wood, [0, y, s * (d / 2 - post / 2)], { r: 0.008 });
        [0.16, 0.27].forEach((lift) => m.box(w - post, 0.07, 0.022, wood, [0, y + lift + 0.05, s * (d / 2 - post / 2)], { r: 0.006 }));
      });
      m.box(w - post, 0.02, d - post, wood, [0, y - 0.03, 0], { r: 0 });
      m.box(w - post * 1.7, 0.16, d - post * 1.7, white, [0, y + 0.07, 0], { r: 0.045, smooth: 3 });
      m.box(w - post * 1.55, 0.09, d * 0.58, palette.finish('fabric', blanket), [0, y + 0.125, d * 0.16], { r: 0.035, smooth: 3 });
      m.pillow(w * 0.62, 0.34, 0.13, white, [0, y + 0.2, -d / 2 + 0.28], { rot: [-1.35, 0, 0] });
      if (!bunk) return;
      [0.2, 0.31].forEach((lift) => {
        m.box(0.022, 0.06, d - post, wood, [-(w / 2 - post / 2), y + lift, 0], { r: 0.006 });
        m.box(0.022, 0.06, d * 0.66, wood, [w / 2 - post / 2, y + lift, -d * 0.15], { r: 0.006 });
      });
      m.box(0.03, 0.2, 0.05, wood, [w / 2 - post / 2, y + 0.18, d * 0.16], { r: 0.006 });
    });
    [d * 0.2, d * 0.42].forEach((z) => m.leg([w / 2 - 0.02, h * 0.68 + 0.32, z], [w / 2 + 0.0, 0, z], 0.02, 0.02, wood, 10));
    range(0.14, 0.86, 4).forEach((t) => m.cylinder(0.015, 0.015, d * 0.22, wood, [w / 2 - 0.02 * t, t * (h * 0.68 + 0.1), d * 0.31], { rot: [Math.PI / 2, 0, 0], segments: 10 }));
  });

  registry.register('aquarium', (m, { w, h, d, palette, random }) => {
    const wood = palette.primary('wood');
    const black = palette.finish('plastic', '#17181B');
    const standH = h * 0.5;
    const tankH = h - standH;
    m.box(w, standH, d, wood, [0, standH / 2, 0], { r: 0.008, grain: 'y' });
    [-1, 1].forEach((s) => {
      m.box(w / 2 - 0.02, standH - 0.05, 0.014, wood, [s * w / 4, standH / 2, d / 2 + 0.002], { r: 0.004, grain: 'y' });
      m.sphere(0.012, palette.hardware(), [s * 0.035, standH * 0.6, d / 2 + 0.018], { segments: 10 });
    });
    m.box(w, 0.025, d, black, [0, standH + 0.0125, 0], { r: 0.004 });
    m.box(w, 0.05, d, black, [0, h - 0.025, 0], { r: 0.008 });
    m.box(w * 0.8, 0.004, d * 0.4, palette.glow('#E9F8FF', 1.8), [0, h - 0.052, 0], { r: 0 });
    const floor = standH + 0.025;
    m.box(w - 0.02, 0.04, d - 0.02, palette.finish('clay', '#D9C29A'), [0, floor + 0.02, 0], { r: 0.004 });
    m.box(w - 0.02, tankH - 0.09, 0.004, palette.glow('#1E6F93', 0.35), [0, floor + (tankH - 0.09) / 2, -d / 2 + 0.012], { r: 0 });
    for (let i = 0; i < 7; i++) {
      m.cushion(0.06 + random() * 0.08, 0.05 + random() * 0.06, 0.06 + random() * 0.04, palette.finish('clay', '#77736C'), [(random() - 0.5) * w * 0.8, floor + 0.05, (random() - 0.5) * d * 0.4], { k: 2.6, segments: 5 });
    }
    for (let i = 0; i < 26; i++) {
      const cluster = [-0.36, -0.12, 0.33][i % 3];
      m.leaf((tankH - 0.12) * (0.4 + random() * 0.5), 0.022, 0.5, palette.finish('leaf', ['#3E8E41', '#6DB04A', '#2F7A4F'][i % 3]),
        [(cluster + (random() - 0.5) * 0.12) * w, floor + 0.03, -d * 0.12 + (random() - 0.5) * d * 0.3], { rot: [(random() - 0.5) * 0.3, random() * 6, 0], segments: 5 });
    }
    ['#F28C28', '#F2C230', '#E8505B', '#F28C28', '#4FA3E0', '#F2C230'].forEach((hex, i) => {
      const skin = palette.finish('gloss', hex);
      const at = [((i + 0.5) / 6 - 0.5) * w * 0.8, floor + tankH * (0.3 + random() * 0.4), (random() - 0.3) * d * 0.4];
      m.at(at, [0, random() > 0.5 ? 0.2 : Math.PI - 0.2, 0], () => {
        m.sphere(0.024, skin, null, { segments: 12, scale: [1.5, 0.9, 0.45] });
        m.extrude([[-0.03, 0], [-0.062, 0.024], [-0.052, 0], [-0.062, -0.024]], 0.003, skin);
        m.extrude([[0.01, 0.018], [-0.016, 0.034], [-0.022, 0.012]], 0.003, skin);
        [-1, 1].forEach((s) => m.sphere(0.0035, black, [0.024, 0.004, s * 0.008], { segments: 6 }));
      });
    });
    m.box(w - 0.004, tankH - 0.06, d - 0.004, palette.glass('#6FC3DC', 0.26), [0, floor + (tankH - 0.07) / 2, 0], { r: 0.002 });
  });

  registry.register('fireplace', (m, { w, h, d, palette, random }) => {
    const stone = palette.primary('marble');
    const dark = palette.finish('rubber', '#1B1614');
    const openW = w * 0.52;
    const openH = h * 0.56;
    const hearth = 0.05;
    const depth = d * 0.72;
    const z = -d / 2 + depth / 2;
    const side = (w * 0.94 - openW) / 2;
    m.box(w, hearth, d, stone, [0, hearth / 2, 0], { r: 0.008, smooth: 2 });
    [-1, 1].forEach((s) => {
      m.box(side, h - hearth - 0.06, depth, stone, [s * (openW + side) / 2, hearth + (h - hearth - 0.06) / 2, z], { r: 0.008 });
      m.box(side * 0.66, openH * 0.9, 0.025, stone, [s * (openW + side) / 2, hearth + openH * 0.52, z + depth / 2 + 0.008], { r: 0.01, smooth: 2 });
      m.box(side * 1.04, 0.06, 0.05, stone, [s * (openW + side) / 2, hearth + openH + 0.03, z + depth / 2 + 0.01], { r: 0.01, smooth: 2 });
    });
    const lintelH = h - hearth - openH - 0.06;
    m.box(openW + 0.02, lintelH, depth, stone, [0, hearth + openH + lintelH / 2, z], { r: 0.004 });
    m.box(w * 0.98, 0.03, d * 0.84, stone, [0, h - 0.06, -d * 0.08], { r: 0.012, smooth: 2 });
    m.box(w, 0.045, d * 0.9, stone, [0, h - 0.0225, -d * 0.05], { r: 0.008, smooth: 2 });
    m.box(openW, openH, 0.02, dark, [0, hearth + openH / 2, -d / 2 + 0.03], { r: 0 });
    [-1, 1].forEach((s) => m.box(0.012, openH, depth - 0.04, dark, [s * (openW / 2 - 0.004), hearth + openH / 2, z], { r: 0 }));
    m.box(openW, 0.012, depth - 0.04, dark, [0, hearth + openH - 0.005, z], { r: 0 });

    const bark = palette.finish('wood', '#4B3325');
    [[-0.05, 0.05, 0.16], [0.07, 0.05, -0.14], [0.01, 0.12, 0.42]].forEach(([dz, y, turn]) => m.cylinder(0.034, 0.038, openW * 0.62, bark, [0, hearth + y, z + dz], { rot: [0, turn, Math.PI / 2], segments: 12 }));
    m.cushion(openW * 0.6, 0.05, depth * 0.4, palette.glow('#E2430E', 1.1), [0, hearth + 0.015, z], { k: 3, segments: 6 });
    const flames = [['#FF6A13', 1, 11], ['#FFB52E', 0.7, 8], ['#FFF0B0', 0.4, 5]];
    flames.forEach(([hex, scale, count], layer) => {
      for (let i = 0; i < count; i++) {
        const x = ((i + 0.5) / count - 0.5) * openW * 0.56 * (1 - layer * 0.12);
        const tall = openH * 0.68 * scale * (0.6 + 0.4 * Math.cos((x / openW) * 4)) * (0.75 + random() * 0.35);
        m.leaf(tall, tall * 0.42, (random() - 0.5) * 0.5, palette.glow(hex, 1.6), [x, hearth + 0.06, z + layer * 0.02 + (random() - 0.5) * 0.05], { rot: [0, (random() - 0.5) * 0.9, (random() - 0.5) * 0.25], widest: 0.28, segments: 8 });
      }
    });
    m.lathe([[0.03, 0], [0.05, 0.05], [0.03, 0.13], [0.02, 0.17], [0.028, 0.18], [0.018, 0.17]], palette.finish('ceramic', '#2F4858'), [-w * 0.36, h, -d * 0.05], { segments: 24 });
    [0.15, 0.1].forEach((tall, i) => m.cylinder(0.024, 0.024, tall, palette.finish('ceramic', '#F4EBD8'), [w * (0.3 + i * 0.07), h + tall / 2, -d * 0.05]));
  });

  /** Home temple: carved platform, pillars, curved shikhara and brass lamps. */
  registry.register('poojaMandir', (m, { w, h, d, palette }) => {
    const wood = palette.primary('wood');
    const brass = palette.finish('metal', '#C9A045');
    const baseH = h * 0.3;
    const roofY = h * 0.68;
    m.box(w, 0.04, d, wood, [0, 0.02, 0], { r: 0.008, smooth: 2 });
    m.box(w * 0.94, baseH - 0.08, d * 0.94, wood, [0, baseH / 2, 0], { r: 0.006, grain: 'y' });
    m.box(w, 0.04, d, wood, [0, baseH - 0.02, 0], { r: 0.01, smooth: 2 });
    [-1, 1].forEach((s) => {
      m.box(w * 0.44, baseH - 0.13, 0.016, wood, [s * w * 0.225, baseH / 2, d * 0.47 + 0.004], { r: 0.005, grain: 'x' });
      m.torus(0.022, 0.004, brass, [s * w * 0.225, baseH / 2, d * 0.47 + 0.02], { segments: 20 });
      m.sphere(0.008, brass, [s * w * 0.225, baseH / 2 + 0.022, d * 0.47 + 0.018], { segments: 8 });
    });
    const pillarH = roofY - baseH;
    CORNERS.forEach(([sx, sz]) => m.lathe([
      [0.034, 0], [0.034, 0.03], [0.02, 0.045], [0.028, 0.075], [0.018, 0.1], [0.018, pillarH - 0.1], [0.03, pillarH - 0.07], [0.02, pillarH - 0.05], [0.036, pillarH - 0.02], [0.036, pillarH],
    ], wood, [sx * (w / 2 - 0.055), baseH, sz * (d / 2 - 0.055)], { segments: 20 }));
    m.box(w * 0.9, pillarH, 0.014, wood, [0, baseH + pillarH / 2, -d / 2 + 0.03], { r: 0, grain: 'y' });
    // Scalloped front arch
    const span = w / 2 - 0.08;
    const arch = [[-span, 0], [span, 0]].concat(range(0, Math.PI, 36).map((a) => [
      Math.cos(a) * span * 0.98, -h * 0.085 + Math.sin(a) * h * 0.055 - Math.abs(Math.sin(a * 5)) * h * 0.012,
    ]));
    m.extrude(arch.slice().reverse(), 0.018, wood, [0, roofY, d / 2 - 0.055]);
    m.box(w, 0.035, d, wood, [0, roofY + 0.0175, 0], { r: 0.008, smooth: 2 });
    m.box(w * 0.9, 0.03, d * 0.9, wood, [0, roofY + 0.05, 0], { r: 0.008, smooth: 2 });
    const spire = (x, z, radius, y, tall) => {
      m.lathe([[radius, 0], [radius * 1.04, tall * 0.12], [radius * 0.94, tall * 0.34], [radius * 0.68, tall * 0.58], [radius * 0.32, tall * 0.76], [radius * 0.36, tall * 0.8], [radius * 0.12, tall * 0.85], [0, tall * 0.86]], wood, [x, y, z], { segments: 32 });
      range(0, Math.PI * 2, 12).slice(1).forEach((a) => m.tube([[1.02, 0], [1.06, 0.12], [0.96, 0.34], [0.7, 0.58], [0.34, 0.76]].map(([k, t]) => [x + Math.cos(a) * radius * k, y + tall * t, z + Math.sin(a) * radius * k]), radius * 0.05, wood, { sides: 5, segments: 12 }));
      m.lathe([[radius * 0.1, 0], [radius * 0.2, tall * 0.035], [radius * 0.07, tall * 0.07], [radius * 0.1, tall * 0.085], [0, tall * 0.15]], brass, [x, y + tall * 0.85, z], { segments: 16 });
    };
    const roofTop = roofY + 0.065;
    spire(0, 0, Math.min(w, d) * 0.33, roofTop, h - roofTop);
    CORNERS.forEach(([sx, sz]) => spire(sx * (w / 2 - 0.07), sz * (d / 2 - 0.07), 0.042, roofTop, (h - roofTop) * 0.46));

    // Altar: cloth, brass Om disc, diyas and bells
    m.box(w * 0.66, 0.05, d * 0.42, palette.finish('fabric', '#B3261E'), [0, baseH + 0.025, -d * 0.14], { r: 0.01 });
    m.box(w * 0.67, 0.01, d * 0.43, brass, [0, baseH + 0.012, -d * 0.14], { r: 0.003 });
    const discR = Math.min(w * 0.2, pillarH * 0.3);
    m.cylinder(discR, discR, 0.012, brass, [0, baseH + 0.06 + discR, -d * 0.2], { rot: [Math.PI / 2, 0, 0], segments: 40 });
    m.torus(discR, 0.008, brass, [0, baseH + 0.06 + discR, -d * 0.2], { segments: 40 });
    const red = palette.finish('gloss', '#8E1B16');
    const om = (points) => m.tube(points.map(([x, y]) => [x * discR, baseH + 0.06 + discR * (1 + y), -d * 0.2 + 0.01]), discR * 0.05, red, { sides: 6 });
    om([[-0.5, 0.3], [-0.3, 0.46], [-0.08, 0.3], [-0.2, 0.06], [-0.02, -0.14], [-0.16, -0.42], [-0.42, -0.42], [-0.56, -0.2]]);
    om([[-0.12, 0.04], [0.1, 0.0], [0.28, 0.16], [0.48, 0.04], [0.46, -0.22], [0.26, -0.26]]);
    om([[0.06, 0.52], [0.24, 0.4], [0.44, 0.52]]);
    m.sphere(discR * 0.07, red, [discR * 0.25, baseH + 0.06 + discR * 1.64, -d * 0.2 + 0.01], { segments: 8 });
    [-1, 1].forEach((s) => {
      const x = s * w * 0.27;
      m.lathe([[0.024, 0], [0.026, 0.006], [0.006, 0.014], [0.006, 0.04], [0.028, 0.054], [0.032, 0.064], [0.02, 0.06], [0, 0.056]], brass, [x, baseH, d * 0.22], { segments: 20 });
      m.leaf(0.035, 0.016, 0.1, palette.glow('#FFB32E', 2.2), [x, baseH + 0.06, d * 0.22], { widest: 0.35 });
      m.cylinder(0.0015, 0.0015, h * 0.09, brass, [x, roofY - h * 0.045, d * 0.18], { segments: 5 });
      m.lathe([[0.024, 0], [0.02, 0.012], [0.015, 0.035], [0, 0.044]], brass, [x, roofY - h * 0.09 - 0.04, d * 0.18], { segments: 16 });
    });
  });

  registry.register('treadmill', (m, { w, h, d, palette }) => {
    // Runner faces -z, where the console stands.
    const frame = palette.primary('plastic');
    const dark = palette.finish('plastic', '#1A1B1E');
    const steel = palette.finish('metal', '#A9AEB3');
    const deckY = 0.13;
    m.box(w * 0.66, 0.05, d * 0.88, dark, [0, deckY - 0.03, d * 0.05], { r: 0.01 });
    m.box(w * 0.6, 0.012, d * 0.86, palette.finish('rubber', '#0E0F10'), [0, deckY, d * 0.05], { r: 0.004 });
    [-1, 1].forEach((s) => {
      const x = s * (w / 2 - 0.07);
      m.box(0.1, 0.065, d * 0.92, frame, [x * 0.96, deckY - 0.02, d * 0.035], { r: 0.02, smooth: 2 });
      m.box(0.055, 0.004, d * 0.7, palette.finish('rubber', '#3A3D41'), [x * 0.96, deckY + 0.014, d * 0.06], { r: 0 });
      m.box(0.09, 0.05, 0.1, dark, [x, 0.025, d * 0.42], { r: 0.012 });
      m.box(0.09, 0.05, 0.1, dark, [x, 0.025, -d * 0.4], { r: 0.012 });
      m.tube([[x, deckY - 0.02, -d * 0.34], [x, h * 0.5, -d * 0.38], [x, h * 0.78, -d * 0.4]], 0.026, steel, { sides: 12 });
      m.tube([[x, h * 0.78, -d * 0.4], [x, h * 0.8, -d * 0.3], [x, h * 0.76, -d * 0.08]], 0.018, dark, { sides: 10 });
    });
    m.cylinder(0.035, 0.035, w * 0.62, steel, [0, deckY - 0.03, d * 0.475], { rot: [0, 0, Math.PI / 2] });
    m.box(w * 0.86, 0.13, d * 0.16, frame, [0, deckY + 0.03, -d * 0.4], { r: 0.045, smooth: 3 });
    m.at([0, h * 0.86, -d * 0.4], [-0.42, 0, 0], () => {
      m.box(w * 0.94, h * 0.2, 0.05, frame, null, { r: 0.022, smooth: 3 });
      m.box(w * 0.52, h * 0.13, 0.006, palette.finish('gloss', '#07090D'), [0, h * 0.018, 0.026], { r: 0.002 });
      m.box(w * 0.46, h * 0.1, 0.002, palette.glow('#2394B8', 0.8), [0, h * 0.018, 0.03], { r: 0 });
      [-1, 1].forEach((s) => range(-1, 1, 2).forEach((t) => m.cylinder(0.012, 0.012, 0.006, t ? steel : palette.glow('#E8453C', 0.8), [s * w * 0.36, h * 0.018 + t * 0.045, 0.027], { rot: [Math.PI / 2, 0, 0], segments: 14 })));
    });
  });
})(FurnitureRegistry, FurnitureModelKit);
