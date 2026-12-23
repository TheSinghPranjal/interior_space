/* global FurnitureRegistry, FurnitureModelKit */
/** Beds. */
(function (registry, kit) {
  'use strict';

  const { range } = kit;

  /** Duvet draped over the mattress: soft folds on top, sides hanging down. */
  function duvet(m, { width, length, topY, drop, z, material, random, overFoot }) {
    const phase = random() * 6;
    const edge = 0.05;
    const section = (u) => {
      // u runs across the bed: hanging side, rounded edge, top, edge, side.
      const side = Math.sign(u);
      const a = Math.abs(u);
      if (a <= 0.8) return [side * (a / 0.8) * (width / 2 - edge), 0];
      const t = (a - 0.8) / 0.2;
      if (t < 0.4) {
        const angle = (t / 0.4) * (Math.PI / 2);
        return [side * (width / 2 - edge + Math.sin(angle) * edge), -edge + Math.cos(angle) * edge];
      }
      return [side * (width / 2 + 0.012 * (t - 0.4)), -edge - ((t - 0.4) / 0.6) * (drop - edge)];
    };
    m.surface(range(1, -1, 40), range(0, 1, 26), (u, v) => {
      const [x, y] = section(u);
      const foot = overFoot ? Math.max(0, (v - 0.9) / 0.1) : 0;
      const fold = 0.006 * Math.sin(u * 9 + v * 5 + phase) * Math.sin(v * 11 - u * 4)
        + 0.004 * Math.sin(u * 21 + phase) * v;
      const lift = Math.abs(u) <= 0.8 ? fold : 0;
      const ripple = Math.abs(u) > 0.88 ? 0.008 * Math.sin(v * 34 + phase) : 0;
      return [
        x + ripple * Math.sign(u),
        topY + y + lift - foot * foot * drop * (Math.abs(u) <= 0.88 ? 1 : 0.15),
        z + v * length + Math.sin(foot * Math.PI / 2) * edge - edge,
      ];
    }, material);
  }

  registry.register('bed', (m, { w, h, d, palette, premium, random }) => {
    const frame = palette.primary(premium ? 'fabric' : 'wood');
    const linen = palette.finish('fabric', '#F4F1EA');
    const white = palette.finish('fabric', '#FBFAF7');
    const legH = 0.09;
    const railH = 0.2;
    const headT = premium ? 0.09 : 0.05;
    const mattressTop = Math.min(0.56, h * 0.72);
    const railTop = legH + railH;

    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => m.leg(
      [sx * (w / 2 - 0.09), legH + 0.01, sz * (d / 2 - 0.09)], [sx * (w / 2 - 0.09), 0, sz * (d / 2 - 0.09)],
      0.026, 0.017, premium ? palette.hardware() : palette.finish('wood', '#3B2417')
    ));
    [-1, 1].forEach((s) => m.box(0.045, railH, d - headT, frame, [s * (w / 2 - 0.0225), legH + railH / 2, headT / 2], { r: 0.015, smooth: 2 }));
    m.box(w, railH, 0.045, frame, [0, legH + railH / 2, d / 2 - 0.0225], { r: 0.015, smooth: 2 });
    m.box(w - 0.08, 0.03, d - 0.1, palette.finish('wood', '#B08A60'), [0, railTop - 0.05, 0]);

    // Headboard
    const headH = Math.max(h, mattressTop + 0.35);
    m.box(w, headH - legH, headT, frame, [0, legH + (headH - legH) / 2, -d / 2 + headT / 2], { r: 0.02, smooth: 2 });
    if (premium) {
      const panelH = headH - mattressTop + 0.1;
      m.tufted(w - 0.08, panelH, 0.05, Math.max(4, Math.round(w / 0.2)), Math.max(2, Math.round(panelH / 0.16)),
        frame, palette.shade('fabric', -0.3), [0, headH - panelH / 2 - 0.04, -d / 2 + headT - 0.004]);
    } else {
      const slats = Math.max(3, Math.round(w / 0.35));
      const slatW = (w - 0.1) / slats;
      for (let i = 0; i < slats; i++) {
        m.box(slatW - 0.014, headH - railTop - 0.06, 0.016, frame,
          [-(w - 0.1) / 2 + slatW * (i + 0.5), (headH + railTop) / 2, -d / 2 + headT + 0.004], { r: 0.005 });
      }
    }

    // Mattress and bedding
    const mattressW = w - 0.11;
    const mattressD = d - headT - 0.06;
    const mattressZ = headT / 2 - 0.02;
    const mattressH = mattressTop - railTop + 0.05;
    m.box(mattressW, mattressH, mattressD, linen, [0, mattressTop - mattressH / 2, mattressZ], { r: 0.06, smooth: 3 });
    const headEnd = mattressZ - mattressD / 2;
    const duvetStart = headEnd + mattressD * 0.32;
    duvet(m, {
      width: mattressW + 0.03, length: mattressD * 0.68 + 0.02, topY: mattressTop + 0.03, drop: mattressH * 0.8,
      z: duvetStart, material: premium ? palette.finish('fabric', '#E9E4DA') : white, random, overFoot: true,
    });
    m.box(mattressW - 0.02, 0.035, mattressD * 0.1, white, [0, mattressTop + 0.028, duvetStart + mattressD * 0.03], { r: 0.017, smooth: 2 });

    const pillows = w > 1.3 ? [-1, 1] : [0];
    const pillowW = w > 1.3 ? mattressW * 0.42 : mattressW * 0.7;
    pillows.forEach((s) => {
      const x = s * mattressW * 0.235;
      if (premium) {
        m.pillow(pillowW, 0.46, 0.17, linen, [x, mattressTop + 0.2, headEnd + 0.13], { rot: [-0.42, 0, 0] });
        m.pillow(pillowW * 0.92, 0.4, 0.17, white, [x, mattressTop + 0.17, headEnd + 0.28], { rot: [-0.62, 0, 0] });
      } else {
        m.pillow(pillowW, 0.4, 0.17, white, [x, mattressTop + 0.09, headEnd + 0.24], { rot: [-1.3, 0, 0] });
      }
    });
    if (!premium) return;
    m.pillow(0.5, 0.28, 0.13, palette.shade('fabric', -0.15), [0, mattressTop + 0.14, headEnd + 0.42], { rot: [-0.7, 0, 0] });
    duvet(m, {
      width: mattressW + 0.05, length: mattressD * 0.24, topY: mattressTop + 0.045, drop: mattressH * 0.62,
      z: headEnd + mattressD * 0.68, material: palette.shade('fabric', 0.18), random, overFoot: false,
    });
  });
})(FurnitureRegistry, FurnitureModelKit);
