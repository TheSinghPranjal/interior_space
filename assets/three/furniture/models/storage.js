/* global FurnitureRegistry, FurnitureModelKit */
/** Wardrobes, cabinets, shelves and media units. */
(function (registry, kit) {
  'use strict';

  const { range } = kit;

  const PANEL = 0.02;
  const GAP = 0.004;

  /** Bar handle on two posts, centred on `position` and standing off by `reach`. */
  function barHandle(m, length, material, position, vertical) {
    const reach = 0.028;
    m.at(position, [0, 0, vertical ? 0 : Math.PI / 2], () => {
      m.cylinder(0.006, 0.006, length, material, [0, 0, reach], { segments: 12 });
      [-1, 1].forEach((s) => m.cylinder(0.0045, 0.0045, reach, material,
        [0, s * length * 0.38, reach / 2], { rot: [Math.PI / 2, 0, 0], segments: 8 }));
    });
  }

  /** Framed (shaker) front centred on `position`, facing +z. */
  function shakerFront(m, width, height, material, position, grain) {
    const rail = Math.min(0.06, width * 0.18, height * 0.24);
    m.at(position, null, () => {
      m.box(width - rail, height - rail, 0.012, material, [0, 0, 0], { grain });
      [-1, 1].forEach((s) => {
        m.box(rail, height, 0.02, material, [s * (width / 2 - rail / 2), 0, 0.004], { r: 0.003, grain: 'y' });
        m.box(width - rail * 2, rail, 0.02, material, [0, s * (height / 2 - rail / 2), 0.004], { r: 0.003, grain: 'x' });
      });
    });
  }

  /** Open-fronted cabinet carcass standing on a recessed plinth. */
  function carcass(m, { w, h, d, plinth, body, back, plinthMaterial }) {
    const innerH = h - plinth;
    m.box(w - 0.03, plinth, d - 0.06, plinthMaterial, [0, plinth / 2, -0.02], { r: 0.002 });
    [-1, 1].forEach((s) => m.box(PANEL, innerH, d, body, [s * (w / 2 - PANEL / 2), plinth + innerH / 2, 0], { r: 0.002 }));
    m.box(w - PANEL * 2, PANEL, d, body, [0, plinth + PANEL / 2, 0], { r: 0.002, grain: 'x' });
    m.box(w, PANEL, d, body, [0, h - PANEL / 2, 0], { r: 0.003, grain: 'x' });
    m.box(w - PANEL * 2, innerH - PANEL * 2, 0.008, back, [0, plinth + innerH / 2, -d / 2 + 0.006], { r: 0 });
  }

  /** Row of upright books filling `width`; origin at the shelf's left end. */
  function bookRow(m, { width, height, depth, palette, random }) {
    const spines = ['#7A2E2A', '#2F4858', '#C9A24B', '#E7DFCF', '#3E5C44', '#5B4A6B', '#B5653A', '#1F2A36'];
    let x = 0;
    while (x < width - 0.05) {
      const thick = 0.018 + random() * 0.026;
      const tall = height * (0.68 + random() * 0.28);
      const leaning = x + thick > width - 0.09 && random() > 0.5;
      m.box(thick, tall, depth * (0.75 + random() * 0.2), palette.finish('paint', spines[Math.floor(random() * spines.length)]),
        [x + thick / 2 + (leaning ? tall * 0.09 : 0), tall / 2, 0], { r: 0.002, rot: leaning ? [0, 0, -0.18] : undefined });
      x += thick + 0.001;
    }
  }

  function wardrobe(m, { w, h, d, palette, premium }) {
    const wood = palette.primary('wood');
    const frontT = 0.022;
    const bodyD = d - frontT;
    const plinth = 0.07;
    const doors = Math.max(2, Math.round(w / 0.6));
    const doorW = (w - PANEL) / doors;
    const doorH = h - plinth - 0.05;
    m.at([0, 0, -frontT / 2], null, () => carcass(m, {
      w, h: h - 0.03, d: bodyD, plinth, body: wood, back: wood, plinthMaterial: palette.finish('paint', '#2A2624'),
    }));
    m.box(w + 0.03, 0.03, d, wood, [0, h - 0.015, 0], { r: 0.008, smooth: 2, grain: 'x' });
    const mirrored = premium && doors >= 3 ? Math.floor(doors / 2) : -1;
    for (let i = 0; i < doors; i++) {
      const x = -(w - PANEL) / 2 + doorW * (i + 0.5);
      const z = d / 2 - frontT / 2;
      const y = plinth + doorH / 2;
      if (i === mirrored) {
        m.box(doorW - GAP, doorH, 0.016, wood, [x, y, z], { r: 0.002 });
        m.box(doorW - 0.07, doorH - 0.07, 0.004, palette.mirror(), [x, y, z + 0.01], { r: 0.001 });
      } else {
        shakerFront(m, doorW - GAP, doorH, wood, [x, y, z], 'y');
      }
      // Handles meet at the opening edge of each door pair.
      const edge = i % 2 === 0 && i !== doors - 1 ? 1 : -1;
      barHandle(m, Math.min(0.32, doorH * 0.2), palette.hardware(), [x + edge * (doorW / 2 - 0.035), plinth + doorH * 0.48, z + 0.012], true);
    }
  }
  registry.register('wardrobe', wardrobe);
  registry.register('cupboard', wardrobe);

  registry.register('storageUnit', (m, { item, w, h, d, palette, premium, random }) => {
    const body = palette.preset();
    const plinth = Math.min(0.09, h * 0.12);
    const counter = 0.03;
    const style = item.variant || 'singleDoor';
    const frontT = 0.022;
    const bodyH = h - counter;
    const bodyD = d - 0.03;
    const open = style === 'openShelf';
    m.at([0, 0, -0.015], null, () => carcass(m, {
      w, h: bodyH, d: bodyD, plinth, body, back: body, plinthMaterial: palette.finish('paint', '#2A2A2C'),
    }));
    m.box(w + 0.01, counter, d, palette.finish('marble', premium ? '#F3F1EC' : '#DAD7D0'), [0, h - counter / 2, 0], { r: 0.006, smooth: 2 });

    const frontH = bodyH - plinth - 0.006;
    const z = d / 2 - 0.03 + frontT / 2;
    const y = plinth + frontH / 2;
    if (open) {
      const shelves = Math.max(1, Math.round(frontH / 0.36));
      const gap = frontH / shelves;
      for (let i = 0; i < shelves; i++) {
        const shelfY = plinth + gap * i;
        if (i) m.box(w - PANEL * 2, 0.018, bodyD - 0.02, body, [0, shelfY, -0.01], { r: 0.002, grain: 'x' });
        for (let j = 0; j < Math.max(1, Math.floor(w / 0.24)); j++) {
          const count = Math.max(1, Math.floor(w / 0.24));
          const r = Math.min(0.075, gap * 0.28);
          m.lathe([[r * 0.5, 0], [r, r * 0.7], [r * 0.98, r * 1.5], [r * 0.7, r * 2], [r * 0.62, r * 2], [r * 0.74, r * 1.7], [0, r * 0.6]],
            palette.finish('ceramic', ['#EDE6DA', '#B9C4B5', '#C98B6B'][Math.floor(random() * 3)]),
            [((j + 0.5) / count - 0.5) * (w - 0.08), shelfY + PANEL * (i ? 0.45 : 1), 0], { segments: 20 });
        }
      }
      return;
    }
    if (style === 'drawerUnit') {
      const drawers = Math.max(2, Math.round(frontH / 0.24));
      const drawerH = frontH / drawers;
      for (let i = 0; i < drawers; i++) {
        const dy = plinth + drawerH * (i + 0.5);
        shakerFront(m, w - GAP, drawerH - GAP, body, [0, dy, z], 'x');
        barHandle(m, Math.min(0.3, w * 0.4), palette.hardware(), [0, dy + drawerH * 0.1, z + 0.006], false);
      }
      return;
    }
    const doors = style === 'doubleDoor' ? 2 : 1;
    const doorW = w / doors;
    for (let i = 0; i < doors; i++) {
      const x = -w / 2 + doorW * (i + 0.5);
      shakerFront(m, doorW - GAP, frontH, body, [x, y, z], 'y');
      const edge = doors === 2 && i === 1 ? -1 : 1;
      barHandle(m, Math.min(0.18, frontH * 0.3), palette.hardware(), [x + edge * (doorW / 2 - 0.035), y + frontH * 0.24, z + 0.012], true);
    }
  });

  registry.register('dresser', (m, { w, h, d, palette }) => {
    const wood = palette.primary('wood');
    const legH = Math.min(0.14, h * 0.18);
    const rows = Math.max(2, Math.round((h - legH) / 0.24));
    const columns = Math.max(1, Math.round(w / 0.75));
    m.box(w - 0.02, h - legH - 0.03, d - 0.03, palette.shade('wood', -0.3), [0, legH + (h - legH - 0.03) / 2, -0.01], { r: 0.008 });
    m.box(w, 0.03, d, wood, [0, h - 0.015, 0], { r: 0.008, smooth: 2 });
    [-1, 1].forEach((s) => m.box(0.022, h - legH - 0.03, d - 0.01, wood, [s * (w / 2 - 0.011), legH + (h - legH - 0.03) / 2, 0], { r: 0.004 }));
    const rowH = (h - legH - 0.045) / rows;
    const columnW = (w - 0.05) / columns;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        const x = -(w - 0.05) / 2 + columnW * (c + 0.5);
        const y = legH + 0.01 + rowH * (r + 0.5);
        m.box(columnW - 0.008, rowH - 0.01, 0.02, wood, [x, y, d / 2 - 0.018], { r: 0.004, grain: 'x' });
        [-1, 1].forEach((s) => m.lathe([[0.006, 0], [0.006, 0.012], [0.015, 0.02], [0.013, 0.028], [0, 0.03]], palette.hardware(),
          [x + s * columnW * 0.24, y, d / 2 - 0.009], { rot: [Math.PI / 2, 0, 0], segments: 16 }));
      }
    }
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => m.leg(
      [sx * (w / 2 - 0.08), legH + 0.01, sz * (d / 2 - 0.07)], [sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.045)], 0.022, 0.012, wood
    ));
  });

  registry.register('nightstand', (m, { w, h, d, palette }) => {
    const wood = palette.primary('wood');
    const legH = h * 0.24;
    const boxH = h - legH;
    m.box(w, 0.022, d, wood, [0, h - 0.011, 0], { r: 0.006, smooth: 2 });
    m.box(w, 0.018, d, wood, [0, legH + 0.009, 0], { r: 0.005 });
    [-1, 1].forEach((s) => m.box(0.018, boxH - 0.02, d, wood, [s * (w / 2 - 0.009), legH + boxH / 2, 0], { r: 0.004 }));
    m.box(w - 0.03, boxH - 0.03, 0.01, palette.shade('wood', -0.3), [0, legH + boxH / 2, -d / 2 + 0.008], { r: 0 });
    const drawerH = boxH * 0.42;
    const drawerY = h - 0.026 - drawerH / 2;
    m.box(w - 0.044, drawerH, d - 0.03, wood, [0, drawerY, 0.01], { r: 0.004, grain: 'x' });
    barHandle(m, w * 0.32, palette.hardware(), [0, drawerY, d / 2 - 0.006], false);
    m.box(w * 0.42, 0.024, d * 0.5, palette.finish('paint', '#7A2E2A'), [-w * 0.08, legH + 0.03, 0.01], { r: 0.003, rot: [0, 0.1, 0] });
    m.box(w * 0.38, 0.02, d * 0.46, palette.finish('paint', '#E7DFCF'), [-w * 0.08, legH + 0.052, 0.01], { r: 0.003, rot: [0, -0.08, 0] });
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => m.leg(
      [sx * (w / 2 - 0.05), legH, sz * (d / 2 - 0.05)], [sx * (w / 2 - 0.025), 0, sz * (d / 2 - 0.025)], 0.016, 0.009, palette.hardware()
    ));
  });

  registry.register('bookshelf', (m, { w, h, d, palette, random }) => {
    const wood = palette.primary('wood');
    carcass(m, { w, h, d, plinth: 0.06, body: wood, back: palette.shade('wood', -0.2), plinthMaterial: wood });
    const levels = Math.max(2, Math.round((h - 0.06) / 0.36));
    const bays = Math.max(1, Math.round(w / 0.8));
    const gap = (h - 0.06 - PANEL) / levels;
    const bayW = (w - PANEL) / bays;
    for (let b = 1; b < bays; b++) {
      m.box(PANEL, h - 0.08, d - 0.012, wood, [-(w - PANEL) / 2 + bayW * b, 0.06 + (h - 0.08) / 2, 0], { r: 0.002 });
    }
    for (let i = 0; i < levels; i++) {
      const y = 0.06 + PANEL / 2 + gap * i;
      if (i) m.box(w - PANEL * 2, PANEL, d - 0.014, wood, [0, y, 0], { r: 0.002, grain: 'x' });
      for (let b = 0; b < bays; b++) {
        const left = -(w - PANEL) / 2 + bayW * b + PANEL;
        const inner = bayW - PANEL * 1.5;
        const clear = gap - PANEL;
        const roll = (i + b) % 3;
        m.at([left, y + PANEL / 2, 0], null, () => {
          if (roll === 2) {
            m.lathe([[0.03, 0], [0.065, clear * 0.2], [0.05, clear * 0.45], [0.024, clear * 0.6], [0.032, clear * 0.66], [0.02, clear * 0.6]],
              palette.finish('ceramic', '#D9CDB8'), [inner * 0.24, 0, 0], { segments: 24 });
            m.box(inner * 0.34, clear * 0.62, 0.014, palette.finish('paint', '#22252A'), [inner * 0.7, clear * 0.32, -d * 0.14], { r: 0.003, rot: [-0.14, 0, 0] });
            m.box(inner * 0.34 - 0.03, clear * 0.62 - 0.03, 0.004, palette.finish('paint', '#DAD3C4'), [inner * 0.7, clear * 0.32, -d * 0.14 + 0.008], { r: 0, rot: [-0.14, 0, 0] });
          } else {
            bookRow(m, { width: inner * (roll ? 0.62 : 0.94), height: clear * 0.92, depth: d * 0.72, palette, random });
            if (roll) m.sphere(Math.min(0.06, clear * 0.2), palette.hardware(), [inner * 0.84, Math.min(0.06, clear * 0.2), 0]);
          }
        });
      }
    }
  });

  registry.register('shoeRack', (m, { w, h, d, palette, premium, random }) => {
    const wood = palette.primary('wood');
    const benchT = 0.035;
    const leg = 0.03;
    const levels = Math.max(2, Math.round((h - 0.1) / 0.26));
    const gap = (h - 0.12) / levels;
    m.box(w, benchT, d, wood, [0, h - benchT / 2, 0], { r: 0.008, smooth: 2 });
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => m.box(leg, h - benchT, leg, wood,
      [sx * (w / 2 - leg), (h - benchT) / 2, sz * (d / 2 - leg)], { r: 0.005 }));
    for (let i = 0; i < levels; i++) {
      const y = 0.07 + gap * i;
      [-1, 1].forEach((s) => m.box(0.02, 0.028, d - leg * 2, wood, [s * (w / 2 - leg), y - 0.016, 0], { r: 0.003 }));
      const slats = Math.max(4, Math.round(d / 0.06));
      range(-1, 1, slats - 1).forEach((t) => m.box(w - leg * 2, 0.012, (d / slats) * 0.62, wood,
        [0, y + 0.004, t * (d / 2 - leg - 0.005)], { r: 0.003 }));
      const pairs = Math.floor((w - 0.12) / 0.27);
      for (let p = 0; p < pairs; p++) {
        if (random() < 0.12) continue;
        const hex = ['#22252A', '#8A5A35', '#E9E6E0', '#37506B', '#A33A32'][Math.floor(random() * 5)];
        const x = ((p + 0.5) / pairs - 0.5) * (w - 0.12);
        [-1, 1].forEach((s) => shoe(m, [x + s * 0.056, y + 0.01, 0], Math.min(0.28, d * 0.8), palette, hex));
      }
    }
    if (premium) m.cushion(w * 0.96, 0.05, d * 0.94, palette.finish('fabric', '#D8CFC0'), [0, h + 0.018, 0], { k: 9 });
  });

  function shoe(m, position, length, palette, hex) {
    m.at(position, null, () => {
      const sole = range(0, Math.PI * 2, 20).slice(0, -1).map((a) => [
        Math.sin(a) * 0.044 * (1 - 0.14 * Math.cos(a * 2)), Math.cos(a) * length / 2,
      ]);
      m.extrude(sole, 0.018, palette.finish('rubber', '#E4E0D8'), [0, 0.009, 0], { rot: [Math.PI / 2, 0, 0] });
      m.surface(range(0, 1, 10), range(Math.PI, 0, 8), (t, a) => {
        const z = (t - 0.5) * length * 0.97;
        const half = 0.041 * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.06 + t * 0.92)), 0.4);
        const tall = t < 0.4 ? 0.072 : 0.072 - 0.034 * Math.min(1, (t - 0.4) / 0.35);
        const mouth = t < 0.46 ? Math.pow(Math.sin(a), 4) * 0.026 : 0;
        return [Math.cos(a) * half, 0.016 + Math.sin(a) * tall * Math.pow(Math.sin(Math.PI * Math.min(0.98, 0.1 + t * 0.9)), 0.35) - mouth, z];
      }, palette.finish('leather', hex));
    });
  }

  registry.register('tvUnit', (m, { w, h, d, palette, premium }) => {
    const wood = palette.primary('wood');
    const legH = Math.min(0.1, h * 0.18);
    const unitH = h * 0.62;
    const boxH = unitH - legH;
    // Existing rooms size the whole unit by `h`; the screen rises above the console.
    m.box(w, 0.025, d, wood, [0, unitH - 0.0125, 0], { r: 0.006, smooth: 2 });
    m.box(w, 0.022, d, wood, [0, legH + 0.011, 0], { r: 0.005 });
    [-1, 1].forEach((s) => m.box(0.022, boxH - 0.02, d, wood, [s * (w / 2 - 0.011), legH + boxH / 2, 0], { r: 0.004 }));
    m.box(w - 0.04, boxH - 0.03, 0.012, palette.shade('wood', -0.35), [0, legH + boxH / 2, -d / 2 + 0.01], { r: 0 });
    const doorW = (w - 0.05) * 0.33;
    [-1, 1].forEach((s) => {
      const x = s * ((w - 0.05) / 2 - doorW / 2);
      const slats = Math.max(6, Math.round(doorW / 0.03));
      m.box(doorW, boxH - 0.05, 0.014, palette.shade('wood', -0.2), [x, legH + boxH / 2, d / 2 - 0.018]);
      range(-1, 1, slats - 1).forEach((t) => m.box((doorW / slats) * 0.55, boxH - 0.055, 0.012, wood,
        [x + t * (doorW / 2 - 0.012), legH + boxH / 2, d / 2 - 0.007], { r: 0.003 }));
      m.box(0.018, boxH - 0.04, d - 0.03, wood, [s * ((w - 0.05) / 2 - doorW - 0.01), legH + boxH / 2, -0.005], { r: 0.002 });
    });
    m.box(w * 0.2, 0.05, d * 0.55, palette.finish('plastic', '#1A1B1E'), [0, legH + 0.05, 0.02], { r: 0.008 });
    m.sphere(0.004, palette.glow('#4FC3F7', 1.5), [w * 0.07, legH + 0.05, 0.02 + d * 0.277], { segments: 6 });
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => m.leg(
      [sx * (w / 2 - 0.1), legH + 0.01, sz * (d / 2 - 0.06)], [sx * (w / 2 - 0.07), 0, sz * (d / 2 - 0.04)], 0.018, 0.01, palette.hardware()
    ));

    const screenW = Math.min(w * 0.78, 1.75);
    const screenH = screenW * 0.565;
    const dark = palette.finish('plastic', '#0E0F11');
    const y = unitH + 0.05 + screenH / 2;
    m.box(screenW, screenH, 0.03, dark, [0, y, -d * 0.12], { r: 0.008 });
    m.box(screenW - 0.02, screenH - 0.025, 0.004, palette.finish('gloss', '#07090D'), [0, y + 0.002, -d * 0.12 + 0.0155], { r: 0.001 });
    [-1, 1].forEach((s) => m.tube([
      [s * screenW * 0.3, unitH + 0.06, -d * 0.12], [s * screenW * 0.33, unitH + 0.02, -d * 0.02], [s * screenW * 0.35, unitH + 0.008, d * 0.12],
    ], 0.007, dark));
    if (premium) {
      m.box(screenW * 0.7, 0.05, 0.07, palette.finish('fabric', '#2B2D30'), [0, unitH + 0.026, d * 0.18], { r: 0.02, smooth: 2 });
    }
  });
})(FurnitureRegistry, FurnitureModelKit);
