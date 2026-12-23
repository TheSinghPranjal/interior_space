/* global FurnitureRegistry, FurnitureModelKit */
/** Lamps, mirrors, rugs and other decor. */
(function (registry, kit) {
  'use strict';

  const { range } = kit;

  registry.register('floorLamp', (m, { w, h, d, palette, premium }) => {
    const r = Math.min(w, d) / 2;
    const metal = palette.hardware();
    const shadeH = Math.min(0.34, h * 0.2);
    const shadeY = h - shadeH;
    const shade = palette.glow('#FFE7C2', 0.55);
    m.lathe([[0, 0], [r * 0.62, 0], [r * 0.64, 0.01], [r * 0.6, 0.022], [r * 0.1, 0.032], [0.012, 0.05]], premium ? palette.finish('marble', '#F1EEE8') : metal, null, { segments: 40 });
    if (premium) {
      m.tube([[0, 0.02, 0], [0, h * 0.5, 0], [0, shadeY + 0.06, 0]], 0.011, metal);
      m.lathe([[0.012, 0], [0.026, 0.02], [0.012, 0.04]], metal, [0, h * 0.42, 0], { segments: 20 });
    } else {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        m.leg([Math.cos(a) * 0.02, shadeY + 0.05, Math.sin(a) * 0.02], [Math.cos(a) * r * 0.56, 0.015, Math.sin(a) * r * 0.56], 0.011, 0.008, palette.primary('wood'));
      }
    }
    m.lathe([[r, 0], [r * 0.74, shadeH]], shade, [0, shadeY, 0], { segments: 48 });
    m.lathe([[r * 0.73, shadeH], [r * 0.99, 0]], shade, [0, shadeY, 0], { segments: 48 });
    [[r, 0], [r * 0.74, shadeH]].forEach(([radius, y]) => m.torus(radius, 0.004, metal, [0, shadeY + y, 0], { rot: [Math.PI / 2, 0, 0], segments: 48 }));
    m.sphere(0.035, palette.glow('#FFF3DC', 2.2), [0, shadeY + shadeH * 0.45, 0]);
  });

  registry.register('standingMirror', (m, { w, h, d, palette }) => {
    const frame = palette.primary('wood');
    const lean = Math.atan2(d * 0.7, h);
    const tall = h / Math.cos(lean) - 0.02;
    const arch = (halfW, bottom, top) => {
      const spring = top - halfW;
      return [[-halfW, bottom], [halfW, bottom]].concat(range(0, Math.PI, 24).map((a) => [Math.cos(a) * halfW, spring + Math.sin(a) * halfW]));
    };
    m.at([0, 0.006, d / 2 - 0.02], [-lean, 0, 0], () => {
      m.extrude(arch(w / 2, 0, tall), 0.034, frame, null, { bevel: 0.006, holes: [arch(w / 2 - 0.045, 0.045, tall - 0.045).reverse()] });
      m.extrude(arch(w / 2 - 0.04, 0.04, tall - 0.04), 0.006, palette.mirror(), [0, 0, 0]);
      m.extrude(arch(w / 2 - 0.02, 0.02, tall - 0.02), 0.008, palette.finish('wood', '#5A3B26'), [0, 0, -0.012]);
    });
    [-1, 1].forEach((s) => m.leg([s * w * 0.3, h * 0.66, d / 2 - 0.05 - h * 0.66 * Math.tan(lean)], [s * w * 0.36, 0, -d / 2 + 0.02], 0.011, 0.009, frame));
  });

  registry.register('rug', (m, { w, h, d, palette }) => {
    const thick = Math.max(0.008, Math.min(h, 0.04));
    const main = palette.primary('fabric');
    const border = palette.shade('fabric', 0.6);
    const accent = palette.shade('fabric', -0.35);
    const inset = Math.min(w, d) * 0.07;
    m.box(w - 0.08, thick, d, main, [0, thick / 2, 0], { r: thick * 0.4 });
    const frame = (gap, width, material, lift) => [-1, 1].forEach((s) => {
      m.box(w - 0.08 - gap * 2, 0.003, width, material, [0, thick + lift, s * (d / 2 - gap - width / 2)], { r: 0 });
      m.box(width, 0.003, d - gap * 2 - width * 2, material, [s * (w / 2 - 0.04 - gap - width / 2), thick + lift, 0], { r: 0 });
    });
    frame(inset * 0.5, inset * 0.55, border, 0);
    frame(inset * 1.25, inset * 0.16, accent, 0);
    const diamonds = Math.max(1, Math.round((w - inset * 4) / (d * 0.42)));
    const step = (w - inset * 4) / diamonds;
    for (let i = 0; i < diamonds; i++) {
      const x = (i - (diamonds - 1) / 2) * step;
      [[0.46, border, 0], [0.33, accent, 0.0012], [0.17, border, 0.0024]].forEach(([size, material, lift]) => {
        const rx = step * size;
        const rz = d * size * 0.72;
        m.extrude([[rx, 0], [0, rz], [-rx, 0], [0, -rz]], 0.003, material, [x, thick + lift, 0], { rot: [-Math.PI / 2, 0, 0] });
      });
    }
    const tassels = Math.round(d / 0.045);
    [-1, 1].forEach((s) => range(-1, 1, tassels).forEach((t) => m.leg(
      [s * (w / 2 - 0.045), thick * 0.6, t * (d / 2 - 0.012)], [s * w / 2, 0.003, t * (d / 2 - 0.012)], 0.004, 0.006, border, 5
    )));
  });

  registry.register('piano', (m, { w, h: openHeight, d, palette }) => {
    // The raised lid takes the top third of the item's height.
    const h = openHeight / 1.5;
    const lacquer = palette.primary('gloss');
    const brass = palette.hardware();
    const ivory = palette.finish('gloss', '#FBF8F0');
    const ebony = palette.finish('gloss', '#0D0D0F');
    const bodyY = h * 0.4;
    const bodyH = h * 0.2;
    const top = bodyY + bodyH;
    // Plan outline, bass side at -x, keyboard towards +z.
    const outline = (grow) => {
      const hw = w / 2 + grow;
      const front = d * 0.27;
      const tail = -d / 2 - grow;
      const bend = kit.smoothCurve([[0, front], [0.3, d * 0.02], [0.62, -d * 0.2], [0.85, -d * 0.36], [1, tail + d * 0.03]]);
      const side = kit.smoothCurve([[0, hw], [0.3, hw * 0.92], [0.62, hw * 0.3], [0.85, -hw * 0.02], [1, -hw * 0.3]]);
      return [[-hw, front]].concat([[hw, front]], range(0.05, 1, 22).map((t) => [side(t), bend(t)]),
        range(0, Math.PI / 2, 8).map((a) => [-hw * 0.62 - Math.sin(a) * hw * 0.38, tail + (1 - Math.cos(a)) * hw * 0.3])).map(([x, z]) => [x, -z]);
    };
    const flat = { rot: [-Math.PI / 2, 0, 0], grain: 'x' };
    m.extrude(outline(0), bodyH, lacquer, [0, bodyY + bodyH / 2, 0], Object.assign({ bevel: 0.006 }, flat));
    m.extrude(outline(-0.04), 0.006, palette.finish('metal', '#B8893B'), [0, top + 0.001, 0], flat);
    range(-0.8, 0.5, 26).forEach((t) => {
      const x = (t * w) / 2;
      m.leg([x, top + 0.008, d * 0.2], [x * 0.7 - w * 0.08, top + 0.008, -d * (0.42 - Math.max(0, t + 0.3) * 0.42)], 0.0012, 0.0012, palette.finish('metal', '#D9DDE0'), 4);
    });
    m.at([-w / 2, top + 0.004, 0], [0, 0, 0.62], () => m.extrude(
      outline(0.01).map(([x, y]) => [x + w / 2, y]), 0.018, lacquer, [0, 0.01, 0], Object.assign({ bevel: 0.004 }, flat)
    ));
    m.leg([w * 0.2, top + w * 0.36, -d * 0.02], [w * 0.36, top, 0], 0.007, 0.007, lacquer);

    // Keyboard
    const keyY = bodyY + bodyH * 0.5;
    const bedZ = d * 0.36;
    m.box(w, bodyH * 0.42, d * 0.2, lacquer, [0, bodyY + bodyH * 0.21, bedZ], { r: 0.008 });
    [-1, 1].forEach((s) => m.box(w * 0.05, bodyH * 0.8, d * 0.2, lacquer, [s * w * 0.475, bodyY + bodyH * 0.4, bedZ], { r: 0.012, smooth: 2 }));
    const keys = 52;
    const keyW = (w * 0.89) / keys;
    for (let i = 0; i < keys; i++) {
      const x = (i + 0.5 - keys / 2) * keyW;
      m.box(keyW * 0.93, 0.014, d * 0.1, ivory, [x, keyY, bedZ + d * 0.035], { r: 0 });
      if ([0, 1, 3, 4, 5].indexOf((i + 5) % 7) >= 0) m.box(keyW * 0.52, 0.014, d * 0.062, ebony, [x + keyW / 2, keyY + 0.012, bedZ + d * 0.016], { r: 0.001 });
    }
    m.box(w * 0.89, bodyH * 0.62, 0.014, lacquer, [0, keyY + bodyH * 0.3, bedZ - d * 0.028], { r: 0.004, rot: [-0.12, 0, 0] });
    m.box(w * 0.46, h * 0.14, 0.012, lacquer, [0, top + h * 0.075, d * 0.2], { r: 0.006, rot: [-0.25, 0, 0] });

    // Legs, lyre and pedals
    [[-w * 0.4, d * 0.2], [w * 0.4, d * 0.2], [-w * 0.22, -d * 0.36]].forEach(([x, z]) => {
      m.lathe([[0.03, 0.05], [0.04, 0.09], [0.032, 0.12], [0.05, bodyY * 0.8], [0.062, bodyY * 0.86], [0.062, bodyY + 0.01]], lacquer, [x, 0, z], { segments: 20 });
      m.cylinder(0.026, 0.026, 0.018, brass, [x, 0.026, z], { rot: [0, 0, Math.PI / 2] });
    });
    [-1, 1].forEach((s) => m.tube([[s * 0.09, bodyY, d * 0.14], [s * 0.05, bodyY * 0.55, d * 0.14], [s * 0.08, 0.1, d * 0.14]], 0.012, lacquer));
    m.box(0.26, 0.05, 0.09, lacquer, [0, 0.085, d * 0.14], { r: 0.01 });
    [-1, 0, 1].forEach((s) => m.box(0.02, 0.008, 0.09, brass, [s * 0.065, 0.055, d * 0.14 + 0.07], { r: 0.003 }));

    // Bench, tucked just in front of the keys
    const benchZ = d * 0.42;
    m.cushion(w * 0.5, 0.07, 0.32, palette.finish('leather', '#1B1B1D'), [0, h * 0.33, benchZ], { k: 8 });
    m.box(w * 0.5, 0.045, 0.32, lacquer, [0, h * 0.33 - 0.045, benchZ], { r: 0.006 });
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => m.leg([sx * w * 0.225, h * 0.33 - 0.05, benchZ + sz * 0.13], [sx * w * 0.225, 0, benchZ + sz * 0.13], 0.022, 0.014, lacquer));
  });
})(FurnitureRegistry, FurnitureModelKit);
