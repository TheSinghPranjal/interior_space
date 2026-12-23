/* global FurnitureRegistry, FurnitureModelKit, FurnitureMaterials */
/** Desks, dining tables and coffee tables. */
(function (registry, kit) {
  'use strict';

  const { range } = kit;

  const CORNERS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  function woodenTable(m, { w, h, d, wood }) {
    const top = 0.035;
    const legR = 0.03;
    m.box(w, top, d, wood, [0, h - top / 2, 0], { r: 0.01, smooth: 2 });
    const apron = Math.min(0.08, h * 0.12);
    const y = h - top - apron / 2;
    [-1, 1].forEach((s) => {
      m.box(w - 0.16, apron, 0.02, wood, [0, y, s * (d / 2 - 0.07)]);
      m.box(0.02, apron, d - 0.16, wood, [s * (w / 2 - 0.07), y, 0]);
    });
    CORNERS.forEach(([sx, sz]) => m.leg(
      [sx * (w / 2 - 0.07), h - top, sz * (d / 2 - 0.07)],
      [sx * (w / 2 - 0.035), 0, sz * (d / 2 - 0.035)], legR, legR * 0.55, wood, 18
    ));
  }

  function writingDesk(m, { w, h, d, palette }) {
    const wood = palette.primary('wood');
    const metal = palette.hardware();
    const top = 0.03;
    const drawerH = Math.min(0.13, h * 0.2);
    const bodyY = h - top - drawerH / 2;
    m.box(w, top, d, wood, [0, h - top / 2, 0], { r: 0.008, smooth: 2 });
    m.box(w - 0.06, drawerH, d - 0.05, palette.shade('wood', -0.25), [0, bodyY, -0.01], { r: 0.006 });
    const drawers = Math.max(1, Math.round(w / 0.55));
    const drawerW = (w - 0.07) / drawers;
    for (let i = 0; i < drawers; i++) {
      const x = -(w - 0.07) / 2 + drawerW * (i + 0.5);
      m.box(drawerW - 0.008, drawerH - 0.012, 0.02, wood, [x, bodyY, d / 2 - 0.03], { grain: 'x' });
      m.cylinder(0.005, 0.005, 0.11, metal, [x, bodyY, d / 2 - 0.004], { rot: [0, 0, Math.PI / 2], segments: 10 });
      [-1, 1].forEach((s) => m.cylinder(0.004, 0.004, 0.02, metal, [x + s * 0.045, bodyY, d / 2 - 0.013], { rot: [Math.PI / 2, 0, 0], segments: 8 }));
    }
    CORNERS.forEach(([sx, sz]) => {
      const x = sx * (w / 2 - 0.06);
      const z = sz * (d / 2 - 0.06);
      m.leg([x, h - top - drawerH, z], [x, 0.05, z], 0.022, 0.015, wood);
      m.leg([x, 0.05, z], [x, 0, z], 0.0155, 0.013, metal);
    });
    // Desk accessories
    m.box(w * 0.24, 0.012, d * 0.36, palette.finish('leather', '#2B2B2E'), [0, h + 0.006, d * 0.12], { r: 0.004 });
    [['#8C3B2E', 0.024], ['#E5DCCB', 0.02], ['#2F4858', 0.026]].reduce((y, [hex, thick], i) => {
      m.box(0.2, thick, 0.145, palette.finish('paint', hex), [-w * 0.34, y + thick / 2, -d * 0.15], { r: 0.003, rot: [0, 0.12 * i, 0] });
      return y + thick;
    }, h);
  }

  registry.register('table', (m, ctx) => {
    if (ctx.premium) writingDesk(m, ctx);
    else woodenTable(m, Object.assign({ wood: ctx.palette.primary('wood') }, ctx));
  });

  function fruitBowl(m, palette, y, random) {
    m.lathe([[0.03, 0], [0.055, 0.004], [0.13, 0.055], [0.145, 0.075], [0.137, 0.075], [0.12, 0.055], [0, 0.015]],
      palette.finish('ceramic', '#F2EDE4'), [0, y, 0]);
    ['#C0392B', '#E08E2B', '#7FA33A', '#C0392B', '#E3B23C'].forEach((hex, i) => {
      const a = (i / 5) * Math.PI * 2 + random();
      const r = i === 4 ? 0 : 0.062;
      m.sphere(0.037, palette.finish('gloss', hex), [Math.cos(a) * r, y + (i === 4 ? 0.105 : 0.07), Math.sin(a) * r], { segments: 12 });
    });
  }

  registry.register('diningTable', (m, { item, w, h, d, palette, premium, random }) => {
    const surface = palette.preset();
    const round = item.variant === 'round';
    const top = 0.035;
    if (round) {
      const radius = Math.min(w, d) / 2;
      m.lathe([[0, 0], [radius - 0.03, 0], [radius, top * 0.55], [radius, top * 0.85], [radius - 0.006, top], [0, top]],
        surface, [0, h - top, 0], { segments: 64, hard: true });
      m.lathe([[0, 0], [radius * 0.52, 0], [radius * 0.53, 0.015], [radius * 0.4, 0.035], [0.1, 0.07], [0.055, 0.16], [0.045, h * 0.5], [0.06, h * 0.8], [0.15, h - top]],
        surface, [0, 0, 0], { segments: 40 });
    } else {
      woodenTable(m, { w, h, d, wood: surface });
    }
    if (!premium) return;

    fruitBowl(m, palette, h, random);
    const chair = {
      w: 0.46, h: h * 1.22, d: 0.5, premium: false,
      palette: FurnitureMaterials.createPalette({ color: '#D8CFC0' }),
    };
    const seat = (x, z, turn) => m.at([x, 0, z], [0, turn, 0], () => registry.draw('chair', m, chair));
    if (round) {
      const count = Math.max(3, Math.min(8, Math.round((Math.PI * w) / 0.95)));
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const reach = Math.min(w, d) / 2 + 0.08;
        seat(Math.sin(a) * reach, Math.cos(a) * reach, a + Math.PI);
      }
      return;
    }
    const perSide = Math.max(1, Math.floor((w - 0.1) / 0.62));
    for (let i = 0; i < perSide; i++) {
      const x = (i - (perSide - 1) / 2) * 0.62;
      seat(x, d / 2 + 0.06, Math.PI);
      seat(x, -d / 2 - 0.06, 0);
    }
    if (d < 0.75) return;
    seat(w / 2 + 0.06, 0, -Math.PI / 2);
    seat(-w / 2 - 0.06, 0, Math.PI / 2);
  });

  registry.register('coffeeTable', (m, { w, h, d, palette, premium }) => {
    const wood = palette.primary('wood');
    const metal = palette.hardware();
    const top = 0.03;
    const ellipse = (rx, rz) => range(0, Math.PI * 2, 48).slice(0, -1).map((a) => {
      const c = Math.cos(a);
      const s = Math.sin(a);
      return [Math.sign(c) * Math.pow(Math.abs(c), 0.7) * rx, Math.sign(s) * Math.pow(Math.abs(s), 0.7) * rz];
    });
    const flat = { rot: [-Math.PI / 2, 0, 0], grain: 'x' };
    m.extrude(ellipse(w / 2, d / 2), top, premium ? palette.finish('marble', '#F4F1EC') : wood,
      [0, h - top / 2, 0], Object.assign({ bevel: 0.006 }, flat));
    m.extrude(ellipse(w * 0.4, d * 0.4), 0.018, wood, [0, h * 0.32, 0], Object.assign({ bevel: 0.004 }, flat));
    CORNERS.forEach(([sx, sz]) => m.leg(
      [sx * w * 0.33, h - top, sz * d * 0.33], [sx * w * 0.39, 0, sz * d * 0.39], 0.013, 0.009, metal
    ));
    m.box(0.26, 0.022, 0.19, palette.finish('paint', '#35505E'), [-w * 0.18, h + 0.011, d * 0.06], { r: 0.003, rot: [0, 0.25, 0] });
    m.box(0.22, 0.018, 0.16, palette.finish('paint', '#E9E2D4'), [-w * 0.18, h + 0.031, d * 0.06], { r: 0.003, rot: [0, 0.05, 0] });
    m.lathe([[0.03, 0], [0.055, 0.02], [0.06, 0.05], [0.035, 0.1], [0.028, 0.13], [0.036, 0.145], [0.03, 0.145], [0.022, 0.12]],
      palette.finish('ceramic', '#C9B8A0'), [w * 0.2, h, -d * 0.08]);
  });
})(FurnitureRegistry, FurnitureModelKit);
