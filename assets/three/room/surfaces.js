/* global THREE, FurnitureModelKit, FurnitureMaterials */
/**
 * Floor and wall finishes. Every pattern is drawn at real-world scale on a
 * seamless canvas, so tiles and bricks keep their size in any room.
 */
(function (global) {
  'use strict';

  const FT = 0.3048;
  const FLOOR_CANVAS = 1024;
  const WALL_CANVAS = 512;
  const MAX_CACHED_FLOORS = 12;

  const { seededRandom } = FurnitureModelKit;

  function grey(value, alpha) {
    const v = Math.round(Math.max(0, Math.min(255, value)));
    return `rgba(${v},${v},${v},${alpha === undefined ? 1 : alpha})`;
  }

  function createCanvas(size) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    return canvas;
  }

  /** Texture over UVs in metres; one repeat covers `width` x `height` metres. */
  function canvasTexture(canvas, width, height) {
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1 / width, 1 / height);
    texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 8;
    return texture;
  }

  // ---------------------------------------------------------------------------
  // Floors
  // ---------------------------------------------------------------------------

  function grain(ctx, w, h, random, strength) {
    const alongY = h >= w;
    const across = alongY ? w : h;
    const length = alongY ? h : w;
    const lines = Math.max(6, Math.round(across / 5));
    for (let i = 0; i < lines; i++) {
      const at = random() * across;
      const sway = (random() - 0.5) * across * 0.12;
      ctx.strokeStyle = grey(90 + random() * 70, strength * (0.4 + random()));
      ctx.lineWidth = 0.6 + random() * 1.6;
      ctx.beginPath();
      if (alongY) {
        ctx.moveTo(at, 0);
        ctx.bezierCurveTo(at + sway, length * 0.3, at - sway, length * 0.7, at + sway * 0.4, length);
      } else {
        ctx.moveTo(0, at);
        ctx.bezierCurveTo(length * 0.3, at + sway, length * 0.7, at - sway, length, at + sway * 0.4);
      }
      ctx.stroke();
    }
  }

  function veins(ctx, w, h, random, count) {
    for (let i = 0; i < count; i++) {
      let x = random() * w;
      let y = random() * h;
      const heading = 0.5 + random() * 0.6;
      const step = Math.max(w, h) / 9;
      ctx.strokeStyle = grey(95 + random() * 60, 0.18 + random() * 0.35);
      ctx.lineWidth = 0.6 + random() * 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let j = 0; j < 10; j++) {
        const angle = heading + (random() - 0.5) * 1.3;
        x += Math.cos(angle) * step;
        y += Math.sin(angle) * step;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function speckle(ctx, w, h, random, density, low, high, alpha) {
    const count = Math.round(w * h * density);
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = grey(low + random() * (high - low), alpha);
      const size = 1 + random() * 2;
      ctx.fillRect(random() * w, random() * h, size, size);
    }
  }

  /** `tone` is the brightness range between tiles; `gap` the joint in metres. */
  const FLOORS = {
    marble: { tone: [226, 244], gap: 0.003, joint: 150, detail: (c, w, h, r) => veins(c, w, h, r, 12) },
    granite: { tone: [214, 228], gap: 0.002, joint: 140, detail: (c, w, h, r) => speckle(c, w, h, r, 0.05, 90, 255, 0.55) },
    wooden: { tone: [188, 246], gap: 0.002, joint: 70, boards: 4, detail: (c, w, h, r) => grain(c, w, h, r, 0.2) },
    vinyl: { tone: [218, 242], gap: 0.0015, joint: 130, detail: (c, w, h, r) => grain(c, w, h, r, 0.09) },
    ceramic: { tone: [228, 246], gap: 0.006, joint: 140, detail: (c, w, h, r) => speckle(c, w, h, r, 0.012, 200, 255, 0.35) },
    porcelain: { tone: [226, 240], gap: 0.005, joint: 135, detail: (c, w, h, r) => speckle(c, w, h, r, 0.006, 215, 255, 0.35) },
  };

  /**
   * Lists the tiles `[x, y, w, h]` (metres) of one seamless repeat.
   * Tiles may cross the edge of the repeat; they are drawn wrapped.
   */
  function layTiles(pattern, tileW, tileL) {
    const tiles = [];
    if (pattern === 'herringbone') {
      const long = Math.max(tileW, tileL);
      const ratio = Math.abs(tileW - tileL) < 0.01
        ? 4
        : Math.max(2, Math.min(6, Math.round(long / Math.min(tileW, tileL))));
      const unit = long / ratio;
      const cells = ratio * 2;
      for (let i = 0; i < cells; i++) {
        tiles.push([i * unit, i * unit, long, unit]);
        tiles.push([((i + cells - 1) % cells) * unit, i * unit, unit, long]);
      }
      return { tiles, width: cells * unit, height: cells * unit };
    }
    for (let row = 0; row < 4; row++) {
      const shift = pattern === 'staggered' && row % 2 ? tileW / 2 : 0;
      for (let column = 0; column < 4; column++) {
        tiles.push([column * tileW + shift, row * tileL, tileW, tileL]);
      }
    }
    return { tiles, width: tileW * 4, height: tileL * 4 };
  }

  function drawFloor(pattern, tileW, tileL, paintTile, joint) {
    const layout = layTiles(pattern, tileW, tileL);
    const canvas = createCanvas(FLOOR_CANVAS);
    const ctx = canvas.getContext('2d');
    const sx = FLOOR_CANVAS / layout.width;
    const sy = FLOOR_CANVAS / layout.height;
    ctx.fillStyle = grey(joint);
    ctx.fillRect(0, 0, FLOOR_CANVAS, FLOOR_CANVAS);
    layout.tiles.forEach(([x, y, w, h], index) => {
      [0, -FLOOR_CANVAS].forEach((dx) => [0, -FLOOR_CANVAS].forEach((dy) => {
        const left = x * sx + dx;
        const top = y * sy + dy;
        if (left + w * sx <= 0 || top + h * sy <= 0) return;
        ctx.save();
        ctx.translate(left, top);
        paintTile(ctx, w * sx, h * sy, index, sx);
        ctx.restore();
      }));
    });
    return canvasTexture(canvas, layout.width, layout.height);
  }

  const floorTextures = new Map();

  function floorTexture(floor, tileW, tileL) {
    const name = FLOORS[floor.material] ? floor.material : 'ceramic';
    const key = [name, floor.pattern, tileW, tileL].join('|');
    if (floorTextures.has(key)) return floorTextures.get(key);
    const look = FLOORS[name];
    const paintTile = (ctx, w, h, index, scale) => {
      const random = seededRandom(`${key}|${index}`);
      const joint = Math.max(1.4, look.gap * scale);
      // Square wooden tiles are laid as parquet blocks of narrow boards.
      const boards = floor.pattern === 'herringbone' || w * 2 < h || h * 2 < w ? 1 : look.boards || 1;
      for (let i = 0; i < boards; i++) {
        const boardW = w / boards;
        ctx.save();
        ctx.beginPath();
        ctx.rect(i * boardW + joint / 2, joint / 2, boardW - joint, h - joint);
        ctx.clip();
        ctx.translate(i * boardW, 0);
        ctx.fillStyle = grey(look.tone[0] + random() * (look.tone[1] - look.tone[0]));
        ctx.fillRect(0, 0, boardW, h);
        look.detail(ctx, boardW, h, random);
        ctx.restore();
      }
    };
    const texture = drawFloor(floor.pattern, tileW, tileL, paintTile, look.joint);
    if (floor.pattern === 'diagonal') texture.rotation = Math.PI / 4;
    if (floorTextures.size >= MAX_CACHED_FLOORS) {
      const oldest = floorTextures.keys().next().value;
      floorTextures.get(oldest).dispose();
      floorTextures.delete(oldest);
    }
    floorTextures.set(key, texture);
    return texture;
  }

  /** Lays an uploaded tile image in the chosen pattern. */
  function uploadedFloorTexture(image, floor, tileW, tileL) {
    if (floor.pattern === 'staggered' || floor.pattern === 'herringbone') {
      return drawFloor(floor.pattern, tileW, tileL, (ctx, w, h) => {
        if (floor.pattern === 'herringbone' && w > h) {
          ctx.translate(w, 0);
          ctx.rotate(Math.PI / 2);
          ctx.drawImage(image, 0, 0, h, w);
        } else {
          ctx.drawImage(image, 0, 0, w, h);
        }
      }, 160);
    }
    const texture = new THREE.Texture(image);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1 / tileW, 1 / tileL);
    texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    if (floor.pattern === 'diagonal') texture.rotation = Math.PI / 4;
    return texture;
  }

  /**
   * Floor material for geometry with UVs in metres.
   * `loadTexture(url, onLoad)` supplies the uploaded tile, if there is one.
   */
  function floorMaterial(floor, textureUrl, loadTexture) {
    const tileW = Math.max(0.5, floor.tileWidth || 2.5) * FT;
    const tileL = Math.max(0.5, floor.tileLength || 2.5) * FT;
    const reflection = floor.reflection == null ? 0.3 : floor.reflection;
    const material = FurnitureMaterials.createSurface({
      roughness: floor.roughness == null ? 0.6 : Math.max(0.08, floor.roughness),
      metalness: 0,
      env: 0.12 + reflection * 0.5,
    }, textureUrl ? '#FFFFFF' : floor.color);
    if (!textureUrl) {
      material.map = floorTexture(floor, tileW, tileL);
      return material;
    }
    loadTexture(textureUrl, (loaded) => {
      if (!loaded) return;
      material.map = uploadedFloorTexture(loaded.image, floor, tileW, tileL);
      material.addEventListener('dispose', () => material.map.dispose());
      material.needsUpdate = true;
    });
    return material;
  }

  // ---------------------------------------------------------------------------
  // Walls
  // ---------------------------------------------------------------------------

  /** Repeats a drawing around the canvas edges so the result is seamless. */
  function wrapped(ctx, size, draw) {
    [-size, 0, size].forEach((dx) => [-size, 0, size].forEach((dy) => {
      ctx.save();
      ctx.translate(dx, dy);
      draw();
      ctx.restore();
    }));
  }

  function blotches(ctx, size, random, count, alpha) {
    for (let i = 0; i < count; i++) {
      const x = random() * size;
      const y = random() * size;
      const radius = size * (0.06 + random() * 0.16);
      const tone = random() > 0.5 ? 255 : 120;
      wrapped(ctx, size, () => {
        const fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
        fill.addColorStop(0, grey(tone, alpha));
        fill.addColorStop(1, grey(tone, 0));
        ctx.fillStyle = fill;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      });
    }
  }

  const WALLS = {
    brick: {
      metres: 0.9, roughness: 0.92, bump: 0.012,
      draw(ctx, size, random) {
        ctx.fillStyle = '#C9C0B4';
        ctx.fillRect(0, 0, size, size);
        const w = size / 4;
        const h = size / 12;
        for (let row = 0; row < 12; row++) {
          for (let column = 0; column < 4; column++) {
            const x = column * w + (row % 2 ? w / 2 : 0);
            ctx.fillStyle = `hsl(${12 + random() * 8},${40 + random() * 14}%,${38 + random() * 14}%)`;
            [0, -size].forEach((dx) => ctx.fillRect(x + dx + 3, row * h + 3, w - 6, h - 6));
          }
        }
        speckle(ctx, size, size, random, 0.03, 60, 220, 0.12);
      },
    },
    concrete: {
      metres: 2.2, roughness: 0.9, bump: 0.002,
      draw(ctx, size, random) {
        ctx.fillStyle = grey(196);
        ctx.fillRect(0, 0, size, size);
        blotches(ctx, size, random, 40, 0.13);
        speckle(ctx, size, size, random, 0.03, 130, 235, 0.2);
      },
    },
    marble: {
      metres: 1.8, roughness: 0.18, env: 0.6,
      draw(ctx, size, random) {
        ctx.fillStyle = grey(246);
        ctx.fillRect(0, 0, size, size);
        blotches(ctx, size, random, 14, 0.08);
        for (let i = 0; i < 9; i++) {
          const seed = `vein${i}`;
          wrapped(ctx, size, () => veins(ctx, size, size, seededRandom(seed), 1));
        }
      },
    },
    wood: {
      metres: 1.2, roughness: 0.6,
      draw(ctx, size, random) {
        const board = size / 8;
        for (let i = 0; i < 8; i++) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(i * board + 1, 0, board - 2, size);
          ctx.clip();
          ctx.fillStyle = `hsl(${27 + random() * 5},${40 + random() * 8}%,${52 + random() * 10}%)`;
          ctx.fillRect(i * board, 0, board, size);
          for (let j = 0; j < 14; j++) {
            const x = (i + random()) * board;
            const phase = random() * Math.PI * 2;
            ctx.strokeStyle = `rgba(80,45,20,${0.08 + random() * 0.2})`;
            ctx.lineWidth = 0.6 + random() * 1.6;
            ctx.beginPath();
            for (let y = 0; y <= size; y += 16) {
              ctx.lineTo(x + Math.sin((y / size) * Math.PI * 2 + phase) * 3, y);
            }
            ctx.stroke();
          }
          ctx.restore();
          ctx.fillStyle = 'rgba(50,28,12,0.75)';
          ctx.fillRect(i * board - 1, 0, 2, size);
        }
      },
    },
    stone: {
      metres: 1.6, roughness: 0.92, bump: 0.014,
      draw(ctx, size, random) {
        ctx.fillStyle = grey(118);
        ctx.fillRect(0, 0, size, size);
        const rows = [0, 0.16, 0.3, 0.48, 0.6, 0.78, 1];
        for (let row = 0; row < rows.length - 1; row++) {
          const y = rows[row] * size;
          const h = (rows[row + 1] - rows[row]) * size;
          const start = random() * size * 0.3;
          let x = 0;
          while (x < size) {
            let w = size * (0.16 + random() * 0.2);
            if (size - x - w < size * 0.12) w = size - x;
            const tone = 165 + random() * 65;
            ctx.fillStyle = `rgb(${tone + 6},${tone},${tone - 8})`;
            [0, -size].forEach((dx) => {
              ctx.beginPath();
              ctx.rect(x + start + dx + 2.5, y + 2.5, w - 5, h - 5);
              ctx.fill();
            });
            x += w;
          }
        }
        blotches(ctx, size, random, 30, 0.1);
        speckle(ctx, size, size, random, 0.05, 90, 240, 0.16);
      },
    },
    fabric: {
      metres: 0.5, roughness: 0.96, bump: 0.002,
      draw(ctx, size, random) {
        ctx.fillStyle = grey(226);
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < size; i += 4) {
          ctx.fillStyle = grey(195 + random() * 55, 0.45);
          ctx.fillRect(i, 0, 2, size);
          ctx.fillStyle = grey(195 + random() * 55, 0.45);
          ctx.fillRect(0, i, size, 2);
        }
      },
    },
  };

  const wallCanvases = new Map();

  /** `width` x `height` metres of wall, for plane geometry with 0..1 UVs. */
  function wallMaterial(textureName, color, width, height) {
    const look = WALLS[textureName];
    const material = FurnitureMaterials.createSurface({
      roughness: look ? look.roughness : 0.88,
      metalness: 0,
      env: (look && look.env) || 0.2,
    }, color);
    if (!look) return material;
    if (!wallCanvases.has(textureName)) {
      const canvas = createCanvas(WALL_CANVAS);
      look.draw(canvas.getContext('2d'), WALL_CANVAS, seededRandom(textureName));
      wallCanvases.set(textureName, canvas);
    }
    const map = canvasTexture(wallCanvases.get(textureName), look.metres / width, look.metres / height);
    material.map = map;
    if (look.bump) {
      material.bumpMap = map;
      material.bumpScale = look.bump;
    }
    material.addEventListener('dispose', () => map.dispose());
    return material;
  }

  global.RoomSurfaces = { floorMaterial, wallMaterial };
})(typeof window !== 'undefined' ? window : global);
