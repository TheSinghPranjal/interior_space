/* global FurnitureRegistry, FurnitureModelKit */
/** Kitchen and laundry appliances. */
(function (registry, kit) {
  'use strict';

  const { range } = kit;

  const FACING_FRONT = [Math.PI / 2, 0, 0];

  function pull(m, length, material, position, vertical) {
    m.at(position, [0, 0, vertical ? 0 : Math.PI / 2], () => {
      m.tube([[0, -length / 2, 0], [0, -length / 2 + 0.012, 0.035], [0, 0, 0.04], [0, length / 2 - 0.012, 0.035], [0, length / 2, 0]],
        0.008, material, { segments: 24, sides: 10 });
    });
  }

  registry.register('fridge', (m, { w, h, d, palette, premium }) => {
    const shell = palette.primary(premium ? 'metal' : 'gloss');
    const seal = palette.finish('rubber', '#3A3D40');
    const bar = premium ? palette.finish('metal', '#8D9296') : palette.chrome();
    const doorT = 0.06;
    const bodyD = d - doorT - 0.045;
    const foot = 0.05;
    m.box(w, h - foot, bodyD, shell, [0, foot + (h - foot) / 2, -d / 2 + bodyD / 2], { r: 0.012, smooth: 2 });
    m.box(w - 0.04, foot, bodyD - 0.05, seal, [0, foot / 2, -d / 2 + bodyD / 2], { r: 0.004 });
    m.box(w - 0.016, h - foot - 0.016, 0.012, seal, [0, foot + (h - foot) / 2, -d / 2 + bodyD + 0.005], { r: 0 });
    const front = -d / 2 + bodyD + 0.01 + doorT / 2;
    const door = (width, bottom, top, x) => m.box(width - 0.006, top - bottom - 0.006, doorT, shell,
      [x, (top + bottom) / 2, front], { r: 0.016, smooth: 3 });
    const face = front + doorT / 2;

    if (premium) {
      const split = foot + (h - foot) * 0.4;
      const middle = foot + (h - foot) * 0.2;
      [-1, 1].forEach((s) => {
        door(w / 2, split, h, s * w / 4);
        pull(m, (h - split) * 0.62, bar, [s * 0.04, split + (h - split) * 0.42, face], true);
      });
      [[foot, middle], [middle, split]].forEach(([low, high]) => {
        door(w, low, high, 0);
        pull(m, w * 0.66, bar, [0, high - 0.055, face], false);
      });
      const px = -w * 0.27;
      const py = split + (h - split) * 0.55;
      m.box(w * 0.2, h * 0.17, 0.006, palette.finish('gloss', '#101215'), [px, py, face + 0.001], { r: 0.003 });
      m.box(w * 0.15, h * 0.085, 0.004, palette.finish('paint', '#2A2E33'), [px, py - h * 0.03, face + 0.005], { r: 0.002 });
      m.box(w * 0.12, h * 0.02, 0.002, palette.glow('#7FD4F5', 0.9), [px, py + h * 0.055, face + 0.005], { r: 0 });
    } else {
      const split = foot + (h - foot) * 0.68;
      door(w, foot, split, 0);
      door(w, split, h, 0);
      pull(m, (split - foot) * 0.4, bar, [-w / 2 + 0.06, split - (split - foot) * 0.27, face], true);
      pull(m, (h - split) * 0.5, bar, [-w / 2 + 0.06, split + (h - split) * 0.38, face], true);
    }
    m.box(w * 0.12, 0.012, 0.002, palette.chrome(), [w * 0.3, h - 0.09, face + 0.001], { r: 0 });
  });

  registry.register('washingMachine', (m, { w, h, d, palette, premium }) => {
    const shell = palette.primary('gloss');
    const dark = palette.finish('gloss', '#15171A');
    const chrome = premium ? palette.finish('metal', '#5E6368') : palette.chrome();
    const front = d / 2 - 0.05;
    m.box(w, h - 0.02, d - 0.05, shell, [0, h / 2 + 0.01, -0.025], { r: 0.014, smooth: 2 });
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => m.cylinder(0.022, 0.026, 0.03, palette.finish('rubber', '#222222'), [sx * (w / 2 - 0.06), 0.015, sz * (d / 2 - 0.1)]));

    const panelY = h * 0.89;
    m.box(w - 0.02, h * 0.14, 0.012, premium ? dark : palette.shade('gloss', -0.12), [0, panelY, front + 0.003], { r: 0.005 });
    m.box(w * 0.26, h * 0.095, 0.014, shell, [-w * 0.32, panelY, front + 0.007], { r: 0.004 });
    m.box(w * 0.12, 0.01, 0.006, dark, [-w * 0.32, panelY + h * 0.025, front + 0.015], { r: 0.002 });
    m.cylinder(h * 0.04, h * 0.045, 0.03, chrome, [0, panelY, front + 0.02], { rot: FACING_FRONT, segments: 28 });
    m.box(0.004, h * 0.03, 0.004, dark, [0, panelY + h * 0.02, front + 0.036], { r: 0 });
    m.box(w * 0.2, h * 0.055, 0.004, palette.glow('#1E6A85', 0.7), [w * 0.24, panelY + h * 0.012, front + 0.01], { r: 0.002 });
    range(-1, 1, 3).forEach((t) => m.cylinder(0.006, 0.006, 0.006, chrome, [w * 0.24 + t * w * 0.08, panelY - h * 0.04, front + 0.011], { rot: FACING_FRONT, segments: 10 }));

    // Porthole: gasket, drum seen through bulged glass, chrome bezel.
    const r = Math.min(w * 0.36, h * 0.3);
    m.at([0, h * 0.45, front], FACING_FRONT, () => {
      m.lathe([[r * 0.5, 0.001], [r * 0.7, 0.004], [r * 0.74, 0.012]], palette.finish('metal', '#8F969B'), null, { segments: 40 });
      m.cylinder(r * 0.52, r * 0.52, 0.004, palette.finish('metal', '#4A5055'), null, { segments: 32 });
      m.lathe([[r * 0.98, 0], [r, 0.02], [r * 0.95, 0.036], [r * 0.86, 0.04], [r * 0.78, 0.03], [r * 0.74, 0.008]], chrome, null, { segments: 48 });
      m.lathe([[r * 0.8, 0.028], [r * 0.6, 0.043], [r * 0.3, 0.05], [0, 0.052]], palette.glass('#2C3E4A', 0.45), null, { segments: 40 });
    });
    m.box(0.022, r * 0.42, 0.018, chrome, [r * 0.9, h * 0.45, front + 0.042], { r: 0.007, smooth: 2 });
    m.box(w * 0.18, h * 0.05, 0.004, palette.shade('gloss', -0.08), [w * 0.34, h * 0.07, front + 0.001], { r: 0.002 });
  });

  registry.register('kitchenChimney', (m, { item, w, h, d, palette }) => {
    const shell = palette.preset();
    const style = item.variant || 'wallMounted';
    const dark = palette.finish('gloss', '#141518');
    const baseH = Math.min(0.09, h * 0.14);
    const ductW = Math.min(0.3, w * 0.36);
    const ductD = Math.min(0.27, d * 0.72);
    const ductZ = -d / 2 + ductD / 2;
    const glassHood = style === 'glass';
    const canopyTop = glassHood ? h * 0.26 : h * 0.44;

    m.box(ductW, h - canopyTop + 0.02, ductD, shell, [0, canopyTop + (h - canopyTop) / 2, ductZ], { r: 0.004 });
    m.box(ductW + 0.006, 0.006, ductD + 0.006, dark, [0, canopyTop + (h - canopyTop) * 0.55, ductZ], { r: 0 });
    const bodyW = glassHood ? w * 0.62 : w;
    const bodyD = glassHood ? d * 0.86 : d;
    m.box(bodyW, baseH, bodyD, shell, [0, baseH / 2, -d / 2 + bodyD / 2], { r: 0.006 });

    // Concave canopy from the base rectangle up to the duct.
    const rect = (halfW, back, front) => [[-halfW, back], [-halfW, front], [halfW, front], [halfW, back]];
    const low = rect(bodyW / 2 - 0.004, -d / 2, -d / 2 + bodyD - 0.004);
    const high = rect(ductW / 2, -d / 2, -d / 2 + ductD);
    for (let side = 0; side < 3; side++) {
      m.surface(range(0, 1, 6), range(0, 1, 12), (u, v) => {
        const blend = 1 - Math.pow(1 - v, style === 'stainlessSteel' ? 1 : 2.2);
        const corner = (k, axis) => low[k][axis] + (high[k][axis] - low[k][axis]) * blend;
        const mix = (axis) => corner(side, axis) + (corner(side + 1, axis) - corner(side, axis)) * u;
        return [mix(0), baseH + v * (canopyTop - baseH), mix(1)];
      }, shell);
    }
    if (glassHood) {
      const arc = range(-1, 1, 20).map((t) => [t * w / 2, -0.05 * t * t]);
      const outline = arc.concat(arc.slice().reverse().map(([x, y]) => [x, y - 0.008]));
      m.extrude(outline.reverse(), d, palette.glass('#9FB8BF', 0.4), [0, baseH + 0.055, 0]);
      m.tube(arc.map(([x, y]) => [x, baseH + 0.051 + y, d / 2]), 0.005, palette.chrome());
    }

    const front = -d / 2 + bodyD;
    m.box(bodyW * 0.32, baseH * 0.5, 0.006, dark, [0, baseH / 2, front], { r: 0.002 });
    range(-1, 1, 4).forEach((t) => m.sphere(0.0045, palette.glow('#8FE0FF', 1.2), [t * bodyW * 0.12, baseH / 2, front + 0.003], { segments: 8 }));
    const filters = Math.max(2, Math.round(bodyW / 0.4));
    for (let i = 0; i < filters; i++) {
      const fw = (bodyW - 0.08) / filters;
      const x = -(bodyW - 0.08) / 2 + fw * (i + 0.5);
      m.box(fw - 0.012, 0.008, bodyD * 0.72, palette.finish('metal', '#7C8286'), [x, -0.001, -d / 2 + bodyD / 2 - 0.01], { r: 0.002 });
    }
    [-1, 1].forEach((s) => m.cylinder(0.028, 0.028, 0.006, palette.glow('#FFE9C4', 1.6), [s * bodyW * 0.32, 0.0005, front - 0.055]));
  });

  registry.register('stove', (m, { w, h, d, palette }) => {
    const shell = palette.primary('metal');
    const dark = palette.finish('gloss', '#111215');
    const iron = palette.finish('rubber', '#1D1E20');
    const steel = palette.finish('metal', '#B9BEC2');
    const topY = h - 0.045;
    const front = d / 2 - 0.045;
    m.box(w, topY - 0.06, d - 0.05, shell, [0, 0.06 + (topY - 0.06) / 2, -0.025], { r: 0.008 });
    m.box(w - 0.05, 0.06, d - 0.12, iron, [0, 0.03, -0.04], { r: 0.003 });
    m.box(w, 0.014, d - 0.04, dark, [0, topY, -0.02], { r: 0.005 });

    const burners = [[-1, -1, 0.045], [1, -1, 0.036], [-1, 1, 0.036], [1, 1, 0.05]];
    burners.forEach(([sx, sz, r]) => {
      const x = sx * w * 0.24;
      const z = sz * d * 0.2 - 0.025;
      m.lathe([[r * 1.5, 0], [r * 1.45, 0.005], [r, 0.008], [r, 0.018], [r * 0.9, 0.022], [0, 0.023]], iron, [x, topY + 0.006, z], { segments: 24 });
      m.torus(r * 1.02, 0.003, steel, [x, topY + 0.016, z], { rot: FACING_FRONT, segments: 24 });
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        m.box(0.075, 0.009, 0.01, iron, [x + Math.cos(a) * 0.072, topY + 0.038, z + Math.sin(a) * 0.072], { r: 0.002, rot: [0, -a, 0] });
      }
    });
    [-1, 1].forEach((s) => {
      const x = s * w * 0.24;
      [-1, 1].forEach((t) => {
        m.box(0.01, 0.01, d * 0.84, iron, [x + t * w * 0.21, topY + 0.036, -0.025], { r: 0.002 });
        m.box(w * 0.42, 0.01, 0.01, iron, [x, topY + 0.036, -0.025 + t * d * 0.415], { r: 0.002 });
        [-1, 1].forEach((k) => m.box(0.012, 0.03, 0.012, iron, [x + t * w * 0.21, topY + 0.02, -0.025 + k * d * 0.41], { r: 0.002 }));
      });
      m.box(w * 0.42, 0.01, 0.01, iron, [x, topY + 0.036, -0.025], { r: 0.002 });
    });

    const panelY = topY - 0.055;
    m.box(w, 0.09, 0.02, shell, [0, panelY, front + 0.006], { r: 0.005 });
    range(-1, 1, 4).forEach((t) => m.lathe([[0.022, 0], [0.021, 0.006], [0.017, 0.009], [0.016, 0.028], [0, 0.03]], steel,
      [t * w * 0.4, panelY, front + 0.016], { rot: FACING_FRONT, segments: 20 }));
    const ovenTop = panelY - 0.055;
    const drawerTop = 0.06 + (ovenTop - 0.06) * 0.24;
    const ovenH = ovenTop - drawerTop - 0.008;
    m.box(w - 0.008, ovenH, 0.034, shell, [0, drawerTop + ovenH / 2 + 0.004, front + 0.01], { r: 0.006 });
    m.box(w * 0.74, ovenH * 0.56, 0.006, dark, [0, drawerTop + ovenH * 0.44, front + 0.026], { r: 0.003 });
    pull(m, w * 0.82, steel, [0, ovenTop - 0.045, front + 0.027], false);
    m.box(w - 0.008, drawerTop - 0.066, 0.034, shell, [0, 0.06 + (drawerTop - 0.06) / 2, front + 0.01], { r: 0.006 });
  });
})(FurnitureRegistry, FurnitureModelKit);
