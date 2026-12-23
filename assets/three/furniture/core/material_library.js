/* global THREE, FurnitureModelKit */
/**
 * Physically based materials for furniture: colour-correct finishes, procedural
 * grain/weave textures and a small studio environment for reflections.
 */
(function (global) {
  'use strict';

  /** Scene lights sum to roughly 3x white, so albedo is reduced to match. */
  const ALBEDO_SCALE = 0.42;
  const TEXTURE_SIZE = 256;
  /** Edge length in metres covered by one repeat of an uploaded texture. */
  const UPLOADED_TEXTURE_METRES = 1;

  const FINISHES = {
    wood: { roughness: 0.55, metalness: 0, env: 0.45, texture: 'wood' },
    fabric: { roughness: 0.95, metalness: 0, env: 0.25, texture: 'fabric', bump: 0.004 },
    leather: { roughness: 0.42, metalness: 0, env: 0.6, texture: 'leather', bump: 0.003 },
    paint: { roughness: 0.5, metalness: 0, env: 0.4 },
    gloss: { roughness: 0.14, metalness: 0, env: 0.8 },
    ceramic: { roughness: 0.12, metalness: 0, env: 0.7 },
    clay: { roughness: 0.88, metalness: 0, env: 0.3, texture: 'speckle' },
    plastic: { roughness: 0.42, metalness: 0, env: 0.4 },
    rubber: { roughness: 0.9, metalness: 0, env: 0.2 },
    metal: { roughness: 0.3, metalness: 1, env: 1.5, albedo: 0.8 },
    marble: { roughness: 0.2, metalness: 0, env: 0.6, texture: 'marble' },
    leaf: { roughness: 0.6, metalness: 0, env: 0.35, doubleSided: true },
  };

  const PRESET_FINISHES = {
    wood: ['wood'],
    whiteMatte: ['paint', '#F5F5F5'],
    glossy: ['gloss'],
    metallic: ['metal'],
    stainlessSteel: ['metal', '#C3C8CC'],
    black: ['gloss', '#1C1C1E'],
    white: ['gloss', '#FAFAFA'],
  };

  // ---------------------------------------------------------------------------
  // Procedural textures (grey-scale, multiplied by the finish colour)
  // ---------------------------------------------------------------------------

  function grey(value, alpha) {
    const v = Math.round(value);
    return `rgba(${v},${v},${v},${alpha === undefined ? 1 : alpha})`;
  }

  const TEXTURES = {
    wood: {
      metres: 0.7,
      draw(ctx, size, random) {
        ctx.fillStyle = grey(232);
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 150; i++) {
          const x = random() * size;
          const sway = 2 + random() * 5;
          const phase = random() * Math.PI * 2;
          ctx.strokeStyle = grey(110 + random() * 80, 0.08 + random() * 0.22);
          ctx.lineWidth = 0.5 + random() * 2.2;
          // Drawn at x and x ± size so the pattern tiles.
          [-size, 0, size].forEach((shift) => {
            ctx.beginPath();
            for (let y = 0; y <= size; y += 8) {
              ctx.lineTo(x + shift + Math.sin((y / size) * Math.PI * 2 + phase) * sway, y);
            }
            ctx.stroke();
          });
        }
      },
    },
    fabric: {
      metres: 0.1,
      draw(ctx, size, random) {
        const cell = size / 32;
        for (let y = 0; y < 32; y++) {
          for (let x = 0; x < 32; x++) {
            ctx.fillStyle = grey(((x + y) % 2 ? 244 : 224) + random() * 11);
            ctx.fillRect(x * cell, y * cell, cell, cell);
            ctx.fillStyle = grey(160, 0.3);
            if ((x + y) % 2) ctx.fillRect(x * cell, y * cell, 1, cell);
            else ctx.fillRect(x * cell, y * cell, cell, 1);
          }
        }
      },
    },
    leather: {
      metres: 0.25,
      draw(ctx, size, random) {
        ctx.fillStyle = grey(240);
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 1400; i++) {
          ctx.strokeStyle = grey(170 + random() * 50, 0.35);
          ctx.beginPath();
          ctx.arc(random() * size, random() * size, 2 + random() * 4, 0, Math.PI * (0.6 + random()));
          ctx.stroke();
        }
      },
    },
    speckle: {
      metres: 0.4,
      draw(ctx, size, random) {
        ctx.fillStyle = grey(240);
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 2600; i++) {
          ctx.fillStyle = grey(180 + random() * 75, 0.4);
          ctx.fillRect(random() * size, random() * size, 1.5, 1.5);
        }
      },
    },
    marble: {
      metres: 1.1,
      draw(ctx, size, random) {
        ctx.fillStyle = grey(248);
        ctx.fillRect(0, 0, size, size);
        for (let i = 0; i < 16; i++) {
          let x = random() * size;
          let y = random() * size;
          ctx.strokeStyle = grey(140 + random() * 50, 0.15 + random() * 0.25);
          ctx.lineWidth = 0.5 + random() * 2;
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (let j = 0; j < 12; j++) {
            x += 8 + random() * 16;
            y += (random() - 0.4) * 26;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      },
    },
  };

  const textures = new Map();

  function proceduralTexture(name) {
    if (textures.has(name)) return textures.get(name);
    const spec = TEXTURES[name];
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = TEXTURE_SIZE;
    spec.draw(canvas.getContext('2d'), TEXTURE_SIZE, FurnitureModelKit.seededRandom(name));
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1 / spec.metres, 1 / spec.metres);
    texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 4;
    textures.set(name, texture);
    return texture;
  }

  // ---------------------------------------------------------------------------
  // Reflections
  // ---------------------------------------------------------------------------

  let environment = null;

  /** Bakes a neutral studio with softboxes; used by furniture materials only. */
  function initEnvironment(webglRenderer) {
    if (environment) return;
    const studio = new THREE.Scene();
    const panel = (width, height, depth, level, position) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(level, level, level), side: THREE.DoubleSide })
      );
      mesh.position.set(...position);
      studio.add(mesh);
    };
    panel(20, 10, 20, 0.32, [0, 4, 0]);
    panel(20, 0.1, 20, 0.16, [0, -0.9, 0]);
    panel(7, 0.1, 3, 4, [0, 8.5, 3]);
    panel(7, 0.1, 3, 3, [0, 8.5, -4]);
    panel(0.1, 4, 8, 1.6, [-9.5, 4, 0]);
    panel(0.1, 4, 5, 1.1, [9.5, 4, 2]);
    panel(6, 3, 0.1, 1.2, [2, 4, 9.5]);
    const generator = new THREE.PMREMGenerator(webglRenderer);
    environment = generator.fromScene(studio, 0.03).texture;
    generator.dispose();
    studio.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.material.dispose();
    });
  }

  // ---------------------------------------------------------------------------
  // Materials
  // ---------------------------------------------------------------------------

  /** Shared between items of one scene; cleared when the scene is rebuilt. */
  const cache = new Map();

  function cached(key, create) {
    if (!cache.has(key)) cache.set(key, create());
    return cache.get(key);
  }

  function albedo(hex, scale) {
    return new THREE.Color(hex).convertSRGBToLinear().multiplyScalar(scale);
  }

  function createFinish(finish, hex) {
    const material = new THREE.MeshStandardMaterial({
      color: albedo(hex, finish.albedo || ALBEDO_SCALE),
      roughness: finish.roughness,
      metalness: finish.metalness,
      envMap: environment,
      envMapIntensity: finish.env,
      side: finish.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    });
    if (finish.texture) material.map = proceduralTexture(finish.texture);
    if (finish.bump) {
      material.bumpMap = material.map;
      material.bumpScale = finish.bump;
    }
    return material;
  }

  /** Materials for one furniture item. */
  class MaterialPalette {
    /**
     * @param {{color: string, materialPreset: ?string, textureUrl: ?string,
     *   premium: boolean, loadTexture: function(string, function)}} source
     */
    constructor(source) {
      this._source = source;
    }

    /** Named finish (see FINISHES) in an explicit colour. */
    finish(name, hex) {
      return cached(`${name}|${hex}`, () => createFinish(FINISHES[name], hex));
    }

    /** Finish in the colour, or with the texture, the user picked. */
    primary(name) {
      const { color, textureUrl, loadTexture } = this._source;
      if (!textureUrl) return this.finish(name, color);
      return cached(`${name}|${textureUrl}`, () => {
        const material = createFinish(Object.assign({}, FINISHES[name], { texture: null, bump: 0 }), '#FFFFFF');
        loadTexture(textureUrl, 1 / UPLOADED_TEXTURE_METRES, (texture) => {
          if (!texture) return;
          material.map = texture;
          material.needsUpdate = true;
        });
        return material;
      });
    }

    /** Finish chosen through the item's material preset dropdown. */
    preset() {
      const [name, hex] = PRESET_FINISHES[this._source.materialPreset] || PRESET_FINISHES.wood;
      if (this._source.textureUrl || !hex) return this.primary(name);
      return this.finish(name, hex);
    }

    /** User colour made lighter (> 0) or darker (< 0). */
    shade(name, amount) {
      const color = new THREE.Color(this._source.color);
      color.lerp(new THREE.Color(amount > 0 ? 0xffffff : 0x000000), Math.abs(amount));
      return this.finish(name, `#${color.getHexString()}`);
    }

    /** Handles, taps and feet: brass on premium items, brushed steel otherwise. */
    hardware() {
      return this.finish('metal', this._source.premium ? '#C9A45C' : '#BFC4C8');
    }

    chrome() {
      return cached('chrome', () => createFinish({ roughness: 0.08, metalness: 1, env: 1.7, albedo: 0.9 }, '#E6E9EC'));
    }

    mirror() {
      return cached('mirror', () => createFinish({ roughness: 0.02, metalness: 1, env: 1.9, albedo: 0.95 }, '#EEF3F6'));
    }

    glass(hex, opacity) {
      return cached(`glass|${hex}|${opacity}`, () => {
        const material = createFinish({ roughness: 0.04, metalness: 0, env: 1.6 }, hex);
        material.transparent = true;
        material.shadowSide = THREE.DoubleSide;
        material.opacity = opacity;
        material.depthWrite = false;
        return material;
      });
    }

    glow(hex, intensity) {
      return cached(`glow|${hex}|${intensity}`, () => {
        const material = createFinish(FINISHES.plastic, hex);
        material.emissive = new THREE.Color(hex).convertSRGBToLinear();
        material.emissiveIntensity = intensity;
        return material;
      });
    }

    /** Curtain cloth, seen from both sides. */
    drape(hex) {
      return cached(`drape|${hex}`, () => createFinish(
        Object.assign({}, FINISHES.fabric, { bump: 0, doubleSided: true }), hex
      ));
    }

    /** Clear-coated automotive paint honouring the finish preset. */
    carPaint() {
      const { color, materialPreset, textureUrl } = this._source;
      if (textureUrl) return this.primary('gloss');
      const looks = {
        metallic: { roughness: 0.3, metalness: 0.75, clearcoat: 1 },
        whiteMatte: { hex: '#ECECEC', roughness: 0.7, metalness: 0, clearcoat: 0 },
        white: { hex: '#F7F7F7', roughness: 0.4, metalness: 0, clearcoat: 1 },
        black: { hex: '#111214', roughness: 0.35, metalness: 0.3, clearcoat: 1 },
      };
      const look = looks[materialPreset] || { roughness: 0.4, metalness: 0.25, clearcoat: 1 };
      const hex = look.hex || color;
      return cached(`car|${hex}|${materialPreset}`, () => new THREE.MeshPhysicalMaterial({
        color: albedo(hex, 0.28 + look.metalness * 0.35),
        roughness: look.roughness,
        metalness: look.metalness,
        clearcoat: look.clearcoat,
        clearcoatRoughness: 0.06,
        envMap: environment,
        envMapIntensity: 0.85,
        // Body panels are single-sided shells; both sides must block light.
        shadowSide: THREE.DoubleSide,
      }));
    }
  }

  /** Neutral grain texture whose UVs already run 0..1 over the part. */
  function stretchedTexture(name, repeatX, repeatY) {
    const texture = proceduralTexture(name).clone();
    texture.repeat.set(repeatX, repeatY);
    texture.needsUpdate = true;
    return texture;
  }

  global.FurnitureMaterials = {
    initEnvironment,
    /** Uncached material from `{ roughness, metalness, env }`; the caller disposes it. */
    createSurface: createFinish,
    stretchedTexture,
    createPalette: (source) => new MaterialPalette(source),
    /** Drops the per-scene cache; textures and reflections are kept. */
    reset() {
      cache.forEach((material) => material.dispose());
      cache.clear();
    },
  };
})(typeof window !== 'undefined' ? window : global);
