/* global THREE */
/**
 * Geometry toolkit shared by every furniture model.
 *
 * `ModelBuilder` collects primitives and merges them into one mesh per
 * material, so a model made of 100 parts still costs only a few draw calls.
 * All sizes are in metres; the origin is the centre of the item's footprint at
 * floor level, +y is up and +z is the front of the item.
 */
(function (global) {
  'use strict';

  const AXES = ['x', 'y', 'z'];

  /** Deterministic random generator so models do not reshuffle on every edit. */
  function seededRandom(seedText) {
    let state = 2166136261;
    const text = String(seedText);
    for (let i = 0; i < text.length; i++) {
      state = Math.imul(state ^ text.charCodeAt(i), 16777619);
    }
    return function next() {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Evenly spaced values from `from` to `to`, both included. */
  function range(from, to, steps) {
    return Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps);
  }

  /** Smooth, non-overshooting interpolation through sorted `[x, y]` points. */
  function smoothCurve(points) {
    const n = points.length;
    const slopes = [];
    for (let i = 0; i < n - 1; i++) {
      slopes.push((points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]));
    }
    const tangents = points.map((_, i) => {
      if (i === 0) return slopes[0];
      if (i === n - 1) return slopes[n - 2];
      const a = slopes[i - 1];
      const b = slopes[i];
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    });
    return (x) => {
      if (x <= points[0][0]) return points[0][1];
      if (x >= points[n - 1][0]) return points[n - 1][1];
      let i = 0;
      while (x > points[i + 1][0]) i++;
      const span = points[i + 1][0] - points[i][0];
      const t = (x - points[i][0]) / span;
      const t2 = t * t;
      const t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * points[i][1]
        + (t3 - 2 * t2 + t) * span * tangents[i]
        + (3 * t2 - 2 * t3) * points[i + 1][1]
        + (t3 - t2) * span * tangents[i + 1];
    };
  }

  // ---------------------------------------------------------------------------
  // Geometries
  // ---------------------------------------------------------------------------

  function roundedBoxGeometry(width, height, depth, radius, smoothness) {
    const r = Math.min(radius, width / 2, height / 2, depth / 2);
    if (r <= 0) return new THREE.BoxGeometry(width, height, depth);
    const segments = smoothness * 2 + 1;
    const geometry = new THREE.BoxGeometry(1, 1, 1, segments, segments, segments);
    const position = geometry.attributes.position;
    const normal = geometry.attributes.normal;
    const half = 0.5 / segments;
    const corner = new THREE.Vector3(width / 2 - r, height / 2 - r, depth / 2 - r);
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i);
      AXES.forEach((a) => { n[a] = p[a] - Math.sign(p[a]) * half; });
      n.normalize();
      position.setXYZ(
        i,
        corner.x * Math.sign(p.x) + n.x * r,
        corner.y * Math.sign(p.y) + n.y * r,
        corner.z * Math.sign(p.z) + n.z * r
      );
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    return geometry;
  }

  /** Plump upholstery block. Lower `k` is rounder, higher `k` is boxier. */
  function cushionGeometry(width, height, depth, k, segments) {
    const geometry = new THREE.BoxGeometry(2, 2, 2, segments, segments, segments);
    const position = geometry.attributes.position;
    const normal = geometry.attributes.normal;
    const half = { x: width / 2, y: height / 2, z: depth / 2 };
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i);
      const sum = AXES.reduce((s, a) => s + Math.pow(Math.abs(p[a]), k), 0);
      p.multiplyScalar(Math.pow(sum, -1 / k));
      AXES.forEach((a) => {
        n[a] = (Math.sign(p[a]) * Math.pow(Math.abs(p[a]), k - 1)) / half[a];
      });
      n.normalize();
      position.setXYZ(i, p.x * half.x, p.y * half.y, p.z * half.z);
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    return geometry;
  }

  /** Grid surface from `fn(u, v) -> [x, y, z]`; front faces follow u × v. */
  function surfaceGeometry(us, vs, fn, keepCell) {
    const positions = [];
    const index = [];
    const row = vs.length;
    us.forEach((u) => vs.forEach((v) => positions.push(...fn(u, v))));
    for (let i = 0; i < us.length - 1; i++) {
      for (let j = 0; j < row - 1; j++) {
        const a = i * row + j;
        index.push(a, a + row, a + row + 1, a, a + row + 1, a + 1);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(index);
    // Normals come from the whole grid, so split regions still shade seamlessly.
    geometry.computeVertexNormals();
    if (keepCell) {
      const kept = [];
      for (let i = 0; i < us.length - 1; i++) {
        for (let j = 0; j < row - 1; j++) {
          if (!keepCell(i, j)) continue;
          const start = (i * (row - 1) + j) * 6;
          kept.push(...index.slice(start, start + 6));
        }
      }
      geometry.setIndex(kept);
    }
    return geometry;
  }

  function pillowGeometry(width, height, thickness) {
    const steps = range(-1, 1, 10);
    const side = (sign) => surfaceGeometry(steps, steps, (u, v) => {
      const puff = Math.pow((1 - u ** 4) * (1 - v ** 4), 0.6);
      return [
        sign * u * (width / 2) * (1 - 0.09 * (1 - v * v) * u * u),
        v * (height / 2) * (1 - 0.09 * (1 - u * u) * v * v),
        sign * puff * (thickness / 2),
      ];
    });
    return [side(1), side(-1)];
  }

  /** Buttoned upholstery facing +z, with buttons in a diamond layout. */
  function tuftedGeometry(width, height, relief, columns, rows) {
    const buttons = tuftButtons(width, height, columns, rows);
    const cell = Math.min(width / columns, height / rows);
    return surfaceGeometry(
      range(-width / 2, width / 2, columns * 6),
      range(-height / 2, height / 2, rows * 6),
      (x, y) => {
        let nearest = Infinity;
        buttons.forEach(([bx, by]) => { nearest = Math.min(nearest, Math.hypot(x - bx, y - by)); });
        const edge = Math.min(width / 2 - Math.abs(x), height / 2 - Math.abs(y)) / (cell * 0.3);
        return [x, y, relief * Math.min(1, Math.sqrt(nearest / (cell * 0.6))) * Math.min(1, Math.sqrt(Math.max(0, edge)))];
      }
    );
  }

  function tuftButtons(width, height, columns, rows) {
    const buttons = [];
    for (let r = 0; r < rows; r++) {
      const count = r % 2 ? columns - 1 : columns;
      for (let c = 0; c < count; c++) {
        buttons.push([
          (c + 0.5 + (r % 2) * 0.5) * (width / columns) - width / 2,
          (r + 0.5) * (height / rows) - height / 2,
        ]);
      }
    }
    return buttons;
  }

  /** Curved leaf blade growing along +y and arching towards +z. */
  function leafGeometry(length, width, bend, options) {
    const o = Object.assign({ segments: 6, fold: 0.18, widest: 0.4 }, options);
    const power = Math.log(0.5) / Math.log(o.widest);
    return surfaceGeometry([-1, 0, 1], range(0, 1, o.segments), (side, t) => {
      const angle = bend * t;
      const reach = Math.abs(bend) < 1e-3 ? 0 : (1 - Math.cos(angle)) / bend;
      const rise = Math.abs(bend) < 1e-3 ? t : Math.sin(angle) / bend;
      const half = (width / 2) * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, power))), 0.8);
      return [side * half, rise * length, reach * length + Math.abs(side) * half * o.fold];
    });
  }

  /** Projects UVs in metres so textures keep one real-world scale on any part. */
  function applyWorldUV(geometry, grain, offset) {
    const position = geometry.attributes.position;
    const uv = new Float32Array(position.count * 2);
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    for (let i = 0; i < position.count; i += 3) {
      a.fromBufferAttribute(position, i);
      b.fromBufferAttribute(position, i + 1).sub(a);
      c.fromBufferAttribute(position, i + 2).sub(a);
      b.cross(c);
      const facing = AXES.reduce((m, k) => (Math.abs(b[k]) > Math.abs(b[m]) ? k : m), 'x');
      const plane = AXES.filter((k) => k !== facing);
      const vAxis = plane.indexOf(grain) >= 0 ? grain : plane[1];
      const uAxis = plane[0] === vAxis ? plane[1] : plane[0];
      for (let j = 0; j < 3; j++) {
        a.fromBufferAttribute(position, i + j);
        uv[(i + j) * 2] = a[uAxis] + offset;
        uv[(i + j) * 2 + 1] = a[vAxis] + offset * 0.7;
      }
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }

  function mergeGeometries(geometries) {
    const merged = new THREE.BufferGeometry();
    const total = geometries.reduce((sum, g) => sum + g.attributes.position.count, 0);
    [['position', 3], ['normal', 3], ['uv', 2]].forEach(([name, size]) => {
      const data = new Float32Array(total * size);
      let cursor = 0;
      geometries.forEach((g) => {
        data.set(g.attributes[name].array, cursor);
        cursor += g.attributes[name].array.length;
      });
      merged.setAttribute(name, new THREE.BufferAttribute(data, size));
    });
    return merged;
  }

  // ---------------------------------------------------------------------------
  // Builder
  // ---------------------------------------------------------------------------

  function matrixOf(position, rotation, scale) {
    const s = scale === undefined ? 1 : scale;
    return new THREE.Matrix4().compose(
      new THREE.Vector3(...(position || [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rotation || [0, 0, 0]))),
      Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)
    );
  }

  class ModelBuilder {
    constructor() {
      this._parts = new Map();
      this._matrix = new THREE.Matrix4();
      this._partIndex = 0;
    }

    /** Runs `draw` with every part placed relative to the given transform. */
    at(position, rotation, draw) {
      const parent = this._matrix;
      this._matrix = parent.clone().multiply(matrixOf(position, rotation));
      draw();
      this._matrix = parent;
      return this;
    }

    /** Options: `rot` [x, y, z], `scale`, `grain` axis ('x' | 'y' | 'z'). */
    add(source, material, position, options) {
      const o = options || {};
      const geometry = source.index ? source.toNonIndexed() : source;
      applyWorldUV(geometry, o.grain || 'y', this._partIndex++ * 0.37);
      geometry.applyMatrix4(matrixOf(position, o.rot, o.scale));
      geometry.applyMatrix4(this._matrix);
      if (!this._parts.has(material)) this._parts.set(material, []);
      this._parts.get(material).push(geometry);
      return this;
    }

    /** Rounded box centred on `position`; grain follows the longest side. */
    box(width, height, depth, material, position, options) {
      const o = Object.assign({ r: 0.006, smooth: 1 }, options);
      if (!o.grain) {
        const longest = Math.max(width, height, depth);
        o.grain = longest === height ? 'y' : (longest === width ? 'x' : 'z');
      }
      return this.add(roundedBoxGeometry(width, height, depth, o.r, o.smooth), material, position, o);
    }

    cushion(width, height, depth, material, position, options) {
      const o = Object.assign({ k: 5, segments: 8 }, options);
      return this.add(cushionGeometry(width, height, depth, o.k, o.segments), material, position, o);
    }

    pillow(width, height, thickness, material, position, options) {
      pillowGeometry(width, height, thickness)
        .forEach((side) => this.add(side, material, position, options));
      return this;
    }

    cylinder(topRadius, bottomRadius, height, material, position, options) {
      const o = Object.assign({ segments: 20 }, options);
      return this.add(
        new THREE.CylinderGeometry(topRadius, bottomRadius, height, o.segments),
        material, position, o
      );
    }

    sphere(radius, material, position, options) {
      const o = Object.assign({ segments: 16 }, options);
      return this.add(
        new THREE.SphereGeometry(radius, o.segments, Math.ceil(o.segments * 0.7)),
        material, position, o
      );
    }

    torus(radius, thickness, material, position, options) {
      const o = Object.assign({ segments: 32, arc: Math.PI * 2 }, options);
      return this.add(
        new THREE.TorusGeometry(radius, thickness, 10, o.segments, o.arc),
        material, position, o
      );
    }

    /** Revolves a `[radius, y]` profile; `hard` keeps the profile corners crisp. */
    lathe(profile, material, position, options) {
      const o = Object.assign({ segments: 32, hard: false }, options);
      const points = [];
      profile.forEach(([radius, y], i) => {
        const point = new THREE.Vector2(Math.max(radius, 1e-5), y);
        points.push(point);
        if (o.hard && i > 0 && i < profile.length - 1) points.push(point.clone());
      });
      return this.add(new THREE.LatheGeometry(points, o.segments), material, position, o);
    }

    /** Round bar through a list of `[x, y, z]` points. */
    tube(points, radius, material, options) {
      const o = Object.assign({ segments: points.length * 6, sides: 8, closed: false }, options);
      const path = new THREE.CatmullRomCurve3(
        points.map((p) => new THREE.Vector3(...p)), o.closed, 'catmullrom', 0.3
      );
      return this.add(
        new THREE.TubeGeometry(path, o.segments, radius, o.sides, o.closed),
        material, o.position, o
      );
    }

    /** Tapered straight leg between two points. */
    leg(from, to, topRadius, bottomRadius, material, segments) {
      const start = new THREE.Vector3(...from);
      const end = new THREE.Vector3(...to);
      const geometry = new THREE.CylinderGeometry(
        topRadius, bottomRadius, start.distanceTo(end), segments || 14
      );
      geometry.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(
        new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0), start.clone().sub(end).normalize()
        )
      ));
      return this.add(geometry, material, start.add(end).multiplyScalar(0.5).toArray());
    }

    /** Extrudes a flat `[x, y]` outline by `depth` along z, centred on z = 0. */
    extrude(outline, depth, material, position, options) {
      const o = Object.assign({ bevel: 0, holes: [] }, options);
      const shape = new THREE.Shape(outline.map((p) => new THREE.Vector2(...p)));
      o.holes.forEach((hole) => {
        shape.holes.push(new THREE.Path(hole.map((p) => new THREE.Vector2(...p))));
      });
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: depth - o.bevel * 2,
        bevelEnabled: o.bevel > 0,
        bevelSize: o.bevel,
        bevelThickness: o.bevel,
        bevelOffset: -o.bevel,
        bevelSegments: 2,
      });
      geometry.translate(0, 0, -depth / 2 + o.bevel);
      return this.add(geometry, material, position, o);
    }

    tufted(width, height, relief, columns, rows, material, buttonMaterial, position, options) {
      const o = options || {};
      return this.at(position, o.rot, () => {
        this.add(tuftedGeometry(width, height, relief, columns, rows), material);
        tuftButtons(width, height, columns, rows).forEach(([x, y]) => {
          this.sphere(Math.min(0.014, width / columns / 8), buttonMaterial, [x, y, relief * 0.25], { segments: 8 });
        });
      });
    }

    leaf(length, width, bend, material, position, options) {
      return this.add(leafGeometry(length, width, bend, options), material, position, options);
    }

    /**
     * Adds a parametric surface. `material` is either one material or a
     * function `(uCell, vCell) -> material | null` that splits it into regions.
     */
    surface(us, vs, fn, material, options) {
      if (typeof material !== 'function') {
        return this.add(surfaceGeometry(us, vs, fn), material, null, options);
      }
      const regions = new Set();
      for (let i = 0; i < us.length - 1; i++) {
        for (let j = 0; j < vs.length - 1; j++) regions.add(material(i, j));
      }
      regions.delete(null);
      regions.forEach((region) => {
        const geometry = surfaceGeometry(us, vs, fn, (i, j) => material(i, j) === region);
        this.add(geometry, region, null, options);
      });
      return this;
    }

    build(name) {
      const group = new THREE.Group();
      group.name = name;
      this._parts.forEach((geometries, material) => {
        const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
        mesh.castShadow = !material.transparent || material.opacity > 0.7;
        mesh.receiveShadow = true;
        group.add(mesh);
      });
      return group;
    }
  }

  global.FurnitureModelKit = { ModelBuilder, seededRandom, range, smoothCurve };
})(typeof window !== 'undefined' ? window : global);
