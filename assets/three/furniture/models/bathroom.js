/* global FurnitureRegistry, FurnitureModelKit */
/** Sanitary ware. */
(function (registry, kit) {
  'use strict';

  const { range } = kit;

  /** Rounded-rectangle ring: `n` = 2 is an ellipse, larger is squarer. */
  function ringPoint(angle, halfW, halfD, n) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [
      Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * halfW,
      Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * halfD,
    ];
  }

  /**
   * Lofted vessel through `[halfWidth, y, halfDepth, zOffset]` rings. List the
   * rings from the outside bottom, over the rim, to the inside bottom.
   */
  function vessel(m, rings, n, material, segments) {
    const count = segments || 48;
    m.surface(range(0, rings.length - 1, rings.length - 1), range(0, Math.PI * 2, count), (i, a) => {
      const [halfW, y, halfD, offset] = rings[Math.round(i)];
      const [x, z] = ringPoint(a, halfW, halfD, n);
      return [x, y, z + (offset || 0)];
    }, material, { grain: 'x' });
  }

  function gooseneckTap(m, material, position, height, reach) {
    m.at(position, null, () => {
      m.lathe([[0.026, 0], [0.026, 0.008], [0.016, 0.014], [0.013, 0.05]], material, null, { segments: 20 });
      m.tube([[0, 0.03, 0], [0, height * 0.7, 0], [0, height * 0.96, reach * 0.25], [0, height, reach * 0.55], [0, height * 0.9, reach * 0.92], [0, height * 0.74, reach]], 0.011, material, { sides: 12 });
      m.tube([[0.012, 0.045, 0], [0.05, 0.062, 0], [0.075, 0.085, 0]], 0.006, material);
    });
  }

  registry.register('sink', (m, { w, h, d, palette, premium }) => {
    const cabinet = palette.primary('wood');
    const stone = palette.finish('marble', '#F4F2EE');
    const ceramic = palette.finish('ceramic', '#FAFAF8');
    const metal = premium ? palette.hardware() : palette.chrome();
    const counterY = h * 0.84;
    const counterT = 0.035;
    const plinth = 0.08;
    const bodyH = counterY - counterT - plinth;
    m.box(w - 0.02, bodyH, d - 0.04, cabinet, [0, plinth + bodyH / 2, -0.015], { r: 0.004, grain: 'y' });
    m.box(w - 0.06, plinth, d - 0.1, palette.finish('paint', '#2A2A2C'), [0, plinth / 2, -0.03], { r: 0.002 });
    m.box(w, counterT, d, stone, [0, counterY - counterT / 2, 0], { r: 0.006, smooth: 2 });
    m.box(w, 0.08, 0.018, stone, [0, counterY + 0.04, -d / 2 + 0.009], { r: 0.004 });
    [-1, 1].forEach((s) => {
      const doorW = (w - 0.03) / 2;
      const x = s * doorW / 2;
      m.box(doorW - 0.004, bodyH - 0.012, 0.02, cabinet, [x, plinth + bodyH / 2, d / 2 - 0.026], { r: 0.004, grain: 'y' });
      m.tube([[s * 0.03, plinth + bodyH * 0.56, d / 2 - 0.016], [s * 0.03, plinth + bodyH * 0.58, d / 2 + 0.006], [s * 0.03, plinth + bodyH * 0.8, d / 2 + 0.006], [s * 0.03, plinth + bodyH * 0.82, d / 2 - 0.016]], 0.005, metal);
    });
    const rw = Math.min(w * 0.36, 0.27);
    const rd = Math.min(d * 0.33, 0.2);
    m.at([0, counterY, d * 0.06], null, () => {
      vessel(m, [
        [rw * 0.62, 0, rd * 0.62], [rw * 0.82, 0.03, rd * 0.82], [rw * 0.97, 0.08, rd * 0.97], [rw, 0.12, rd],
        [rw * 0.985, 0.126, rd * 0.985], [rw * 0.955, 0.12, rd * 0.955], [rw * 0.9, 0.07, rd * 0.9], [rw * 0.7, 0.03, rd * 0.7], [0.02, 0.02, 0.02],
      ], 2.6, ceramic);
      m.cylinder(0.02, 0.02, 0.006, metal, [0, 0.021, 0]);
    });
    gooseneckTap(m, metal, [0, counterY, -d * 0.36], Math.max(0.22, h - counterY + 0.06), d * 0.34);
    m.lathe([[0.025, 0], [0.028, 0.01], [0.028, 0.09], [0.012, 0.105], [0.008, 0.13], [0, 0.13]], palette.finish('ceramic', '#B9C4B5'), [w * 0.4, counterY, -d * 0.25], { segments: 20 });
  });

  registry.register('toilet', (m, { w, h, d, palette, premium }) => {
    const ceramic = palette.primary('ceramic');
    const seatMaterial = palette.finish('gloss', '#FBFBFB');
    const seatY = Math.min(0.42, h * 0.5);
    const tankD = Math.min(0.19, d * 0.26);
    const bowlHalfD = (d - tankD * 0.85) / 2;
    const bowlZ = d / 2 - bowlHalfD;
    const half = Math.min(w * 0.44, 0.21);
    const pinch = (y, width, depth, shift) => [half * width, y, bowlHalfD * depth, bowlZ + shift];
    vessel(m, [
      pinch(0, 0.62, 0.74, -bowlHalfD * 0.16), pinch(0.015, 0.63, 0.75, -bowlHalfD * 0.16), pinch(seatY * 0.3, 0.55, 0.66, -bowlHalfD * 0.18),
      pinch(seatY * 0.6, 0.7, 0.78, -bowlHalfD * 0.08), pinch(seatY * 0.85, 0.95, 0.96, -bowlHalfD * 0.01), pinch(seatY * 0.96, 1, 1, 0),
      pinch(seatY, 0.98, 0.98, 0), pinch(seatY, 0.74, 0.74, 0), pinch(seatY * 0.8, 0.66, 0.66, 0), pinch(seatY * 0.5, 0.25, 0.25, 0),
    ], 2.25, ceramic);
    m.box(w * 0.62, seatY * 0.96, tankD * 1.3, ceramic, [0, seatY * 0.48, -d / 2 + tankD * 0.66], { r: 0.05, smooth: 3 });

    const lid = (scale, y, thick, material) => vessel(m, [
      [0.001, y, 0.001, bowlZ], [half * scale * 0.97, y, bowlHalfD * scale * 0.97, bowlZ], [half * scale, y + thick * 0.5, bowlHalfD * scale, bowlZ],
      [half * scale * 0.96, y + thick, bowlHalfD * scale * 0.96, bowlZ], [0.001, y + thick * 1.25, 0.001, bowlZ],
    ], 2.25, material);
    lid(1.02, seatY + 0.004, 0.016, seatMaterial);
    lid(1.0, seatY + 0.024, 0.016, seatMaterial);
    [-1, 1].forEach((s) => m.cylinder(0.012, 0.012, 0.05, palette.chrome(), [s * half * 0.45, seatY + 0.022, bowlZ - bowlHalfD * 0.93], { rot: [0, 0, Math.PI / 2] }));

    const tankTop = h - 0.03;
    m.box(Math.min(w * 0.9, 0.42), tankTop - seatY + 0.02, tankD, ceramic, [0, (tankTop + seatY) / 2 - 0.01, -d / 2 + tankD / 2], { r: 0.035, smooth: 3 });
    m.box(Math.min(w * 0.94, 0.44), 0.035, tankD + 0.015, ceramic, [0, h - 0.0175, -d / 2 + tankD / 2 + 0.006], { r: 0.014, smooth: 2 });
    m.cylinder(0.024, 0.024, 0.008, premium ? palette.hardware() : palette.chrome(), [0, h + 0.002, -d / 2 + tankD / 2], { segments: 24 });
  });

  /** Tub interior: water when `filled`, otherwise just the drain. */
  function tubFittings(m, { palette, metal, waterY, halfW, halfD, n, filled, floorY }) {
    if (filled) {
      m.extrude(range(0, Math.PI * 2, 48).slice(0, -1).map((a) => ringPoint(a, halfW, halfD, n)), 0.004,
        palette.glass('#5FB7D4', 0.62), [0, waterY, 0], { rot: [-Math.PI / 2, 0, 0] });
    }
    m.cylinder(0.025, 0.025, 0.006, metal, [0, floorY + 0.004, halfD * 0.4]);
  }

  function builtInTub(m, { w, h, d, palette, premium }, filled) {
    const ceramic = palette.primary('ceramic');
    const metal = premium ? palette.hardware() : palette.chrome();
    const hw = w / 2;
    const hd = d / 2;
    const n = 5;
    vessel(m, [
      [hw * 0.9, 0, hd * 0.95], [hw * 0.92, h * 0.5, hd * 0.96], [hw * 0.96, h * 0.9, hd * 0.98], [hw, h * 0.94, hd], [hw, h * 0.985, hd], [hw * 0.985, h, hd * 0.993],
      [hw * 0.82, h, hd * 0.9], [hw * 0.79, h * 0.97, hd * 0.885], [hw * 0.72, h * 0.55, hd * 0.83], [hw * 0.62, h * 0.25, hd * 0.74], [hw * 0.45, h * 0.19, hd * 0.6], [0.01, h * 0.18, 0.01],
    ], n, ceramic, 64);
    tubFittings(m, { palette, metal, waterY: h * 0.72, halfW: hw * 0.75, halfD: hd * 0.85, n, filled, floorY: h * 0.18 });
    m.at([0, h, -hd * 0.945], null, () => {
      gooseneckTap(m, metal, [0, 0, 0], 0.2, 0.17);
      [-1, 1].forEach((s) => m.lathe([[0.02, 0], [0.02, 0.01], [0.012, 0.016], [0.012, 0.04], [0.02, 0.046], [0.018, 0.056], [0, 0.058]], metal, [s * hw * 0.42, 0, 0], { segments: 20 }));
    });
    if (!filled) return;
    m.box(w * 1.02, 0.018, 0.16, palette.finish('wood', '#A97C50'), [0, h + 0.01, hd * 0.12], { r: 0.005 });
    m.lathe([[0.03, 0], [0.032, 0.05], [0.028, 0.05], [0.026, 0.01]], palette.glass('#E8D9B5', 0.6), [-w * 0.22, h + 0.019, hd * 0.12], { segments: 20 });
    m.cylinder(0.024, 0.024, 0.035, palette.finish('ceramic', '#F4EBD8'), [-w * 0.22, h + 0.038, hd * 0.12]);
    m.box(0.13, 0.03, 0.1, palette.finish('fabric', '#E9E4DA'), [w * 0.2, h + 0.034, hd * 0.12], { r: 0.012, smooth: 2 });
  }

  registry.register('bathtub', (m, ctx) => builtInTub(m, ctx, false));
  registry.register('bathtubWithWater', (m, ctx) => builtInTub(m, ctx, true));

  registry.register('bathtubVintage', (m, { w, h, d, palette }) => {
    const enamel = palette.primary('ceramic');
    const inside = palette.finish('ceramic', '#FCFBF8');
    const brass = palette.hardware();
    const hw = w / 2;
    const hd = d / 2;
    const legH = h * 0.2;
    // Slipper profile: the bather's end (+z) sweeps up higher.
    const rimY = (z) => h * (0.86 + 0.14 * Math.pow(Math.max(0, z / hd), 2));
    const shell = (profile, material) => m.surface(range(0, profile.length - 1, profile.length - 1), range(0, Math.PI * 2, 56), (i, a) => {
      const [scale, level] = profile[Math.round(i)];
      const [x, z] = ringPoint(a, hw * scale, hd * (0.35 + 0.65 * scale), 2.3);
      return [x, legH + (rimY(z) - legH) * level, z];
    }, material);
    shell([[0.02, 0], [0.4, 0.01], [0.62, 0.08], [0.78, 0.28], [0.87, 0.6], [0.92, 0.9], [0.955, 0.97]], enamel);
    shell([[0.9, 0.97], [0.84, 0.62], [0.74, 0.32], [0.58, 0.14], [0.38, 0.07], [0.02, 0.06]], inside);
    m.tube(range(0, Math.PI * 2, 40).slice(0, -1).map((a) => {
      const [x, z] = ringPoint(a, hw * 0.93, hd * 0.955, 2.3);
      return [x, rimY(z) - 0.012, z];
    }), hw * 0.055, inside, { closed: true, segments: 80, sides: 12 });
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => {
      const x = sx * hw * 0.52;
      const z = sz * hd * 0.52;
      m.tube([[x * 0.9, legH + h * 0.09, z], [x * 1.2, legH * 0.9, z * 1.06], [x * 1.14, legH * 0.42, z * 1.08], [x * 1.3, 0.024, z * 1.12]], 0.018, brass, { sides: 10 });
      m.sphere(0.026, brass, [x * 1.3, 0.025, z * 1.12], { segments: 12 });
    });
    m.at([0, 0, -hd * 0.99], null, () => {
      [-1, 1].forEach((s) => {
        m.cylinder(0.011, 0.011, h * 1.02, brass, [s * 0.075, h * 0.51, 0]);
        m.cylinder(0.026, 0.028, 0.008, brass, [s * 0.075, 0.004, 0]);
        m.sphere(0.02, palette.finish('ceramic', '#FCFBF8'), [s * 0.12, h * 1.0, 0], { segments: 12 });
      });
      m.cylinder(0.014, 0.014, 0.23, brass, [0, h * 1.0, 0], { rot: [0, 0, Math.PI / 2] });
      m.tube([[0, h * 1.0, 0], [0, h * 1.05, 0.06], [0, h * 1.03, 0.14], [0, h * 0.97, 0.16]], 0.012, brass);
      m.tube([[0, h * 1.0, 0], [0, h * 1.14, 0], [0, h * 1.18, 0.02]], 0.007, brass);
      m.tube([[-0.09, h * 1.17, 0.02], [0, h * 1.2, 0.02], [0.09, h * 1.17, 0.02]], 0.011, brass);
    });
    m.cylinder(0.024, 0.024, 0.006, brass, [0, legH + (h * 0.86 - legH) * 0.065, 0]);
  });
})(FurnitureRegistry, FurnitureModelKit);
