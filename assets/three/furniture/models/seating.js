/* global FurnitureRegistry, FurnitureModelKit */
/** Sofas, chairs and stools. */
(function (registry, kit) {
  'use strict';

  const { range } = kit;

  const CORNERS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  /** Four tapered legs, splayed outwards by `splay` metres at the floor. */
  function splayedLegs(m, { x, z, height, splay, top, bottom, material }) {
    CORNERS.forEach(([sx, sz]) => m.leg(
      [sx * x, height, sz * z],
      [sx * (x + splay), 0, sz * (z + splay)],
      top, bottom, material
    ));
  }

  /** Upholstered seat run shared by the sofa, armchair and sectional. */
  function upholsteredRun(m, { w, h, d, seats, fabric, legs, arms }) {
    const legH = Math.min(0.1, h * 0.13);
    const baseH = h * 0.2;
    const armW = arms ? Math.min(0.2, w * 0.17) : 0;
    const backT = Math.min(0.2, d * 0.22);
    const innerW = w - armW * 2;
    const seatW = innerW / seats;
    const seatH = h * 0.2;
    const seatTop = legH + baseH + seatH;
    const seatD = d - backT;

    CORNERS.forEach(([sx, sz]) => m.leg(
      [sx * (w / 2 - 0.09), legH + 0.01, sz * (d / 2 - 0.09)],
      [sx * (w / 2 - 0.07), 0, sz * (d / 2 - 0.07)],
      0.022, 0.013, legs
    ));
    m.box(w - 0.02, baseH, d - 0.02, fabric, [0, legH + baseH / 2, 0], { r: 0.03, smooth: 2 });
    m.box(w - armW * 0.6, h * 0.86 - legH, backT, fabric,
      [0, legH + (h * 0.86 - legH) / 2, -d / 2 + backT / 2], { r: 0.05, smooth: 3 });
    if (arms) {
      const armH = h * 0.66 - legH;
      [-1, 1].forEach((side) => m.box(armW, armH, d, fabric,
        [side * (w / 2 - armW / 2), legH + armH / 2, 0], { r: armW * 0.38, smooth: 3 }));
    }
    for (let i = 0; i < seats; i++) {
      const x = -innerW / 2 + seatW * (i + 0.5);
      m.cushion(seatW - 0.006, seatH * 1.12, seatD, fabric,
        [x, legH + baseH + seatH / 2, backT / 2 + 0.012], { k: 7, segments: 10 });
      m.cushion(seatW * 0.97, h - seatTop + 0.03, backT * 1.05, fabric,
        [x, (h + seatTop) / 2 - 0.015, -d / 2 + backT * 1.35], { k: 4.5, segments: 10, rot: [-0.13, 0, 0] });
    }
    return { armW, backT, innerW, seatTop, seatD, legH, baseH, seatH };
  }

  function throwPillows(m, { innerW, backT, seatTop, d, h, palette }) {
    const size = Math.min(0.42, (h - seatTop) * 1.05);
    const z = -d / 2 + backT * 2.3;
    const y = seatTop + size * 0.46;
    m.pillow(size, size, 0.15, palette.shade('fabric', 0.62), [-innerW / 2 + size * 0.5, y, z], { rot: [-0.32, 0.3, 0.06] });
    m.pillow(size, size, 0.15, palette.finish('fabric', '#C98B4B'), [innerW / 2 - size * 0.5, y, z], { rot: [-0.32, -0.3, -0.06] });
    m.pillow(size * 0.86, size * 0.62, 0.12, palette.shade('fabric', -0.4), [innerW / 2 - size * 1.02, y - size * 0.13, z + 0.09], { rot: [-0.38, -0.2, 0.08] });
  }

  registry.register('sofa', (m, { w, h, d, palette, premium }) => {
    const run = upholsteredRun(m, {
      w, h, d,
      seats: Math.max(1, Math.min(5, Math.round(w / 0.8))),
      fabric: palette.primary('fabric'),
      legs: premium ? palette.hardware() : palette.finish('wood', '#5A3B26'),
      arms: true,
    });
    if (premium) throwPillows(m, Object.assign({ d, h, palette }, run));
  });

  registry.register('armchair', (m, { w, h, d, palette, premium }) => {
    const run = upholsteredRun(m, {
      w, h, d, seats: 1,
      fabric: palette.primary('fabric'),
      legs: premium ? palette.hardware() : palette.finish('wood', '#5A3B26'),
      arms: true,
    });
    m.pillow(run.innerW * 0.72, run.innerW * 0.46, 0.13, palette.shade('fabric', 0.55),
      [0, run.seatTop + run.innerW * 0.21, -d / 2 + run.backT * 2.25], { rot: [-0.3, 0, 0.04] });
  });

  registry.register('sectionalSofa', (m, { w, h, d, palette, premium }) => {
    const fabric = palette.primary('fabric');
    const legs = premium ? palette.hardware() : palette.finish('wood', '#5A3B26');
    const runD = Math.min(d * 0.55, 1.05);
    const chaiseW = Math.min(w * 0.36, 1.05);
    const seats = Math.max(2, Math.round(w / 0.85));
    let run;
    m.at([0, 0, -d / 2 + runD / 2], null, () => {
      run = upholsteredRun(m, { w, h, d: runD, seats, fabric, legs, arms: true });
      throwPillows(m, Object.assign({ d: runD, h, palette }, run));
    });
    const chaiseD = d - runD + 0.05;
    const x = w / 2 - chaiseW / 2;
    const z = d / 2 - chaiseD / 2;
    m.box(chaiseW, run.baseH, chaiseD, fabric, [x, run.legH + run.baseH / 2, z], { r: 0.03, smooth: 2 });
    m.cushion(chaiseW - 0.01, run.seatH * 1.12, chaiseD, fabric,
      [x, run.legH + run.baseH + run.seatH / 2, z], { k: 8, segments: 12 });
    [-1, 1].forEach((side) => m.leg(
      [x + side * (chaiseW / 2 - 0.09), run.legH + 0.01, d / 2 - 0.09],
      [x + side * (chaiseW / 2 - 0.07), 0, d / 2 - 0.07], 0.022, 0.013, legs
    ));
  });

  registry.register('chesterfieldSofa', (m, { w, h, d, palette }) => {
    const leather = palette.primary('leather');
    const button = palette.shade('leather', -0.35);
    const brass = palette.hardware();
    const legH = 0.09;
    const roll = Math.min(0.11, h * 0.13);
    const topY = h - roll;
    const baseH = h * 0.24;
    const innerW = w - roll * 4;
    const seats = Math.max(2, Math.round(innerW / 0.68));

    CORNERS.forEach(([sx, sz]) => m.lathe(
      [[0.012, 0], [0.02, 0.01], [0.034, 0.05], [0.026, 0.08], [0.036, legH]],
      palette.finish('wood', '#3B2417'),
      [sx * (w / 2 - roll * 1.4), 0, sz * (d / 2 - roll)], { segments: 16 }
    ));
    m.box(w - roll * 1.2, baseH, d - 0.03, leather, [0, legH + baseH / 2, 0], { r: 0.025, smooth: 2 });

    // Back and arms share one height and finish in a rolled edge.
    const wallH = topY - legH - baseH + 0.03;
    const wallY = legH + baseH + wallH / 2 - 0.02;
    m.box(w - roll * 1.6, wallH, roll * 1.3, leather, [0, wallY, -d / 2 + roll * 1.1], { r: 0.02 });
    m.cylinder(roll, roll, w - roll * 0.4, leather, [0, topY, -d / 2 + roll], { rot: [0, 0, Math.PI / 2], segments: 24 });
    [-1, 1].forEach((side) => {
      const x = side * (w / 2 - roll);
      m.box(roll * 1.3, wallH, d - roll, leather, [x - side * roll * 0.15, wallY, roll / 2 - 0.01], { r: 0.02 });
      m.cylinder(roll, roll, d - roll * 0.4, leather, [x, topY, roll * 0.2], { rot: [Math.PI / 2, 0, 0], segments: 24 });
      m.torus(roll * 0.8, 0.006, brass, [x, topY, d / 2 - 0.0005], { segments: 24 });
      m.sphere(0.014, brass, [x, topY, d / 2], { segments: 10 });
      range(0, 1, 8).forEach((t) => m.sphere(0.006, brass,
        [x - side * roll * 0.15, legH + baseH + t * (wallH - roll), d / 2 - 0.01], { segments: 6 }));
      m.tufted(d - roll * 3, wallH - 0.02, 0.05, 4, 2, leather, button,
        [x - side * roll * 0.85, wallY + 0.02, roll * 0.6], { rot: [0, -side * Math.PI / 2, 0] });
    });
    m.tufted(innerW + 0.04, wallH - 0.02, 0.06, seats * 3, 2, leather, button, [0, wallY + 0.02, -d / 2 + roll * 1.75]);

    const seatD = d - roll * 2.6;
    for (let i = 0; i < seats; i++) {
      m.cushion(innerW / seats - 0.004, 0.15, seatD, leather,
        [-innerW / 2 + (innerW / seats) * (i + 0.5), legH + baseH + 0.065, d / 2 - seatD / 2 - 0.005], { k: 8, segments: 10 });
    }
  });

  registry.register('loungeChair', (m, { w, h, d, palette }) => {
    const leather = palette.primary('leather');
    const shell = palette.finish('wood', '#6B3E22');
    const metal = palette.finish('metal', '#2B2D30');
    const pad = w * 0.78;
    const seatY = h * 0.4;
    const shellPanel = (width, length, position, tilt) => m.at(position, [tilt, 0, 0], () => {
      m.surface(range(-1, 1, 10), range(-1, 1, 6),
        (u, v) => [u * (1 - 0.1 * v ** 8) * width / 2, v * (1 - 0.1 * u ** 8) * length / 2, -0.05 + 0.07 * u * u - 0.004], shell);
      m.surface(range(1, -1, 10), range(-1, 1, 6),
        (u, v) => [u * (1 - 0.1 * v ** 8) * width / 2, v * (1 - 0.1 * u ** 8) * length / 2, -0.062 + 0.07 * u * u - 0.004], shell);
      m.cushion(width * 0.94, length * 0.95, 0.12, leather, [0, 0, 0.025], { k: 4.5, segments: 10 });
    });

    shellPanel(pad, d * 0.62, [0, seatY, d * 0.12], -Math.PI / 2 + 0.2);
    shellPanel(pad, h * 0.33, [0, h * 0.56, -d * 0.25], -0.38);
    shellPanel(pad * 0.94, h * 0.26, [0, h * 0.855, -d * 0.385], -0.3);
    [-1, 1].forEach((side) => {
      m.tube([[side * pad * 0.3, h * 0.44, -d * 0.26], [side * pad * 0.3, h * 0.66, -d * 0.37], [side * pad * 0.3, h * 0.88, -d * 0.45]], 0.011, metal);
      m.cushion(0.085, 0.055, d * 0.4, leather, [side * (w / 2 - 0.045), h * 0.56, 0], { k: 5 });
      m.tube([[side * (w / 2 - 0.05), h * 0.54, 0], [side * pad * 0.46, h * 0.44, 0], [side * pad * 0.3, seatY - 0.06, 0]], 0.011, metal);
    });
    m.cylinder(0.022, 0.03, seatY - 0.09, metal, [0, (seatY - 0.09) / 2 + 0.05, 0]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
      const reach = Math.min(w, d) * 0.42;
      m.leg([0, 0.075, 0], [Math.cos(a) * reach, 0.02, Math.sin(a) * reach], 0.02, 0.012, metal);
      m.sphere(0.014, metal, [Math.cos(a) * reach, 0.014, Math.sin(a) * reach], { segments: 10 });
    }
  });

  registry.register('chair', (m, { w, h, d, palette, premium: arms }) => {
    const fabric = palette.primary('fabric');
    const frame = palette.finish('wood', arms ? '#4A2D1B' : '#9A6B43');
    const seatY = Math.min(0.47, h * 0.5);
    const legR = Math.min(0.02, w * 0.035);
    splayedLegs(m, {
      x: w * 0.36, z: d * 0.34, height: seatY - 0.05, splay: w * 0.05,
      top: legR, bottom: legR * 0.6, material: frame,
    });
    m.box(w * 0.82, 0.035, d * 0.78, frame, [0, seatY - 0.06, 0], { r: 0.015, smooth: 2 });
    m.cushion(w * 0.9, 0.085, d * 0.86, fabric, [0, seatY - 0.01, 0.01], { k: 6, segments: 10 });

    const backH = h - seatY - 0.06;
    const curve = d * 0.1;
    const face = (depth, order) => m.surface(
      range(-order, order, 12), range(0, 1, 8),
      (u, v) => {
        const round = Math.sqrt(1 - Math.pow(Math.abs(v * 2 - 1), 5) * 0.12);
        return [
          u * w * 0.44 * round,
          seatY + 0.07 + v * backH - 0.03 * u * u * (v > 0.5 ? 1 : 0) * (v - 0.5) * 2,
          -d * 0.37 - v * d * 0.09 + curve * u * u + depth * Math.pow(1 - Math.pow(Math.abs(u), 6), 0.5) * Math.pow(1 - Math.pow(Math.abs(v * 2 - 1), 6), 0.5),
        ];
      }, fabric
    );
    face(0.032, 1);
    face(-0.022, -1);
    [-1, 1].forEach((side) => m.leg(
      [side * w * 0.3, seatY + backH * 0.4, -d * 0.41], [side * w * 0.33, seatY - 0.06, -d * 0.33], legR * 0.7, legR * 0.8, frame
    ));
    if (!arms) return;
    [-1, 1].forEach((side) => m.tube([
      [side * w * 0.4, seatY - 0.05, d * 0.26],
      [side * w * 0.455, seatY + 0.14, d * 0.24],
      [side * w * 0.455, seatY + 0.2, d * 0.1],
      [side * w * 0.44, seatY + 0.22, -d * 0.32],
    ], legR * 0.85, frame));
  });

  registry.register('officeChair', (m, { w, h, d, palette, premium }) => {
    const fabric = palette.primary(premium ? 'leather' : 'fabric');
    const plastic = palette.finish('plastic', '#1E1F22');
    const metal = premium ? palette.chrome() : plastic;
    const seatY = h * 0.42;
    const reach = Math.min(w, d) * 0.44;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(a) * reach;
      const z = Math.sin(a) * reach;
      m.leg([0, 0.11, 0], [x, 0.07, z], 0.026, 0.016, metal);
      [-1, 1].forEach((side) => m.cylinder(0.028, 0.028, 0.016, plastic,
        [x - Math.sin(a) * side * 0.014, 0.028, z + Math.cos(a) * side * 0.014], { rot: [Math.PI / 2, 0, -a], segments: 16 }));
    }
    m.cylinder(0.03, 0.03, 0.12, plastic, [0, 0.16, 0]);
    m.cylinder(0.018, 0.018, seatY - 0.2, palette.chrome(), [0, seatY / 2 + 0.05, 0]);
    m.box(w * 0.34, 0.04, d * 0.4, plastic, [0, seatY - 0.055, 0], { r: 0.015 });
    m.cushion(w * 0.78, 0.1, d * 0.74, fabric, [0, seatY, 0.02], { k: 5, segments: 12 });

    const backH = h - seatY - 0.12;
    m.at([0, seatY + 0.1, -d * 0.34], [-0.12, 0, 0], () => {
      [[0.035, 1, fabric], [-0.02, -1, plastic]].forEach(([depth, order, material]) => m.surface(
        range(-order, order, 14), range(0, 1, 16),
        (u, v) => {
          const lumbar = 0.045 * Math.exp(-Math.pow((v - 0.25) / 0.18, 2));
          const taper = 0.36 + 0.07 * Math.sin(v * Math.PI * 0.9);
          const rim = Math.sqrt((1 - Math.pow(Math.abs(u), 8)) * (1 - Math.pow(Math.abs(v * 2 - 1), 10)));
          return [u * w * taper * Math.sqrt(1 - 0.35 * Math.pow(Math.abs(v * 2 - 1), 8)), v * backH, lumbar + 0.07 * u * u + depth * rim];
        }, material
      ));
    });
    m.tube([[0, seatY - 0.05, -d * 0.18], [0, seatY - 0.04, -d * 0.4], [0, seatY + backH * 0.45, -d * 0.43]], 0.02, plastic);
    [-1, 1].forEach((side) => {
      const x = side * (w / 2 - 0.035);
      m.tube([[side * w * 0.17, seatY - 0.05, 0], [x, seatY - 0.04, 0], [x, seatY + 0.19, 0]], 0.014, metal);
      m.cushion(0.07, 0.035, d * 0.4, plastic, [x, seatY + 0.2, 0.02], { k: 5 });
    });
  });

  registry.register('barStool', (m, { w, h, d, palette, premium }) => {
    const metal = palette.hardware();
    const size = Math.min(w, d);
    const seatY = h * 0.76;
    m.lathe([[0, 0], [size * 0.46, 0], [size * 0.47, 0.008], [size * 0.44, 0.018], [size * 0.12, 0.034], [0.03, 0.06], [0.024, 0.12]], metal, [0, 0, 0]);
    m.cylinder(0.022, 0.022, seatY - 0.08, metal, [0, seatY / 2, 0]);
    m.torus(size * 0.3, 0.01, metal, [0, h * 0.3, 0], { rot: [Math.PI / 2, 0, 0] });
    m.cylinder(0.008, 0.008, size * 0.6, metal, [0, h * 0.3, 0], { rot: [0, 0, Math.PI / 2] });
    const seat = palette.primary(premium ? 'leather' : 'fabric');
    m.lathe([[0, -0.05], [size * 0.34, -0.05], [size * 0.46, -0.03], [size * 0.48, 0.005], [size * 0.44, 0.035], [size * 0.3, 0.045], [0, 0.04]], seat, [0, seatY, 0]);
    // Low wrap-around backrest: outer face then inner face.
    const backHeight = (a) => Math.pow(Math.max(0, Math.cos(a * 1.25)), 0.45);
    [[0.485, 1], [0.44, -1]].forEach(([radius, order]) => m.surface(
      range(-order * 1.25, order * 1.25, 18), range(0, 1, 5),
      (a, v) => [Math.sin(a + Math.PI) * size * radius, seatY + 0.01 + v * (h - seatY - 0.01) * backHeight(a), Math.cos(a + Math.PI) * size * radius],
      seat
    ));
    m.tube(range(-1.25, 1.25, 14).map((a) => [
      Math.sin(a + Math.PI) * size * 0.463,
      seatY + 0.01 + (h - seatY - 0.02) * backHeight(a),
      Math.cos(a + Math.PI) * size * 0.463,
    ]), size * 0.024, seat, { segments: 28 });
  });

  registry.register('ottoman', (m, { w, h, d, palette }) => {
    const fabric = palette.primary('fabric');
    const legH = 0.06;
    splayedLegs(m, { x: w / 2 - 0.08, z: d / 2 - 0.08, height: legH + 0.01, splay: 0.01, top: 0.02, bottom: 0.014, material: palette.hardware() });
    m.box(w * 0.97, h - legH - 0.09, d * 0.97, fabric, [0, legH + (h - legH - 0.09) / 2, 0], { r: 0.03, smooth: 2 });
    m.cushion(w, 0.13, d, fabric, [0, h - 0.065, 0], { k: 9, segments: 12 });
    m.tufted(w * 0.86, d * 0.86, 0.02, Math.max(2, Math.round(w / 0.2)), Math.max(2, Math.round(d / 0.2)),
      fabric, palette.shade('fabric', -0.3), [0, h - 0.014, 0], { rot: [-Math.PI / 2, 0, 0] });
  });
})(FurnitureRegistry, FurnitureModelKit);
