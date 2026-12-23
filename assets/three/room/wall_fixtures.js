/* global THREE, FurnitureModelKit, FurnitureMaterials */
/**
 * Doors, windows, curtains, AC units, wall TVs and lamps.
 *
 * Wall items share one convention: the origin is the item's centre on the wall
 * surface, +z points into the room and nothing goes behind z = 0. Each model
 * stays within its configured width so it matches the blueprint.
 */
(function (global) {
  'use strict';

  const FT = 0.3048;
  const { ModelBuilder, range } = FurnitureModelKit;

  function plane(width, height, material, position) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    mesh.position.set(...position);
    return mesh;
  }

  // ---------------------------------------------------------------------------
  // Windows
  // ---------------------------------------------------------------------------

  let outdoorTexture = null;

  /** Soft daylight view shown behind the glass. */
  function outdoorView() {
    if (outdoorTexture) return outdoorTexture;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const sky = ctx.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#8FC1EA');
    sky.addColorStop(0.6, '#DCEEF9');
    sky.addColorStop(0.72, '#F3F4EA');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 256);
    const random = FurnitureModelKit.seededRandom('outdoor');
    const blob = (x, y, radius, rgb, alpha) => {
      const fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
      fill.addColorStop(0, `rgba(${rgb},${alpha})`);
      fill.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = fill;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    };
    for (let i = 0; i < 9; i++) blob(random() * 256, 30 + random() * 80, 18 + random() * 34, '255,255,255', 0.5);
    for (let i = 0; i < 46; i++) {
      const y = 196 + random() * 60;
      blob(random() * 256, y, 16 + random() * 22, `${95 + random() * 50},${135 + random() * 45},${85 + random() * 30}`, 0.6);
    }
    outdoorTexture = new THREE.CanvasTexture(canvas);
    outdoorTexture.encoding = THREE.sRGBEncoding;
    return outdoorTexture;
  }

  function buildWindow(win, palette) {
    const w = win.width * FT;
    const h = win.height * FT;
    const bar = Math.min(0.055, w * 0.08);
    const frame = palette.finish('paint', win.frameColor);
    const m = new ModelBuilder();
    [-1, 1].forEach((side) => {
      m.box(bar, h, 0.06, frame, [side * (w - bar) / 2, 0, 0.03]);
      m.box(w, bar, 0.06, frame, [0, side * (h - bar) / 2, 0.03]);
    });
    // Sashes: one mullion per ~0.65 m and a single transom.
    const panes = Math.max(2, Math.round(w / 0.65));
    for (let i = 1; i < panes; i++) {
      m.box(bar * 0.65, h - bar, 0.04, frame, [-w / 2 + (w * i) / panes, 0, 0.024]);
    }
    m.box(w - bar, bar * 0.5, 0.035, frame, [0, h * 0.18, 0.022]);
    m.box(w, 0.03, 0.11, frame, [0, -h / 2 - 0.015, 0.055]);
    m.cylinder(0.006, 0.006, 0.09, palette.hardware(), [-w / 2 + w / panes + bar * 0.55, -h * 0.08, 0.05]);
    const group = m.build('window');
    group.add(plane(w - bar, h - bar, new THREE.MeshBasicMaterial({
      map: outdoorView(), toneMapped: false,
    }), [0, 0, 0.004]));
    group.add(plane(w - bar, h - bar, palette.glass(win.glassColor, 0.22), [0, 0, 0.014]));
    return group;
  }

  // ---------------------------------------------------------------------------
  // Doors
  // ---------------------------------------------------------------------------

  /** `handleSide` is +1 or -1: the local x side opposite the hinges. */
  function buildDoor(door, palette, handleSide) {
    const w = door.width * FT;
    const h = door.height * FT;
    const casing = Math.min(0.06, w * 0.08);
    const finish = { metal: 'metal', laminate: 'paint', glass: 'paint' }[door.material] || 'wood';
    const body = palette.primary(finish);
    const m = new ModelBuilder();

    [-1, 1].forEach((side) => m.box(casing, h, 0.06, body, [side * (w - casing) / 2, 0, 0.03]));
    m.box(w - casing * 2, casing, 0.06, body, [0, (h - casing) / 2, 0.03]);

    const leaves = w > 1.5 ? 2 : 1;
    const opening = w - casing * 2;
    const leafW = opening / leaves - 0.006;
    const leafH = h - casing - 0.012;
    const leafY = -casing / 2;
    for (let i = 0; i < leaves; i++) {
      const x = leaves === 1 ? 0 : (i - 0.5) * (opening / 2);
      const side = leaves === 1 ? handleSide : (i === 0 ? 1 : -1);
      const stile = Math.min(0.11, leafW * 0.16);
      if (door.material === 'glass') {
        [-1, 1].forEach((s) => {
          m.box(stile * 0.6, leafH, 0.035, body, [x + s * (leafW - stile * 0.6) / 2, leafY, 0.02]);
          m.box(leafW, stile * 0.8, 0.035, body, [x, leafY + s * (leafH - stile * 0.8) / 2, 0.02]);
        });
        m.box(leafW - stile, leafH - stile, 0.008, palette.glass(door.color, 0.35), [x, leafY, 0.02], { r: 0 });
      } else {
        m.box(leafW, leafH, 0.03, body, [x, leafY, 0.016]);
        if (door.material === 'metal') {
          [-0.3, -0.1, 0.1, 0.3].forEach((t) => m.box(leafW * 0.8, 0.012, 0.006, body, [x, leafY + leafH * t, 0.032]));
        } else {
          const panel = palette.primary(finish);
          [[0.24, 0.4], [-0.25, 0.36]].forEach(([y, size]) => {
            m.box(leafW - stile * 2, leafH * size, 0.012, panel, [x, leafY + leafH * y, 0.035], { r: 0.006 });
          });
        }
      }
      const handleX = x + side * (leafW / 2 - 0.06);
      const handleY = Math.min(1, h * 0.48) - h / 2;
      const metal = palette.hardware();
      m.box(0.04, 0.17, 0.008, metal, [handleX, handleY, 0.04], { r: 0.004 });
      m.cylinder(0.009, 0.009, 0.045, metal, [handleX, handleY + 0.03, 0.062], { rot: [Math.PI / 2, 0, 0] });
      m.box(0.12, 0.018, 0.014, metal, [handleX - side * 0.05, handleY + 0.03, 0.085], { r: 0.006 });
    }
    return m.build('door');
  }

  // ---------------------------------------------------------------------------
  // Curtains
  // ---------------------------------------------------------------------------

  /** Hangs in front of the window sill (0.11 m deep). */
  const CURTAIN_Z = 0.155;

  function buildCurtain(curtain, palette) {
    const w = curtain.width * FT;
    const h = curtain.height * FT;
    const open = curtain.state !== 'closed';
    const fabric = palette.drape(curtain.color);
    const metal = palette.hardware();
    const rodY = h / 2 + 0.03;
    const m = new ModelBuilder();

    m.cylinder(0.012, 0.012, w - 0.05, metal, [0, rodY, CURTAIN_Z], { rot: [0, 0, Math.PI / 2] });
    [-1, 1].forEach((side) => {
      m.sphere(0.024, metal, [side * (w / 2 - 0.024), rodY, CURTAIN_Z]);
      m.box(0.014, 0.014, CURTAIN_Z, metal, [side * (w / 2 - 0.07), rodY - 0.012, CURTAIN_Z / 2], { r: 0.002 });
      m.box(0.03, 0.07, 0.008, metal, [side * (w / 2 - 0.07), rodY - 0.012, 0.004], { r: 0.003 });

      const cloth = open ? w * 0.4 : w * 0.7;
      const panelW = (w - 0.06) * (open ? 0.2 : 0.5);
      const folds = Math.max(3, Math.round(cloth / 0.1));
      const depth = open ? 0.034 : 0.032;
      const outer = side * (w - 0.06) / 2;
      m.surface(range(0, 1, folds * 10), range(0, 1, 10), (u, v) => {
        // Pleats are tight at the rod, then widen and wander slightly lower down.
        const drop = 1 - v;
        const phase = u * folds * Math.PI * 2 + Math.sin(u * 9 + side) * 0.5 * drop;
        const spread = open ? 0.86 + 0.14 * drop : 1;
        return [
          outer - side * (side > 0 ? 1 - u : u) * panelW * spread,
          (v - 0.5) * h,
          CURTAIN_Z + Math.sin(phase) * depth * (0.6 + 0.4 * drop),
        ];
      }, fabric);
      for (let i = 0; i <= folds; i++) {
        const x = outer - side * (i / folds) * panelW * (open ? 0.86 : 1);
        m.torus(0.018, 0.003, metal, [x, rodY - 0.004, CURTAIN_Z], { rot: [0, Math.PI / 2, 0], segments: 14 });
      }
    });
    return m.build('curtain');
  }

  // ---------------------------------------------------------------------------
  // AC units
  // ---------------------------------------------------------------------------

  function buildAcUnit(unit, palette) {
    const w = unit.width * FT;
    const h = unit.height * FT;
    const d = Math.min(0.23, h * 0.85);
    const shell = palette.primary('plastic');
    const dark = palette.finish('plastic', '#2A2E32');
    const trim = palette.hardware();
    const m = new ModelBuilder();
    m.box(w, h, d, shell, [0, 0, d / 2], { r: Math.min(0.045, h * 0.16), smooth: 4 });
    // Seam between the front panel and the outlet.
    m.box(w * 0.965, 0.004, 0.004, dark, [0, -h * 0.2, d], { r: 0 });
    m.box(w * 0.86, h * 0.13, 0.008, dark, [0, -h * 0.325, d - 0.001], { r: 0.003 });
    m.box(w * 0.85, 0.006, h * 0.17, shell, [0, -h * 0.36, d + 0.018], { rot: [0.55, 0, 0], r: 0.002 });
    for (let i = -5; i <= 5; i++) {
      m.box(0.004, h * 0.11, 0.006, palette.finish('plastic', '#555B60'), [w * 0.076 * i, -h * 0.325, d + 0.003], { r: 0 });
    }
    m.box(w * 0.1, h * 0.028, 0.003, trim, [-w * 0.4, h * 0.02, d + 0.001], { r: 0.001 });
    m.box(w * 0.055, h * 0.075, 0.003, palette.glow('#7FE3F5', 0.9), [w * 0.38, -h * 0.08, d + 0.001], { r: 0.001 });
    // Air intake along the top edge.
    for (let i = 0; i < 6; i++) {
      m.box(w * 0.86, 0.003, 0.008, dark, [0, h / 2, d * (0.25 + i * 0.1)], { r: 0 });
    }
    return m.build('acUnit');
  }

  // ---------------------------------------------------------------------------
  // Wall TVs
  // ---------------------------------------------------------------------------

  function buildWallTv(unit, palette) {
    const w = unit.width * FT;
    const h = unit.height * FT;
    const m = new ModelBuilder();
    m.box(w, h, 0.035, palette.primary('wood'), [0, 0, 0.0175], { r: 0.004 });
    const screenW = Math.min(w * 0.86, h * 0.82 * 16 / 9);
    const screenH = Math.min(h * 0.82, screenW * 9 / 16);
    m.box(screenW, screenH, 0.03, palette.finish('plastic', '#141517'), [0, 0, 0.052], { r: 0.006 });
    m.box(screenW - 0.022, screenH - 0.022, 0.003, palette.finish('gloss', '#0B0D11'), [0, 0, 0.0675], { r: 0.001 });
    m.box(0.035, 0.004, 0.003, palette.hardware(), [0, -screenH / 2 + 0.0055, 0.068], { r: 0.001 });
    return m.build('wallTv');
  }

  // ---------------------------------------------------------------------------
  // Lamps: origin at the light source, `drop` is the distance to the ceiling
  // ---------------------------------------------------------------------------

  const LAMPS = {
    ceiling(m, { metal, glow, drop }) {
      if (drop < 0.3) {
        m.cylinder(0.2, 0.2, 0.025, metal, [0, drop - 0.0125, 0], { segments: 40 });
        m.lathe([[0, -0.075], [0.1, -0.068], [0.165, -0.04], [0.185, 0]], glow, [0, drop - 0.025, 0], { segments: 40 });
        return;
      }
      m.cylinder(0.055, 0.055, 0.02, metal, [0, drop - 0.01, 0]);
      m.cylinder(0.004, 0.004, drop - 0.1, metal, [0, drop / 2 + 0.05, 0], { segments: 8 });
      m.cylinder(0.03, 0.04, 0.05, metal, [0, 0.115, 0]);
      m.sphere(0.11, glow, [0, 0, 0], { segments: 24 });
    },
    chandelier(m, { metal, glow, drop }) {
      const arms = 8;
      m.cylinder(0.07, 0.07, 0.025, metal, [0, drop - 0.0125, 0]);
      m.cylinder(0.008, 0.008, drop + 0.08, metal, [0, (drop - 0.08) / 2, 0], { segments: 10 });
      m.sphere(0.045, metal, [0, -0.09, 0]);
      m.torus(0.36, 0.009, metal, [0, -0.06, 0], { rot: [Math.PI / 2, 0, 0], segments: 48 });
      for (let i = 0; i < arms; i++) {
        const angle = (i / arms) * Math.PI * 2;
        const x = Math.cos(angle);
        const z = Math.sin(angle);
        m.tube([[0, -0.08, 0], [x * 0.18, -0.13, z * 0.18], [x * 0.36, -0.06, z * 0.36]], 0.006, metal);
        m.cylinder(0.022, 0.016, 0.03, metal, [x * 0.36, -0.035, z * 0.36], { segments: 12 });
        m.sphere(0.032, glow, [x * 0.36, 0.01, z * 0.36], { segments: 14, scale: [1, 1.35, 1] });
      }
    },
    spot(m, { metal, glow, drop }) {
      const top = Math.max(drop, 0.06);
      m.cylinder(0.045, 0.045, 0.015, metal, [0, top - 0.0075, 0]);
      if (top > 0.12) m.cylinder(0.008, 0.008, top - 0.1, metal, [0, (top + 0.1) / 2, 0], { segments: 8 });
      m.cylinder(0.05, 0.055, 0.11, metal, [0, 0.055, 0], { segments: 28 });
      m.cylinder(0.044, 0.044, 0.004, glow, [0, -0.001, 0], { segments: 28 });
    },
    ledStrip(m, { metal, glow, drop, length }) {
      m.box(length, 0.018, 0.035, metal, [0, 0.009, 0], { r: 0.003 });
      m.box(length - 0.02, 0.022, 0.03, glow, [0, -0.011, 0], { r: 0.008 });
      if (drop < 0.03) return;
      [-1, 1].forEach((side) => {
        m.cylinder(0.002, 0.002, drop, metal, [side * length * 0.42, drop / 2, 0], { segments: 6 });
      });
    },
    /** Sconce: origin is 0.12 m in front of the wall. */
    wall(m, { metal, glow }) {
      m.box(0.09, 0.2, 0.014, metal, [0, -0.02, -0.113], { r: 0.006 });
      m.box(0.018, 0.018, 0.1, metal, [0, -0.09, -0.06], { r: 0.003 });
      m.cylinder(0.05, 0.05, 0.012, metal, [0, -0.088, 0]);
      m.cylinder(0.062, 0.05, 0.16, glow, [0, 0, 0], { segments: 28 });
    },
  };

  function buildLamp(type, palette, options) {
    const m = new ModelBuilder();
    (LAMPS[type] || LAMPS.ceiling)(m, Object.assign({
      metal: palette.hardware(),
      glow: new THREE.MeshBasicMaterial({ color: options.color, toneMapped: false }),
    }, options));
    const group = m.build('lamp');
    // The housing sits around the bulb and would otherwise black out its light.
    group.children.forEach((mesh) => { mesh.castShadow = false; });
    return group;
  }

  global.WallFixtures = {
    SCONCE_OFFSET: 0.12,
    window: buildWindow,
    door: buildDoor,
    curtain: buildCurtain,
    acUnit: buildAcUnit,
    wallTv: buildWallTv,
    lamp: buildLamp,
  };
})(typeof window !== 'undefined' ? window : global);
