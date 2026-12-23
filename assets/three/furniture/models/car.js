/* global FurnitureRegistry, FurnitureModelKit */
/**
 * Cars. Every body style is a row in STYLES; the bodywork is lofted from its
 * curves, so panels, lamps and door gaps all follow the same surface.
 *
 * Curves use fractions: z from -0.5 (tail) to 0.5 (nose) of the length, y from
 * 0 (road) to 1 (roof) of the height.
 */
(function (registry, kit) {
  'use strict';

  const { range, smoothCurve } = kit;

  const STYLES = {
    sedan: {
      wheel: 0.232, axles: [-0.305, 0.315],
      deck: [[-0.5, 0.56], [-0.485, 0.63], [-0.44, 0.665], [-0.3, 0.675], [0, 0.645], [0.2, 0.635], [0.3, 0.61], [0.42, 0.545], [0.48, 0.475], [0.5, 0.42]],
      sill: [[-0.5, 0.27], [-0.47, 0.2], [-0.4, 0.165], [0.42, 0.15], [0.48, 0.17], [0.5, 0.21]],
      roof: [[-0.4, 0.66], [-0.31, 0.81], [-0.21, 0.945], [-0.09, 0.995], [0.0, 0.99], [0.07, 0.95], [0.16, 0.8], [0.255, 0.62]],
      windscreen: 0.05, rearWindow: -0.2, pillars: [-0.055, -0.225], doors: [0.165, -0.055, -0.235], roofWidth: 0.66,
    },
    suv: {
      wheel: 0.225, axles: [-0.3, 0.31], cladding: true, roofRails: true,
      deck: [[-0.5, 0.5], [-0.485, 0.6], [-0.45, 0.63], [-0.2, 0.62], [0.1, 0.61], [0.24, 0.605], [0.4, 0.57], [0.475, 0.52], [0.5, 0.45]],
      sill: [[-0.5, 0.3], [-0.47, 0.23], [-0.4, 0.2], [0.42, 0.19], [0.48, 0.21], [0.5, 0.25]],
      roof: [[-0.485, 0.6], [-0.46, 0.76], [-0.42, 0.92], [-0.34, 0.965], [-0.1, 0.99], [0.03, 0.975], [0.09, 0.93], [0.17, 0.77], [0.245, 0.6]],
      windscreen: 0.07, rearWindow: -0.42, pillars: [-0.06, -0.26], doors: [0.16, -0.06, -0.245], roofWidth: 0.7,
    },
    hatchback: {
      wheel: 0.218, axles: [-0.3, 0.305],
      deck: [[-0.5, 0.5], [-0.485, 0.6], [-0.45, 0.63], [-0.2, 0.63], [0.1, 0.615], [0.25, 0.605], [0.38, 0.56], [0.47, 0.49], [0.5, 0.42]],
      sill: [[-0.5, 0.27], [-0.47, 0.2], [-0.4, 0.165], [0.42, 0.155], [0.48, 0.175], [0.5, 0.22]],
      roof: [[-0.48, 0.61], [-0.44, 0.76], [-0.38, 0.91], [-0.28, 0.965], [-0.08, 0.995], [0.03, 0.985], [0.1, 0.94], [0.19, 0.78], [0.285, 0.6]],
      windscreen: 0.08, rearWindow: -0.35, pillars: [-0.06, -0.28], doors: [0.175, -0.06, -0.25], roofWidth: 0.68,
    },
    sports: {
      wheel: 0.27, axles: [-0.295, 0.305], twoDoor: true, spoiler: true,
      deck: [[-0.5, 0.62], [-0.485, 0.7], [-0.43, 0.74], [-0.3, 0.745], [-0.05, 0.69], [0.15, 0.665], [0.29, 0.66], [0.41, 0.56], [0.48, 0.45], [0.5, 0.39]],
      sill: [[-0.5, 0.27], [-0.47, 0.19], [-0.4, 0.135], [0.42, 0.115], [0.48, 0.13], [0.5, 0.17]],
      roof: [[-0.42, 0.735], [-0.33, 0.83], [-0.22, 0.94], [-0.11, 0.995], [-0.04, 0.99], [0.03, 0.945], [0.12, 0.81], [0.22, 0.655]],
      windscreen: 0.0, rearWindow: -0.2, pillars: [-0.17], doors: [0.13, -0.17], roofWidth: 0.6,
    },
  };

  /** Share of the half cross-section taken by the hood/deck; the rest is side. */
  const DECK_SHARE = 0.42;

  /** Analytic body shape: maps `(z, s)` to a point on the outer skin. */
  function createBody(style, w, h, d) {
    const deck = smoothCurve(style.deck);
    const sill = smoothCurve(style.sill);
    const roof = smoothCurve(style.roof);
    const wheelR = style.wheel * h;
    const archR = wheelR * 1.13;
    const axles = style.axles.map((z) => z * d);
    const plan = (t) => {
      const nose = Math.max(0, (t - 0.3) / 0.2);
      const tail = Math.max(0, (-t - 0.32) / 0.18);
      return 1 - 0.2 * Math.pow(nose, 2.6) - 0.13 * Math.pow(tail, 2.6);
    };
    const lowerEdge = (z) => {
      const arch = axles.reduce((top, axle) => {
        const dz = z - axle;
        return Math.abs(dz) < archR ? Math.max(top, wheelR + Math.sqrt(archR * archR - dz * dz)) : top;
      }, 0);
      return Math.max(sill(z / d) * h, arch);
    };
    const shoulder = (z) => deck(z / d) * h - 0.055 * h;
    const halfWidth = (z, y) => {
      const level = (y / h - 0.16) / 0.48;
      const bulge = 1 - 0.07 * Math.pow(Math.abs(level - 0.52) / 0.52, 2.2);
      const crease = 0.007 * Math.exp(-Math.pow((level - 0.74) / 0.05, 2));
      return (w / 2) * plan(z / d) * (bulge + crease);
    };
    /** `s`: 0 = centre line, ±DECK_SHARE = shoulder, ±1 = lower edge. */
    const point = (z, s) => {
      const side = Math.sign(s) || 1;
      const a = Math.abs(s);
      const top = shoulder(z);
      if (a <= DECK_SHARE) {
        const t = a / DECK_SHARE;
        const x = halfWidth(z, top) * Math.sin((t * Math.PI) / 2 * 0.98);
        const crown = 1 - Math.pow(t, 3.2);
        const crease = 0.006 * h * Math.exp(-Math.pow((t - 0.55) / 0.07, 2));
        return [side * x, top + (deck(z / d) * h - top) * crown + crease, z];
      }
      const t = (a - DECK_SHARE) / (1 - DECK_SHARE);
      const y = top + (lowerEdge(z) - top) * t;
      return [side * halfWidth(z, y), y, z];
    };
    /** Section parameter `s` for a height on the side of the body. */
    const sideParam = (z, y) => DECK_SHARE + (1 - DECK_SHARE)
      * Math.max(0, Math.min(1, (shoulder(z) - y) / (shoulder(z) - lowerEdge(z))));
    return { deck, roof, wheelR, archR, axles, plan, lowerEdge, shoulder, halfWidth, point, sideParam };
  }

  /** Sorted, de-duplicated stations with extra detail around `anchors`. */
  function stations(from, to, steps, anchors) {
    return range(from, to, steps).concat(anchors)
      .filter((z) => z >= from && z <= to)
      .sort((a, b) => a - b)
      .filter((z, i, all) => i === 0 || z - all[i - 1] > 1e-4);
  }

  function drawBodywork(m, body, { w, h, d, paint, trim }) {
    const arches = [];
    body.axles.forEach((axle) => range(0, Math.PI, 22).forEach((a) => arches.push(axle + Math.cos(a) * body.archR * 0.9999)));
    const zs = stations(-d / 2, d / 2, 60, arches);
    const half = range(0, DECK_SHARE, 12).concat(range(DECK_SHARE, 1, 14).slice(1));
    const ss = half.slice(1).reverse().map((s) => -s).concat(half);
    m.surface(zs, ss, (z, s) => body.point(z, s), paint);
    [-1, 1].forEach((end) => {
      const z = end * d / 2;
      const outline = ss.map((s) => body.point(z, s));
      m.surface(range(0, 1, 3), end > 0 ? ss : ss.slice().reverse(), (t, s) => {
        const [x, y] = body.point(z, s);
        const middle = outline[Math.floor(outline.length / 2)][1] * 0.5 + outline[0][1] * 0.5;
        const bulge = 0.018 * d * (1 - Math.pow(1 - t, 2)) * end;
        return [x * (1 - t), middle + (y - middle) * (1 - t), z + bulge];
      }, paint);
    });
    // Dark underbody: closes the shell and lines the wheel arches.
    const floorY = 0.15 * h;
    m.box(w * 0.7, 0.2 * h, d * 0.9, trim, [0, floorY + 0.1 * h, 0], { r: 0.02 });
    body.axles.forEach((axle) => {
      const top = Math.min(body.wheelR + body.archR, body.shoulder(axle + Math.sign(axle) * body.archR) - 0.01 * h);
      m.box(w * 0.7, top - floorY, body.archR * 2, trim, [0, (top + floorY) / 2, axle], { r: 0.01 });
    });
    body.axles.forEach((axle) => [-1, 1].forEach((side) => {
      const lip = range(0.08, Math.PI - 0.08, 18).map((a) => {
        const z = axle + Math.cos(a) * body.archR;
        const y = body.wheelR + Math.sin(a) * body.archR;
        return [side * (body.halfWidth(z, y) - 0.004), y, z];
      });
      m.tube(lip, 0.009, trim, { segments: 30, sides: 6 });
    }));
  }

  function drawGreenhouse(m, body, style, { w, h, d, paint, glass, trim }) {
    const start = style.roof[0][0] * d;
    const end = style.roof[style.roof.length - 1][0] * d;
    const frame = 0.028 * h;
    const pillarHalf = 0.011 * d;
    const windscreen = style.windscreen * d;
    const rearWindow = style.rearWindow * d;
    const pillarEdges = [];
    style.pillars.forEach((p) => pillarEdges.push(p * d - pillarHalf, p * d + pillarHalf));
    const zs = stations(start, end, 44, pillarEdges.concat([windscreen, rearWindow]));
    const base = (z) => body.shoulder(z) - 0.004 * h;
    const crest = (z) => Math.max(body.roof(z / d) * h, base(z) + 0.001);
    const lean = (z, y) => {
      const t = Math.max(0, Math.min(1, (y - 0.6 * h) / (0.4 * h)));
      const low = body.halfWidth(z, body.shoulder(z)) * 0.955;
      return low + ((w / 2) * style.roofWidth - low) * Math.pow(t, 1.25);
    };
    // Section rows per side: belt, glass bottom, glass top, gutter, then roof.
    const rows = [0, 1, 1.5, 2, 3, 3.5, 4, 4.6, 5.3, 6];
    const point = (z, row) => {
      const side = Math.sign(row) || 1;
      const r = 6 - Math.abs(row);
      const low = base(z);
      const gutter = low + (crest(z) - low) * 0.9;
      const room = gutter - low;
      const rim = Math.min(frame, room / 2);
      if (r <= 3) {
        const y = r <= 1 ? low + rim * r
          : (r <= 2 ? low + rim + (room - rim * 2) * (r - 1) : gutter - rim * (3 - r));
        return [side * lean(z, y), y, z];
      }
      const t = (r - 3) / 3;
      const edge = lean(z, gutter);
      return [side * edge * Math.cos((t * Math.PI) / 2), gutter + (crest(z) - gutter) * (1 - Math.pow(1 - t, 2.6)), z];
    };
    const section = rows.map((r) => r - 6).concat(rows.slice(0, -1).reverse().map((r) => 6 - r));
    const isPillar = (z) => style.pillars.some((p) => Math.abs(z - p * d) < pillarHalf);
    m.surface(zs, section, point, (i, j) => {
      const z = (zs[i] + zs[i + 1]) / 2;
      const r = 6 - Math.abs((section[j] + section[j + 1]) / 2);
      if (r < 3) {
        if (r < 1 || r > 2) return r < 1 ? trim : paint;
        return isPillar(z) ? trim : glass;
      }
      const isScreen = z > windscreen || z < rearWindow;
      if (isScreen) return r > 3.5 ? glass : paint;
      return paint;
    });
  }

  function drawInterior(m, body, style, { w, h, d, palette }) {
    const dark = palette.finish('plastic', '#17181B');
    const seat = palette.finish('leather', '#4A3B32');
    const from = style.roof[0][0] * d + 0.05 * d;
    const to = style.roof[style.roof.length - 1][0] * d - 0.03 * d;
    m.surface(range(from, to, 12), [-1, -0.5, 0, 0.5, 1], (z, x) => [x * body.halfWidth(z, body.shoulder(z)) * 0.93, body.deck(z / d) * h + 0.004, z], dark);
    const top = body.deck(0) * h;
    const head = Math.min(0.2 * h, 0.27);
    const rows = [0.0, style.twoDoor ? null : -0.17].filter((z) => z !== null);
    rows.forEach((z) => [-1, 1].forEach((side) => {
      m.cushion(w * 0.25, head * 0.95, 0.11, seat, [side * w * 0.19, top + head * 0.36, (z - 0.02) * d], { k: 4, rot: [-0.16, 0, 0], segments: 6 });
      m.cushion(w * 0.12, head * 0.42, 0.08, seat, [side * w * 0.19, top + head * 0.98, (z - 0.028) * d], { k: 3.5, segments: 6 });
    }));
    m.box(w * 0.74, 0.06 * h, 0.1 * d, dark, [0, top + 0.012 * h, (style.windscreen + 0.105) * d], { r: 0.03, smooth: 2 });
    m.torus(0.17, 0.013, dark, [-w * 0.19, top + 0.05 * h, (style.windscreen + 0.045) * d], { rot: [-0.45, 0, 0], segments: 24 });
    m.cushion(0.2, 0.05, 0.03, palette.mirror(), [0, body.roof(style.windscreen + 0.01) * h - 0.09 * h, (style.windscreen + 0.012) * d], { k: 4, segments: 6 });
  }

  function drawWheels(m, body, { w, palette }) {
    const r = body.wheelR;
    const width = w * 0.125;
    const rubber = palette.finish('rubber', '#18191B');
    const alloy = palette.finish('metal', '#C4C8CC');
    const dark = palette.finish('metal', '#33363A');
    const half = width / 2;
    body.axles.forEach((axle) => [-1, 1].forEach((side) => {
      const x = side * (body.halfWidth(axle, r * 1.6) - half - 0.012);
      // Local frame: +y points out of the car along the axle.
      m.at([x, r, axle], [0, 0, -side * Math.PI / 2], () => {
        m.lathe([[r * 0.68, -half], [r * 0.93, -half], [r * 0.985, -half * 0.8], [r, -half * 0.45], [r, half * 0.45], [r * 0.985, half * 0.8], [r * 0.93, half], [r * 0.72, half * 0.98], [r * 0.69, half * 0.9]], rubber, null, { segments: 44 });
        [-0.3, 0, 0.3].forEach((y) => m.torus(r * 0.999, 0.0035, palette.finish('rubber', '#050505'), [0, half * y * 1.2, 0], { rot: [Math.PI / 2, 0, 0], segments: 40 }));
        m.lathe([[r * 0.7, half * 0.92], [r * 0.665, half * 0.9], [r * 0.62, half * 0.55], [r * 0.6, -half * 0.8]], alloy, null, { segments: 44 });
        m.lathe([[r * 0.6, -half * 0.8], [r * 0.62, half * 0.55], [r * 0.665, half * 0.9], [r * 0.7, half * 0.92]], alloy, null, { segments: 44 });
        m.cylinder(r * 0.6, r * 0.6, 0.004, palette.finish('rubber', '#0C0C0D'), [0, -half * 0.1, 0], { segments: 32 });
        m.cylinder(r * 0.48, r * 0.48, 0.014, dark, [0, half * 0.12, 0], { segments: 32 });
        m.box(r * 0.2, 0.05, r * 0.42, palette.finish('gloss', '#B3261E'), [-r * 0.42, half * 0.2, 0], { r: 0.012 });
        for (let i = 0; i < 5; i++) {
          m.at(null, [0, (i / 5) * Math.PI * 2, 0], () => [-1, 1].forEach((s) => m.leg(
            [s * r * 0.045, half * 0.72, r * 0.1], [s * r * 0.13, half * 0.76, r * 0.655], r * 0.05, r * 0.034, alloy, 8
          )));
        }
        m.lathe([[r * 0.17, half * 0.5], [r * 0.17, half * 0.76], [r * 0.12, half * 0.84], [0, half * 0.85]], alloy, null, { segments: 24 });
        m.cylinder(r * 0.075, r * 0.075, 0.004, dark, [0, half * 0.87, 0]);
      });
    }));
  }

  /** Lamps, panel gaps, handles and trim laid directly on the body surface. */
  function drawExterior(m, body, style, { w, h, d, palette, paint, trim }) {
    const chrome = palette.chrome();
    /** Panel following the body between two z values and two heights. */
    const patch = (side, z0, z1, lowAt, highAt, offset, material) => m.surface(
      range(z0, z1, 10), side > 0 ? range(1, 0, 14) : range(0, 1, 14), (z, t) => {
        const y = lowAt(z) + (highAt(z) - lowAt(z)) * t;
        const [x, py] = body.point(z, body.sideParam(z, y));
        return [side * (x + offset), py, z];
      }, material
    );
    const level = (y) => () => y * h;
    const beltGap = (z) => body.shoulder(z) - 0.004 * h;

    [-1, 1].forEach((side) => {
      // Door gaps, handles and sill
      style.doors.forEach((z) => patch(side, z * d - 0.003, z * d + 0.003, (q) => body.lowerEdge(q) + 0.02 * h, beltGap, 0.003, trim));
      style.doors.slice(0, -1).forEach((front, i) => {
        const z = style.doors[i + 1] * d + 0.05 * d;
        const y = body.shoulder(z) - 0.075 * h;
        m.cushion(0.022, 0.024, 0.045 * d, paint, [side * (body.halfWidth(z, y) + 0.012), y, z], { k: 5, segments: 6 });
        m.cushion(0.008, 0.03, 0.038 * d, trim, [side * (body.halfWidth(z, y) + 0.001), y, z], { k: 4, segments: 6 });
      });
      const [rear, front] = body.axles;
      patch(side, rear + body.archR * 1.01, front - body.archR * 1.01, (z) => body.lowerEdge(z), (z) => body.lowerEdge(z) + (style.cladding ? 0.075 : 0.035) * h, 0.004, trim);
      if (style.cladding) {
        body.axles.forEach((axle) => m.surface(
          range(0.02, Math.PI - 0.02, 26), side > 0 ? [1, 1.16] : [1.16, 1], (a, k) => {
            const z = axle + Math.cos(a) * body.archR * k;
            const y = body.wheelR + Math.sin(a) * body.archR * k;
            return [side * (body.halfWidth(z, y) + 0.007), y, z];
          }, trim
        ));
      }
      // Bright line under the side windows
      m.tube(range(style.roof[0][0] * d + 0.04 * d, style.roof[style.roof.length - 1][0] * d - 0.03 * d, 12).map((z) => [
        side * (body.halfWidth(z, body.shoulder(z)) * 0.975), body.shoulder(z) + 0.004, z,
      ]), 0.004, style.cladding ? trim : chrome, { segments: 30, sides: 6 });

      // Lamps wrap from the fascia round to the wings
      const lampTop = (z) => body.shoulder(z) - 0.012 * h;
      patch(side, 0.425 * d, 0.4995 * d, (z) => lampTop(z) - 0.082 * h * Math.min(1, (z / d - 0.42) / 0.035), lampTop, 0.003, palette.finish('gloss', '#16181B'));
      patch(side, 0.44 * d, 0.499 * d, (z) => lampTop(z) - 0.022 * h, (z) => lampTop(z) - 0.008 * h, 0.006, palette.glow('#F4F8FF', 1.3));
      patch(side, -0.4995 * d, -0.43 * d, (z) => lampTop(z) - 0.09 * h * Math.min(1, (-z / d - 0.425) / 0.03), lampTop, 0.003, palette.glow('#9E0B12', 0.35));

      // Fascia lamps
      const nose = d / 2 + 0.006 * d;
      const faceY = (body.shoulder(d / 2) + body.lowerEdge(d / 2)) / 2;
      const wide = body.halfWidth(d / 2, faceY);
      m.cushion(wide * 0.42, 0.072 * h, 0.05, palette.finish('gloss', '#16181B'), [side * wide * 0.8, body.shoulder(d / 2) - 0.045 * h, nose - 0.012], { k: 5, rot: [0, side * 0.12, side * 0.06] });
      [-1, 1].forEach((k) => m.sphere(0.021 * h, palette.glow('#EAF2FF', 1.1), [side * wide * (0.79 + k * 0.075), body.shoulder(d / 2) - 0.047 * h, nose + 0.004], { segments: 12, scale: [1, 1, 0.5] }));
      m.cushion(wide * 0.16, 0.022 * h, 0.03, palette.glow('#FFE2B8', 0.7), [side * wide * 0.76, body.lowerEdge(d / 2) + 0.05 * h, nose - 0.004], { k: 4, segments: 6 });
      const tail = -d / 2 - 0.007 * d;
      const tailWide = body.halfWidth(-d / 2, 0.45 * h);
      m.cushion(tailWide * 0.46, 0.07 * h, 0.05, palette.glow('#B30D15', 0.55), [side * tailWide * 0.74, body.shoulder(-d / 2) - 0.03 * h, tail + 0.012], { k: 5 });
      m.cushion(tailWide * 0.36, 0.014 * h, 0.05, palette.glow('#FF4A45', 1.4), [side * tailWide * 0.74, body.shoulder(-d / 2) - 0.03 * h, tail + 0.006], { k: 5, segments: 6 });
      m.lathe([[0.026, 0], [0.032, 0.002], [0.034, 0.08], [0.027, 0.08], [0.025, 0.01]], chrome, [side * tailWide * 0.62, body.lowerEdge(-d / 2) + 0.02 * h, tail + 0.05], { rot: [-Math.PI / 2, 0, 0], segments: 20 });

      // Door mirror
      const mz = (style.windscreen + 0.12) * d;
      const my = body.shoulder(mz) + 0.045 * h;
      const mx = body.halfWidth(mz, body.shoulder(mz));
      m.tube([[side * mx * 0.93, my - 0.035 * h, mz], [side * (mx + 0.05), my - 0.02 * h, mz]], 0.012, trim, { sides: 6 });
      m.cushion(0.17, 0.085 * h, 0.1, paint, [side * (mx + 0.075), my, mz], { k: 3.2, rot: [0, side * -0.16, 0] });
      m.cushion(0.145, 0.068 * h, 0.01, palette.mirror(), [side * (mx + 0.068), my, mz - 0.048], { k: 4, segments: 6, rot: [0, side * -0.16, 0] });
    });

    drawFascias(m, body, { h, d, palette, trim, chrome });
    if (style.roofRails) {
      [-1, 1].forEach((side) => m.tube(range(-0.36, 0.0, 8).map((t) => [
        side * (w / 2) * style.roofWidth * 0.9, body.roof(t) * h + (t === -0.36 || t === 0 ? -0.004 : 0.026), t * d,
      ]), 0.012, chrome));
    }
    if (style.spoiler) {
      const z = -0.465 * d;
      const y = body.deck(-0.465) * h;
      m.box(w * 0.78, 0.016, 0.055 * d, paint, [0, y + 0.075 * h, z], { r: 0.007, rot: [0.1, 0, 0] });
      [-1, 1].forEach((s) => m.box(0.016, 0.085 * h, 0.03 * d, trim, [s * w * 0.27, y + 0.035 * h, z], { r: 0.005 }));
    } else {
      m.leaf(0.13, 0.035, 0.9, trim, [0, body.roof(style.rearWindow + 0.03) * h - 0.004, (style.rearWindow + 0.05) * d], { rot: [-1.1, 0, 0], fold: 0.1 });
    }
    // Wipers
    [-0.22, 0.08].forEach((x) => {
      const at = (t) => (style.roof[style.roof.length - 1][0] - t) * d;
      m.tube([[x * w, body.roof(at(0.012) / d) * h + 0.012, at(0.012)], [(x + 0.17) * w, body.roof(at(0.035) / d) * h + 0.01, at(0.035)]], 0.005, trim, { sides: 5 });
    });
  }

  function drawFascias(m, body, { h, d, palette, trim, chrome }) {
    const nose = d / 2 + 0.017 * d;
    const top = body.shoulder(d / 2);
    const bottom = body.lowerEdge(d / 2);
    const wide = body.halfWidth(d / 2, (top + bottom) / 2);
    const grilleH = (top - bottom) * 0.42;
    const grilleY = top - grilleH * 0.62;
    m.cushion(wide * 1.12, grilleH, 0.05, trim, [0, grilleY, nose - 0.014], { k: 6 });
    range(-1, 1, 4).forEach((t) => m.box(wide * (1.02 - 0.1 * t * t), 0.006, 0.02, chrome, [0, grilleY + t * grilleH * 0.36, nose + 0.006], { r: 0.002 }));
    m.torus(0.036 * h, 0.006, chrome, [0, grilleY, nose + 0.018], { segments: 28 });
    m.cushion(wide * 1.5, (top - bottom) * 0.24, 0.05, trim, [0, bottom + (top - bottom) * 0.16, nose - 0.02], { k: 6 });
    const plate = (y, z) => m.box(0.44, 0.095, 0.01, palette.finish('paint', '#F2F0E8'), [0, y, z], { r: 0.003 });
    plate(bottom + (top - bottom) * 0.3, nose + 0.012);

    const tail = -d / 2 - 0.018 * d;
    const tailTop = body.shoulder(-d / 2);
    const tailBottom = body.lowerEdge(-d / 2);
    const tailWide = body.halfWidth(-d / 2, 0.45 * h);
    m.cushion(tailWide * 1.3, (tailTop - tailBottom) * 0.3, 0.05, trim, [0, tailBottom + (tailTop - tailBottom) * 0.12, tail + 0.016], { k: 6 });
    plate((tailTop + tailBottom) / 2 + 0.01 * h, tail - 0.002);
    m.box(tailWide * 0.7, 0.014, 0.014, chrome, [0, (tailTop + tailBottom) / 2 + 0.075 * h, tail], { r: 0.004 });
  }

  function buildCar(m, { w, h, d, palette }, style) {
    const context = {
      w: w * 0.96, h, d: d * 0.962, palette,
      paint: palette.carPaint(),
      glass: palette.glass('#0C1318', 0.74),
      trim: palette.finish('plastic', '#131416'),
    };
    const body = createBody(style, context.w, context.h, context.d);
    drawBodywork(m, body, context);
    drawInterior(m, body, style, context);
    drawGreenhouse(m, body, style, context);
    drawWheels(m, body, context);
    drawExterior(m, body, style, context);
  }

  // The body style dropdown stores the style in `variant`.
  registry.register('car', (m, ctx) => buildCar(m, ctx, STYLES[ctx.item.variant] || STYLES.sedan));
})(FurnitureRegistry, FurnitureModelKit);
