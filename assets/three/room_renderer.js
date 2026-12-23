/* global THREE, RoomRenderer, FurnitureRegistry, FurnitureMaterials, RoomSurfaces, WallFixtures */
(function () {
  'use strict';

  const FT = 0.3048;
  const textureCache = new Map();
  /** Each shadow map takes a texture unit; phones often have only 16. */
  const MAX_SHADOW_LAMPS = 2;
  const LIGHT_TEMPERATURES = {
    warmWhite: '#FFE3BC',
    neutralWhite: '#FFF6EA',
    coolWhite: '#DCEBFF',
  };

  function loadTexture(url, repeatX, repeatY, callback, clamp) {
    if (!url) { callback(null); return; }
    const useClamp = clamp === true;
    const key = url + '_' + repeatX + '_' + repeatY + '_' + (useClamp ? 'clamp' : 'repeat');
    if (textureCache.has(key)) { callback(textureCache.get(key)); return; }

    const loader = new THREE.TextureLoader();
    loader.load(url, (tex) => {
      if (useClamp) {
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
      } else {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
      }
      tex.repeat.set(repeatX, repeatY);
      tex.encoding = THREE.sRGBEncoding;
      textureCache.set(key, tex);
      callback(tex);
    }, undefined, () => callback(null));
  }

  class RoomRenderer {
    constructor() {
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x1a1a2e);
      this.scene.fog = new THREE.Fog(0x1a1a2e, 30, 80);

      this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
      this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      if (THREE.ACESFilmicToneMapping !== undefined) {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.1;
      }
      document.body.appendChild(this.renderer.domElement);
      FurnitureMaterials.initEnvironment(this.renderer);

      this.roomGroup = new THREE.Group();
      this.scene.add(this.roomGroup);

      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.08;
      this.controls.maxPolarAngle = Math.PI * 0.95;
      this.controls.minDistance = 2;
      this.controls.maxDistance = 60;

      this.lights = [];
      this.fanRotors = [];
      this.wallItems = [];
      this._materialCache = new Map();
      this._cachedMaterials = new Set();
      this.isApartmentMode = false;
      this.cameraMode = 'orbit';
      this.walkthrough = typeof WalkthroughController !== 'undefined'
        ? new WalkthroughController(this)
        : null;
      this.walkVelocity = new THREE.Vector3();
      this.walkKeys = { forward: false, backward: false, left: false, right: false };
      this.clock = new THREE.Clock();
      this.config = null;
      this.roomSize = { w: 0, l: 0, h: 0 };
      this._apartmentPremium = false;

      this._bindEvents();
      this._animate();
      this._hideLoading();
    }

    _hideLoading() {
      const el = document.getElementById('loading');
      if (el) el.classList.add('hidden');
    }

    _bindEvents() {
      window.addEventListener('resize', () => this._onResize());
      this._onResize();
    }

    _onResize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    _clearRoom() {
      while (this.roomGroup.children.length) {
        const child = this.roomGroup.children[0];
        this.roomGroup.remove(child);
        child.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => {
              if (!this._cachedMaterials.has(m)) m.dispose();
            });
          }
        });
      }
      this.lights.forEach((light) => {
        this.scene.remove(light);
        if (light.shadow) light.shadow.dispose();
      });
      this.lights = [];
      this.fanRotors = [];
      this.wallItems = [];
    }

    _applyPerformanceSettings() {
      const apartment = this.config && this.config.mode === 'apartment';
      this.isApartmentMode = apartment;
      this.renderer.shadowMap.enabled = !apartment;
      this.renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, apartment ? 1.5 : 2)
      );
    }

    updateScene(jsonStr) {
      try {
        this.config = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
        this._cachedMaterials.forEach((m) => m.dispose());
        this._cachedMaterials.clear();
        this._materialCache.clear();
        FurnitureMaterials.reset();
        textureCache.forEach((texture) => texture.dispose());
        textureCache.clear();
        this._clearRoom();
        this._apartmentPremium = false;
        this._applyPerformanceSettings();
        if (this.config.mode === 'apartment') {
          this._buildApartment();
        } else {
          this._buildRoom();
        }
        this._applyCameraMode(this.cameraMode);
        if (this.walkthrough) {
          this.walkthrough.rebuildCollision();
          if (this.cameraMode === 'walkthrough') {
            this.walkthrough.repositionAtStart();
          }
        }
        requestAnimationFrame(() => {
          this._onResize();
          this._applyCameraMode(this.cameraMode);
        });
        this._updateWallVisibility();
        this._notifyReady();
      } catch (e) {
        console.error('Scene update error:', e);
      }
    }

    setCameraMode(mode) {
      const previousMode = this.cameraMode;
      this.cameraMode = mode;

      if (mode === 'walkthrough' && this.walkthrough) {
        if (previousMode !== 'walkthrough') {
          this.walkthrough.enter(previousMode);
        } else {
          this.walkthrough.repositionAtStart();
        }
        return;
      }

      if (previousMode === 'walkthrough' && this.walkthrough) {
        this.walkthrough.exit(mode);
        return;
      }

      this._applyCameraMode(mode);
    }

    setWalkInput(key, active) {
      if (this.walkthrough && this.cameraMode === 'walkthrough') {
        this.walkthrough.setWalkInput(key, active);
        return;
      }
      if (this.walkKeys.hasOwnProperty(key)) {
        this.walkKeys[key] = active;
      }
    }

    setWalkInputs(inputs) {
      if (this.walkthrough && this.cameraMode === 'walkthrough') {
        this.walkthrough.setWalkInputs(inputs);
      }
    }

    setWalkRunActive(active) {
      if (this.walkthrough) this.walkthrough.setRunActive(!!active);
    }

    getWalkthroughHeading() {
      return this.walkthrough ? this.walkthrough.getHeadingDegrees() : 0;
    }

    setWalkthroughSettings(settings) {
      if (this.walkthrough) this.walkthrough.setSettings(settings);
    }

    _orbitZoom(scale) {
      if (!this.controls.enabled) return;
      const offset = new THREE.Vector3();
      offset.copy(this.camera.position).sub(this.controls.target);
      let distance = offset.length();
      if (distance === 0) return;
      distance = THREE.MathUtils.clamp(
        distance * scale,
        this.controls.minDistance,
        this.controls.maxDistance
      );
      offset.setLength(distance);
      this.camera.position.copy(this.controls.target).add(offset);
      this.controls.update();
      this._updateWallVisibility();
    }

    orbitZoomIn() {
      this._orbitZoom(0.82);
    }

    orbitZoomOut() {
      this._orbitZoom(1.22);
    }

    captureScreenshot() {
      this.renderer.render(this.scene, this.camera);
      return this.renderer.domElement.toDataURL('image/png');
    }

    captureExportViews() {
      const previousMode = this.cameraMode || 'orbit';
      const captureMode = (mode) => {
        this.setCameraMode(mode);
        this.renderer.render(this.scene, this.camera);
        return this.renderer.domElement.toDataURL('image/png');
      };

      const views = {
        front: captureMode('front'),
        top: captureMode('top'),
      };

      this.setCameraMode(previousMode);
      return JSON.stringify(views);
    }

    _notifyReady() {
      if (window.flutter_inappwebview) {
        window.flutter_inappwebview.callHandler('onSceneReady');
      }
    }

    _computeOrbitFitDistance(w, l, h) {
      const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
      const aspect = this.camera.aspect > 0 ? this.camera.aspect : 1;
      const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect);
      const padding = this.isApartmentMode ? 1.65 : 1.55;

      const distVert = (h / 2) / Math.tan(vFovRad / 2);
      const distHoriz = (Math.max(w, l) / 2) / Math.tan(hFovRad / 2);
      const cornerDist = Math.sqrt(w * w + l * l + h * h) / 2;
      return Math.max(distVert, distHoriz, cornerDist) * padding;
    }

    _applyOrbitCamera(w, l, h) {
      const targetY = h * 0.38;
      const target = new THREE.Vector3(0, targetY, 0);
      const distance = this._computeOrbitFitDistance(w, l, h);

      // Elevated orbit, slightly to one side, looking in through the wall with
      // fewer items on it (those are hidden from outside). Front-right if equal.
      const count = (wall) => ['doors', 'windows', 'curtains', 'acUnits', 'wallTvUnits']
        .reduce((sum, key) => sum + (this.config[key] || []).filter((item) => item.wall === wall).length, 0);
      const dir = new THREE.Vector3(
        count('right') > count('left') ? -0.32 : 0.32,
        0.3,
        count('front') > count('back') ? 1 : -1
      ).normalize();
      this.camera.position.copy(target).addScaledVector(dir, distance);
      this.camera.lookAt(target);
      this.controls.target.copy(target);
    }

    _applyCameraMode(mode) {
      if (!this.config) return;

      const w = this.roomSize.w || this._configWidthMeters();
      const l = this.roomSize.l || this._configLengthMeters();
      const h = this.roomSize.h || this._configHeightMeters();
      const cx = 0;
      const cz = 0;
      const eyeY = h * 0.4;

      this.controls.enabled = mode === 'orbit' || mode === 'isometric';
      if (mode === 'walkthrough') return;
      this.controls.minDistance = Math.min(w, l) * 0.25;
      this.controls.maxDistance = Math.max(w, l) * 4;

      switch (mode) {
        case 'top':
          this.camera.position.set(cx, h * 2.8, cz);
          this.camera.lookAt(cx, 0, cz);
          this.controls.target.set(cx, 0, cz);
          break;
        case 'front':
          this.camera.position.set(cx, eyeY, -l * 1.35);
          this.camera.lookAt(cx, eyeY * 0.8, cz);
          this.controls.target.set(cx, eyeY * 0.8, cz);
          break;
        case 'side':
          this.camera.position.set(w * 1.35, eyeY, cz);
          this.camera.lookAt(cx, eyeY * 0.8, cz);
          this.controls.target.set(cx, eyeY * 0.8, cz);
          break;
        case 'isometric':
          this.camera.position.set(w * 0.85, h * 1.25, l * 0.85);
          this.camera.lookAt(cx, h * 0.3, cz);
          this.controls.target.set(cx, h * 0.3, cz);
          break;
        default:
          this._applyOrbitCamera(w, l, h);
      }
      this.controls.update();
      this._updateWallVisibility();
    }

    _configWidthMeters() {
      if (this.config.mode === 'apartment') {
        return this.config.apartment.width * FT;
      }
      const room = this.config.room || {};
      return (room.effectiveWidth ?? room.width ?? 12) * FT;
    }

    _configLengthMeters() {
      if (this.config.mode === 'apartment') {
        return this.config.apartment.length * FT;
      }
      const room = this.config.room || {};
      return (room.effectiveLength ?? room.length ?? 12) * FT;
    }

    _configHeightMeters() {
      if (this.config.mode === 'apartment') {
        return (this.roomSize.h || 10 * FT);
      }
      const room = this.config.room || {};
      return (room.height ?? 10) * FT;
    }

    /**
     * Walls are single-sided, so a wall seen from outside disappears. Whatever
     * hangs on it has to disappear too, or it would float in front of the room.
     */
    _updateWallVisibility() {
      const camera = new THREE.Vector3();
      let room = null;
      this.wallItems.forEach((item) => {
        if (item.room !== room) {
          room = item.room;
          room.updateWorldMatrix(true, false);
          room.worldToLocal(camera.copy(this.camera.position));
        }
        const { x, z, normalX, normalZ } = item.anchor;
        item.object.visible = (camera.x - x) * normalX + (camera.z - z) * normalZ > 0;
      });
    }

    _resolveTextureUrl(inlineUrl, texturePath) {
      if (inlineUrl) return inlineUrl;
      const shared = this.config && this.config.sharedTextures;
      if (shared && texturePath && shared[texturePath]) return shared[texturePath];
      return null;
    }

    _isPremiumFurniture() {
      return !!(this._apartmentPremium || (this.config && this.config.premiumFurniture));
    }

    _cloneMaterial(mat) {
      if (!mat || !mat.clone) return mat;
      const c = mat.clone();
      if (mat.map) c.map = mat.map;
      if (mat.normalMap) c.normalMap = mat.normalMap;
      if (mat.roughnessMap) c.roughnessMap = mat.roughnessMap;
      if (mat.metalnessMap) c.metalnessMap = mat.metalnessMap;
      if (mat.aoMap) c.aoMap = mat.aoMap;
      if (mat.emissiveMap) c.emissiveMap = mat.emissiveMap;
      return c;
    }

    /** Soft daylight fill; the room's own lamps are added on top. */
    _addSceneLights(w, l, h) {
      const add = (light) => {
        this.scene.add(light);
        this.lights.push(light);
      };
      add(new THREE.AmbientLight(0xffffff, 0.45));
      add(new THREE.HemisphereLight(0xf4f8ff, 0xd9cbb8, 1.05));

      // Nearly overhead, so items on the walls do not throw long shadows.
      const sun = new THREE.DirectionalLight(0xfff4e4, 1.0);
      const reach = Math.hypot(w, l) / 2 + 0.5;
      sun.position.set(reach * 0.35, h + reach * 1.6, reach * 0.25);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.bias = -0.0002;
      sun.shadow.normalBias = 0.02;
      sun.shadow.radius = 4;
      Object.assign(sun.shadow.camera, {
        left: -reach, right: reach, top: reach, bottom: -reach,
        near: 0.1, far: h + reach * 3.5,
      });
      add(sun);
    }

    _buildRoomContents(cfg, targetGroup, opts = {}) {
      const savedGroup = this.roomGroup;
      const savedConfig = this.config;
      const lightweight = opts.lightweight || false;
      const premiumFurniture = opts.premiumFurniture === true ||
        cfg.premiumFurniture === true ||
        this._apartmentPremium;

      const sharedTextures = (savedConfig && savedConfig.sharedTextures) ||
        cfg.sharedTextures ||
        null;

      this.roomGroup = targetGroup;
      this.config = Object.assign({}, cfg, {
        premiumFurniture: premiumFurniture,
        sharedTextures: sharedTextures,
      });

      const layout = this._resolveRoomLayout(cfg);
      const { w, l, h } = layout;

      if (layout.polygon) {
        this._buildFloor(layout.polygon, cfg.floor);
        if (!lightweight) this._buildPolygonCeiling(layout.polygon, h, cfg.ceiling);
        if (this._shouldUseRectangularWalls(layout)) {
          this._buildWalls(w, l, h, cfg, layout);
        } else {
          this._buildPolygonWalls(layout, h, cfg);
        }
      } else {
        this._buildFloor(this._layoutOutline(layout), cfg.floor);
        if (!lightweight) this._buildCeiling(w, l, h, cfg.ceiling);
        this._buildWalls(w, l, h, cfg, layout);
      }

      if (this.config.showWallDimensionLabels !== false) {
        this._buildWallLabels(layout, h);
      }
      this._buildDoors(cfg.doors, layout);
      this._buildWindows(cfg.windows, layout);
      this._buildCurtains(cfg.curtains || [], layout);
      this._buildAcUnits(cfg.acUnits || [], layout);
      this._buildWallTvUnits(cfg.wallTvUnits || [], layout);
      this._buildCupboards(cfg.cupboards, w, l);
      this._buildStairs(cfg.stairs || [], w, l);
      this._buildFurniture(cfg.furniture, w, l);
      if (!lightweight) {
        this._buildLights(cfg.lights || [], layout, this._ceilingHeight(layout, cfg.ceiling));
        this._buildFans(cfg.fans || [], w, l, h);
      } else {
        this._buildFans(cfg.fans || [], w, l, h, { animate: false });
      }

      if (lightweight) {
        targetGroup.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = false;
            obj.receiveShadow = false;
          }
        });
      }

      this.roomGroup = savedGroup;
      this.config = savedConfig;

      return { w, l, h };
    }

    _resolveRoomLayout(cfg) {
      const room = cfg.room;
      const h = room.height * FT;
      const wallLengths = room.wallLengths || {
        front: room.width,
        back: room.width,
        left: room.length,
        right: room.length,
      };
      const w = (room.effectiveWidth ?? room.width) * FT;
      const l = (room.effectiveLength ?? room.length) * FT;
      let polygon = null;
      const rawPolygon = (room.floorPolygon && room.floorPolygon.length >= 3)
        ? room.floorPolygon
        : (room.polygonVertices && room.polygonVertices.length >= 3
          ? room.polygonVertices
          : null);
      if (rawPolygon &&
          (room.shapeMode === 'polygon' || room.useCustomWallLengths)) {
        polygon = this._preparePolygon(rawPolygon);
      }
      return {
        w, l, h, wallLengths, polygon,
        useCustom: !!room.useCustomWallLengths,
        shapeMode: room.shapeMode || 'rectangular',
      };
    }

    /** Quadrilateral floor edges: FL→FR front, FR→BR right, BR→BL back, BL→FL left. */
    _quadEdgeWallId(edgeIndex) {
      return ['front', 'right', 'back', 'left'][edgeIndex];
    }

    _usesQuadWallIdMapping(cfg, layout) {
      const poly = layout.polygon;
      if (!poly || poly.length !== 4) return false;
      if (layout.shapeMode === 'polygon') return false;
      return !!(layout.useCustom || (cfg.room && cfg.room.useCustomWallLengths));
    }

    _wallCfgForPolygonEdge(cfg, edgeIndex, layout) {
      if (this._usesQuadWallIdMapping(cfg, layout)) {
        const wallId = this._quadEdgeWallId(edgeIndex);
        return cfg.walls.find(w => w.id === wallId)
          || cfg.walls.find(w => w.wallIndex === edgeIndex)
          || cfg.walls[edgeIndex]
          || cfg.walls[0];
      }
      return cfg.walls[edgeIndex]
        || cfg.walls.find(w => w.wallIndex === edgeIndex)
        || cfg.walls[0];
    }

    _polygonWallMeshId(wallCfg, edgeIndex, layout, cfg) {
      const roomCfg = cfg || this.config;
      if (this._usesQuadWallIdMapping(roomCfg, layout) && wallCfg && wallCfg.id) {
        return wallCfg.id;
      }
      const idx = wallCfg && wallCfg.wallIndex != null ? wallCfg.wallIndex : edgeIndex;
      return `wall_${idx}`;
    }

    _shouldUseRectangularWalls(layout) {
      if (!layout.polygon || layout.polygon.length !== 4) return false;
      if (layout.shapeMode === 'polygon') return false;
      if (!layout.useCustom) return false;
      const wl = layout.wallLengths || {};
      const front = wl.front || 0;
      const back = wl.back || 0;
      const left = wl.left || 0;
      const right = wl.right || 0;
      return Math.abs(front - back) < 0.05 && Math.abs(left - right) < 0.05;
    }

    /** Match Flutter normalizedPolygonVertices: min-corner origin, then bbox center at world origin. */
    _preparePolygon(rawPoints) {
      const pts = rawPoints.map(p => ({
        x: Number(p.x) * FT,
        z: Number(p.y != null ? p.y : p.z) * FT,
      }));
      let minX = Infinity;
      let minZ = Infinity;
      let maxX = -Infinity;
      let maxZ = -Infinity;
      pts.forEach((p) => {
        minX = Math.min(minX, p.x);
        minZ = Math.min(minZ, p.z);
        maxX = Math.max(maxX, p.x);
        maxZ = Math.max(maxZ, p.z);
      });
      // `edge` is the wall index in the design; it survives a change of winding.
      let poly = pts.map((p, edge) => ({
        x: p.x - minX - (maxX - minX) / 2,
        z: p.z - minZ - (maxZ - minZ) / 2,
        edge,
      }));
      let area = 0;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        area += a.x * b.z - b.x * a.z;
      }
      if (area < 0) {
        const n = poly.length;
        poly = poly.slice().reverse().map((p, i) => ({
          x: p.x, z: p.z, edge: (2 * n - 2 - i) % n, reversed: true,
        }));
      }
      return poly;
    }

    _polygonShape(polygon, flipZ) {
      const shape = new THREE.Shape();
      const shapeY = (p) => (flipZ ? -p.z : p.z);
      shape.moveTo(polygon[0].x, shapeY(polygon[0]));
      for (let i = 1; i < polygon.length; i++) {
        shape.lineTo(polygon[i].x, shapeY(polygon[i]));
      }
      return shape;
    }

    /** Floor outline, wound front-left, front-right, back-right, back-left. */
    _layoutOutline(layout) {
      if (layout.polygon) return layout.polygon;
      const x = layout.w / 2;
      const z = layout.l / 2;
      return [{ x: -x, z: -z }, { x, z: -z }, { x, z }, { x: -x, z }];
    }

    _buildFloor(outline, floor) {
      // rotateX(-PI/2) mirrors Z; negate shape Y so footprint matches ceiling and walls.
      const geo = new THREE.ShapeGeometry(this._polygonShape(outline, true));
      geo.rotateX(-Math.PI / 2);
      // UVs in metres from the front-left corner, so tiling starts at the walls.
      const minX = Math.min(...outline.map((p) => p.x));
      const minZ = Math.min(...outline.map((p) => p.z));
      const position = geo.attributes.position;
      for (let i = 0; i < position.count; i++) {
        geo.attributes.uv.setXY(i, position.getX(i) - minX, position.getZ(i) - minZ);
      }
      const mat = RoomSurfaces.floorMaterial(
        floor,
        this._resolveTextureUrl(floor.textureDataUrl, floor.texturePath),
        (url, onLoad) => loadTexture(url, 1, 1, onLoad)
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      this.roomGroup.add(mesh);
    }

    _buildPolygonCeiling(polygon, h, ceiling) {
      const shape = this._polygonShape(polygon, false);
      const geo = new THREE.ShapeGeometry(shape);
      geo.rotateX(Math.PI / 2);
      const matProps = this._ceilingMaterialProps(ceiling.material);
      const ceilingTex = this._resolveTextureUrl(ceiling.textureDataUrl, ceiling.texturePath);
      const mat = this._makeMaterial(
        ceilingTex ? '#FFFFFF' : ceiling.color, matProps.roughness, matProps.metalness,
        ceilingTex, null, 2, 2
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = h;
      this.roomGroup.add(mesh);
    }

    _buildPolygonWalls(layout, h, cfg) {
      const poly = layout.polygon;
      for (let i = 0; i < poly.length; i++) {
        try {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len = Math.sqrt(dx * dx + dz * dz);
        if (len < 0.001) continue;
        let wallCfg = this._wallCfgForPolygonEdge(cfg, a.edge, layout);
        if (!wallCfg) continue;
        if (a.reversed && wallCfg.visibleAlign !== 'center') {
          wallCfg = Object.assign({}, wallCfg, {
            visibleAlign: wallCfg.visibleAlign === 'end' ? 'start' : 'end',
          });
        }
        const id = this._polygonWallMeshId(wallCfg, a.edge, layout, cfg);
        const procType = wallCfg.surfaceType === 'texture' ? wallCfg.texture : null;
        const texUrl = wallCfg.surfaceType === 'wallpaper'
          ? this._resolveTextureUrl(wallCfg.textureDataUrl, wallCfg.wallpaperPath)
          : null;
        const sizeXFt = len / FT;
        const sizeYFt = h / FT;
        const mat = this._wallMaterial(wallCfg, texUrl, procType, sizeXFt * this._wallVisibility(wallCfg).fraction, sizeYFt);
        const barrierType = wallCfg.barrierType || 'solid';
        let mesh;
        if (barrierType !== 'solid') {
          mesh = this._buildPolygonWallBarrierGroup(
            poly[i], poly[(i + 1) % poly.length], wallCfg, h, id
          );
        } else {
          mesh = this._buildPolygonWallSegment(
            poly[i], poly[(i + 1) % poly.length], wallCfg, h, mat, id
          );
        }
        if (!mesh) continue;
        this.roomGroup.add(mesh);
        } catch (err) {
          console.error('Polygon wall build failed:', i, err);
        }
      }
    }

    _buildWallLabels(layout, h) {
      const wallOrder = [
        { id: 'front', label: 'Front' },
        { id: 'back', label: 'Back' },
        { id: 'left', label: 'Left' },
        { id: 'right', label: 'Right' },
      ];
      wallOrder.forEach(({ id, label }) => {
        const lenFt = layout.wallLengths[id];
        if (!lenFt) return;
        const wallCfg = this.config.walls && this.config.walls.find(w => w.id === id);
        if (wallCfg && this._wallVisibility(wallCfg).fraction <= 0.001) return;
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#1A2421';
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${label}: ${lenFt.toFixed(1)} ft`, 128, 38);
        const tex = new THREE.CanvasTexture(canvas);
        const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), mat);
        const pos = this._wallLabelPosition(id, layout, h);
        mesh.position.set(pos.x, pos.y, pos.z);
        mesh.rotation.y = pos.rotY;
        this.roomGroup.add(mesh);
      });
    }

    _wallLabelPosition(wallId, layout, h) {
      if (layout.polygon) {
        const idx = { front: 0, right: 1, back: 2, left: 3 }[wallId];
        if (idx == null) return { x: 0, y: h * 0.55, z: 0, rotY: 0 };
        const a = layout.polygon[idx];
        const b = layout.polygon[(idx + 1) % layout.polygon.length];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len = Math.sqrt(dx * dx + dz * dz) || 1;
        const inset = 0.35;
        return {
          x: (a.x + b.x) / 2 + (-dz / len) * inset,
          y: h * 0.55,
          z: (a.z + b.z) / 2 + (dx / len) * inset,
          rotY: Math.atan2(-dz, dx),
        };
      }
      const { w, l } = layout;
      switch (wallId) {
        case 'front': return { x: 0, y: h * 0.55, z: -l / 2 + 0.35, rotY: 0 };
        case 'back': return { x: 0, y: h * 0.55, z: l / 2 - 0.35, rotY: Math.PI };
        case 'left': return { x: -w / 2 + 0.35, y: h * 0.55, z: 0, rotY: Math.PI / 2 };
        case 'right': return { x: w / 2 - 0.35, y: h * 0.55, z: 0, rotY: -Math.PI / 2 };
        default: return { x: 0, y: h * 0.55, z: 0, rotY: 0 };
      }
    }

    _buildRoom() {
      const cfg = this.config;
      const layout = this._resolveRoomLayout(cfg);
      this.roomSize = { w: layout.w, l: layout.l, h: layout.h };

      this._addSceneLights(layout.w, layout.l, layout.h);
      this._buildRoomContents(cfg, this.roomGroup);
    }

    _buildApartment() {
      const apt = this.config.apartment;
      const aptW = apt.width * FT;
      const aptL = apt.length * FT;
      let maxH = 3 * FT;

      this._apartmentPremium = !!this.config.premiumFurniture;
      this._addSceneLights(aptW, aptL, maxH);

      const baseMat = this._surface('#E8E0D5', 0.9, 0);
      const base = new THREE.Mesh(new THREE.PlaneGeometry(aptW, aptL), baseMat);
      base.rotation.x = -Math.PI / 2;
      base.position.y = -0.01;
      base.receiveShadow = false;
      this.roomGroup.add(base);

      const gridHelper = new THREE.GridHelper(Math.max(aptW, aptL), 12, 0x888888, 0xcccccc);
      gridHelper.position.y = 0.001;
      this.roomGroup.add(gridHelper);

      const lightweight = this.config.performanceMode !== false;
      const placements = this.config.placements || [];

      placements.forEach((placement, index) => {
        try {
          const cfg = placement.room;
          if (!cfg || !cfg.room) return;

          const subGroup = new THREE.Group();
          subGroup.name = placement.name || ('Room_' + (index + 1));
          const dims = this._buildRoomContents(cfg, subGroup, {
            lightweight: lightweight,
            premiumFurniture: this._apartmentPremium,
          });
          maxH = Math.max(maxH, dims.h);

          const wx = (placement.blueprintX - 0.5) * aptW;
          const wz = (placement.blueprintY - 0.5) * aptL;
          subGroup.position.set(wx, 0, wz);
          subGroup.rotation.y = (placement.rotation || 0) * Math.PI / 180;
          this.roomGroup.add(subGroup);
        } catch (err) {
          console.error('Apartment room build failed for placement', index, placement && placement.name, err);
        }
      });

      this.roomSize = { w: aptW, l: aptL, h: maxH };
    }

    _wallTextureRepeat(wallCfg, sizeXFt, sizeYFt) {
      if (wallCfg.surfaceType === 'wallpaper' &&
          (wallCfg.textureDataUrl || wallCfg.wallpaperPath) &&
          !wallCfg.tileWallpaper) {
        return { repeatX: 1, repeatY: 1, clamp: true };
      }
      return { repeatX: sizeXFt, repeatY: sizeYFt, clamp: false };
    }

    _wallMaterial(wallCfg, textureUrl, textureName, widthFt, heightFt) {
      if (!textureUrl) {
        return RoomSurfaces.wallMaterial(textureName, wallCfg.color, widthFt * FT, heightFt * FT);
      }
      const { repeatX, repeatY, clamp } = this._wallTextureRepeat(wallCfg, widthFt, heightFt);
      return this._makeMaterial(wallCfg.color, 0.85, 0, textureUrl, null, repeatX, repeatY, clamp);
    }

    _wallVisibility(wallCfg) {
      const fraction = wallCfg.visibleFraction != null ? wallCfg.visibleFraction : 1;
      const align = wallCfg.visibleAlign || 'start';
      return {
        fraction: Math.max(0, Math.min(1, fraction)),
        align,
      };
    }

    _buildVisibleWallMesh(wallCfg, fullWidth, fullHeight, id, basePos, baseRot, mat) {
      const { fraction, align } = this._wallVisibility(wallCfg);
      if (fraction <= 0.001) return null;

      const visW = fullWidth * fraction;
      const visH = fullHeight;

      let alongOffset = 0;
      if (align === 'center') alongOffset = (fullWidth - visW) / 2;
      else if (align === 'end') alongOffset = fullWidth - visW;

      const geo = new THREE.PlaneGeometry(visW, visH);
      const mesh = new THREE.Mesh(geo, mat);

      const pos = [basePos[0], basePos[1], basePos[2]];
      switch (id) {
        case 'front':
          pos[0] = basePos[0] - fullWidth / 2 + alongOffset + visW / 2;
          break;
        case 'back':
          pos[0] = basePos[0] + fullWidth / 2 - alongOffset - visW / 2;
          break;
        case 'left':
          pos[2] = basePos[2] - fullWidth / 2 + alongOffset + visW / 2;
          break;
        case 'right':
          pos[2] = basePos[2] + fullWidth / 2 - alongOffset - visW / 2;
          break;
      }

      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.rotation.set(baseRot[0], baseRot[1], baseRot[2]);
      mesh.userData.wallId = id;
      return mesh;
    }

    _wallSegmentAlongOffset(fullWidth, fraction, align) {
      const visW = fullWidth * fraction;
      let alongOffset = 0;
      if (align === 'center') alongOffset = (fullWidth - visW) / 2;
      else if (align === 'end') alongOffset = fullWidth - visW;
      return { visW, alongOffset };
    }

    _populateFenceGroup(group, width, height, color) {
      const woodMat = this._makeMaterial(color, 0.78, 0.08, null, 'wood', 1, 1);
      const postH = height * 0.86;
      const postR = 0.035;
      const spacing = Math.max(0.65, width / Math.max(2, Math.floor(width / 0.75)));
      const count = Math.max(2, Math.round(width / spacing) + 1);
      const step = width / (count - 1);

      for (let i = 0; i < count; i++) {
        const x = -width / 2 + i * step;
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(postR, postR * 1.08, postH, 8),
          woodMat
        );
        post.position.set(x, postH / 2, 0);
        group.add(post);
      }

      [postH * 0.18, postH * 0.52, postH * 0.86].forEach((y) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.045, 0.045), woodMat);
        rail.position.set(0, y, 0);
        group.add(rail);
      });

      for (let i = 0; i < count - 1; i++) {
        const segStart = -width / 2 + i * step;
        const pickets = 3;
        for (let j = 1; j < pickets; j++) {
          const x = segStart + (j / pickets) * step;
          const picket = new THREE.Mesh(
            new THREE.BoxGeometry(0.028, postH * 0.72, 0.022),
            woodMat
          );
          picket.position.set(x, postH * 0.36, 0);
          group.add(picket);
        }
      }
    }

    _populateBalconyRailingGroup(group, width, height, color) {
      const railMat = this._makeMaterial(color, 0.32, 0.55, null, null, 1, 1);
      const railH = Math.min(height * 0.38, 3.5 * FT);
      const baseY = 0.06;
      const spacing = Math.max(0.16, width / Math.max(2, Math.floor(width / 0.18)));
      const count = Math.max(2, Math.round(width / spacing) + 1);
      const step = width / (count - 1);

      const bottomRail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.04, 0.05), railMat);
      bottomRail.position.set(0, baseY, 0);
      group.add(bottomRail);

      const topRail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, 0.09), railMat);
      topRail.position.set(0, baseY + railH, 0);
      group.add(topRail);

      for (let i = 0; i < count; i++) {
        const x = -width / 2 + i * step;
        const bal = new THREE.Mesh(
          new THREE.BoxGeometry(0.022, railH - 0.12, 0.022),
          railMat
        );
        bal.position.set(x, baseY + railH * 0.48, 0);
        group.add(bal);
      }

      [-1, 1].forEach((side) => {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, railH + 0.1, 0.05),
          railMat
        );
        post.position.set(side * width / 2, baseY + railH * 0.48, 0);
        group.add(post);
      });
    }

    _buildWallBarrierGroup(wallCfg, fullWidth, fullHeight, id, basePos, baseRot) {
      const barrierType = wallCfg.barrierType || 'solid';
      if (barrierType === 'solid') return null;

      const { fraction, align } = this._wallVisibility(wallCfg);
      if (fraction <= 0.001) return null;

      const { visW, alongOffset } = this._wallSegmentAlongOffset(fullWidth, fraction, align);
      const group = new THREE.Group();

      if (barrierType === 'fence') {
        this._populateFenceGroup(group, visW, fullHeight, wallCfg.color);
      } else if (barrierType === 'balconyRailing') {
        this._populateBalconyRailingGroup(group, visW, fullHeight, wallCfg.color);
      } else {
        return null;
      }

      const pos = [basePos[0], basePos[1], basePos[2]];
      switch (id) {
        case 'front':
          pos[0] = basePos[0] - fullWidth / 2 + alongOffset + visW / 2;
          break;
        case 'back':
          pos[0] = basePos[0] + fullWidth / 2 - alongOffset - visW / 2;
          break;
        case 'left':
          pos[2] = basePos[2] - fullWidth / 2 + alongOffset + visW / 2;
          break;
        case 'right':
          pos[2] = basePos[2] + fullWidth / 2 - alongOffset - visW / 2;
          break;
      }

      group.position.set(pos[0], 0, pos[2]);
      group.rotation.set(baseRot[0], baseRot[1], baseRot[2]);
      group.userData.wallId = id;
      group.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      return group;
    }

    _buildPolygonWallBarrierGroup(a, b, wallCfg, h, id) {
      const barrierType = wallCfg.barrierType || 'solid';
      if (barrierType === 'solid') return null;

      const { fraction, align } = this._wallVisibility(wallCfg);
      if (fraction <= 0.001) return null;

      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.sqrt(dx * dx + dz * dz);
      if (len < 0.001) return null;

      const visLen = len * fraction;
      const skip = len - visLen;

      let startX = a.x;
      let startZ = a.z;
      if (align === 'center') {
        startX = a.x + (dx * skip / 2) / len;
        startZ = a.z + (dz * skip / 2) / len;
      } else if (align === 'end') {
        startX = a.x + (dx * skip) / len;
        startZ = a.z + (dz * skip) / len;
      }

      const midX = startX + (dx / len) * visLen / 2;
      const midZ = startZ + (dz / len) * visLen / 2;
      const group = new THREE.Group();

      if (barrierType === 'fence') {
        this._populateFenceGroup(group, visLen, h, wallCfg.color);
      } else if (barrierType === 'balconyRailing') {
        this._populateBalconyRailingGroup(group, visLen, h, wallCfg.color);
      } else {
        return null;
      }

      group.position.set(midX, 0, midZ);
      group.rotation.y = Math.atan2(-dz, dx);
      group.userData.wallId = id;
      group.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      return group;
    }

    _buildPolygonWallSegment(a, b, wallCfg, h, mat, id) {
      const { fraction, align } = this._wallVisibility(wallCfg);
      if (fraction <= 0.001) return null;

      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.sqrt(dx * dx + dz * dz);
      if (len < 0.001) return null;

      const visLen = len * fraction;
      const skip = len - visLen;

      let startX = a.x;
      let startZ = a.z;
      if (align === 'center') {
        startX = a.x + (dx * skip / 2) / len;
        startZ = a.z + (dz * skip / 2) / len;
      } else if (align === 'end') {
        startX = a.x + (dx * skip) / len;
        startZ = a.z + (dz * skip) / len;
      }

      const midX = startX + (dx / len) * visLen / 2;
      const midZ = startZ + (dz / len) * visLen / 2;

      const geo = new THREE.PlaneGeometry(visLen, h);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(midX, h / 2, midZ);
      mesh.rotation.y = Math.atan2(-dz, dx);
      mesh.userData.wallId = id;
      mesh.receiveShadow = true;
      return mesh;
    }

    /** Untextured finish, colour-matched to the furniture. */
    _surface(color, roughness, metalness) {
      return FurnitureMaterials.createSurface({
        roughness, metalness, env: 0.25 + (1 - roughness) * 0.6,
      }, color);
    }

    _makeMaterial(color, roughness, metalness, textureUrl, procType, repeatX, repeatY, clamp) {
      const useClamp = clamp === true;
      const key = [color, roughness, metalness, textureUrl || '', procType || '', repeatX, repeatY, useClamp ? 'c' : 'r'].join('|');
      if (this._materialCache.has(key)) {
        return this._materialCache.get(key);
      }

      const mat = this._surface(color, roughness, metalness);

      if (textureUrl) {
        loadTexture(textureUrl, repeatX || 1, repeatY || 1, (tex) => {
          if (tex) mat.map = tex;
          mat.needsUpdate = true;
        }, useClamp);
      } else if (procType) {
        const tex = FurnitureMaterials.stretchedTexture(procType, repeatX || 1, repeatY || 1);
        mat.map = tex;
        mat.addEventListener('dispose', () => tex.dispose());
      }

      this._materialCache.set(key, mat);
      this._cachedMaterials.add(mat);
      return mat;
    }

    /** Height lamps hang from: the false ceiling when the room has one. */
    _ceilingHeight(layout, ceiling) {
      const hasFalseCeiling = !layout.polygon && ceiling && ceiling.falseCeilingEnabled
        && ceiling.falseCeilingType !== 'none';
      if (!hasFalseCeiling) return layout.h;
      return layout.h - (ceiling.falseCeilingDepth + ceiling.falseCeilingThickness / 2) * FT;
    }

    _buildCeiling(w, l, h, ceiling) {
      const geo = new THREE.PlaneGeometry(w, l);
      const matProps = this._ceilingMaterialProps(ceiling.material);
      const ceilingTex = this._resolveTextureUrl(ceiling.textureDataUrl, ceiling.texturePath);
      const mat = this._makeMaterial(
        ceilingTex ? '#FFFFFF' : ceiling.color, matProps.roughness, matProps.metalness,
        ceilingTex, null, 2, 2
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = h;
      mesh.rotation.x = Math.PI / 2;
      this.roomGroup.add(mesh);

      if (ceiling.falseCeilingEnabled && ceiling.falseCeilingType !== 'none') {
        const depth = ceiling.falseCeilingDepth * FT;
        const thickness = ceiling.falseCeilingThickness * FT;
        const dropY = h - depth;

        const falseGeo = new THREE.BoxGeometry(w - 0.4, thickness, l - 0.4);
        const falseMat = this._makeMaterial(ceiling.falseCeilingColor, 0.8, 0.05, null, null, 1, 1);
        const falseMesh = new THREE.Mesh(falseGeo, falseMat);
        falseMesh.position.y = dropY;
        this.roomGroup.add(falseMesh);

        if (ceiling.falseCeilingType === 'cove') {
          const coveGeo = new THREE.TorusGeometry(Math.min(w, l) * 0.3, 0.05, 8, 32);
          const coveMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8e1, emissiveIntensity: 0.5 });
          const cove = new THREE.Mesh(coveGeo, coveMat);
          cove.rotation.x = Math.PI / 2;
          cove.position.y = dropY - 0.02;
          this.roomGroup.add(cove);
        }
      }
    }

    _buildWalls(w, l, h, cfg, layout) {
      const wallLengths = (layout && layout.wallLengths) || {
        front: w / FT, back: w / FT, left: l / FT, right: l / FT,
      };
      const wallDefs = [
        { id: 'front', pos: [0, h / 2, -l / 2], rot: [0, 0, 0], size: [w, h] },
        { id: 'back', pos: [0, h / 2, l / 2], rot: [0, Math.PI, 0], size: [w, h] },
        { id: 'left', pos: [-w / 2, h / 2, 0], rot: [0, Math.PI / 2, 0], size: [l, h] },
        { id: 'right', pos: [w / 2, h / 2, 0], rot: [0, -Math.PI / 2, 0], size: [l, h] },
      ];

      wallDefs.forEach(def => {
        const wallCfg = cfg.walls.find(wl => wl.id === def.id) || cfg.walls[0];
        if (!wallCfg) return;

        const procType = wallCfg.surfaceType === 'texture' ? wallCfg.texture : null;
        const texUrl = wallCfg.surfaceType === 'wallpaper'
          ? this._resolveTextureUrl(wallCfg.textureDataUrl, wallCfg.wallpaperPath)
          : null;
        const sizeXFt = def.size[0] / FT;
        const sizeYFt = def.size[1] / FT;
        const mat = this._wallMaterial(wallCfg, texUrl, procType, sizeXFt * this._wallVisibility(wallCfg).fraction, sizeYFt);

        const barrierType = wallCfg.barrierType || 'solid';
        if (barrierType !== 'solid') {
          const barrier = this._buildWallBarrierGroup(
            wallCfg, def.size[0], def.size[1], def.id, def.pos, def.rot
          );
          if (barrier) {
              this.roomGroup.add(barrier);
          }
          return;
        }

        const mesh = this._buildVisibleWallMesh(
          wallCfg, def.size[0], def.size[1], def.id, def.pos, def.rot, mat
        );
        if (!mesh) return;
        mesh.receiveShadow = true;
        this.roomGroup.add(mesh);
      });
    }

    /**
     * Finds where a wall item sits: the point on the wall behind its centre,
     * the direction into the room and the matching rotation (local +z = inward).
     * In custom-shaped rooms this is the first wall met from the item's side of
     * the blueprint, so items follow slanted and recessed walls.
     */
    _wallAnchor(wall, fromEdgeFt, itemWidth, layout) {
      const outline = this._layoutOutline(layout);
      const axis = wall === 'front' || wall === 'back' ? 'x' : 'z';
      const depth = axis === 'x' ? 'z' : 'x';
      const sign = wall === 'front' || wall === 'left' ? 1 : -1;
      const low = Math.min(...outline.map((p) => p[axis]));
      const high = Math.max(...outline.map((p) => p[axis]));
      const probe = Math.max(low + 1e-3, Math.min(high - 1e-3, low + fromEdgeFt * FT + itemWidth / 2));

      let best = null;
      outline.forEach((a, i) => {
        const b = outline[(i + 1) % outline.length];
        const span = b[axis] - a[axis];
        // Outline is wound so that walls facing this side run in one direction.
        if (Math.abs(span) < 1e-4) return;
        const t = (probe - a[axis]) / span;
        if (t < 0 || t > 1) return;
        const at = a[depth] + (b[depth] - a[depth]) * t;
        if (!best || at * sign < best.at * sign) best = { a, b, t, at };
      });

      const { a, b } = best;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const length = Math.hypot(dx, dz);
      // Keep the whole item on this wall when it is long enough.
      const margin = Math.min(0.5, itemWidth / 2 / length);
      const t = Math.max(margin, Math.min(1 - margin, best.t));
      const normalX = -dz / length;
      const normalZ = dx / length;
      const rotation = Math.atan2(normalX, normalZ);
      const localX = axis === 'x' ? Math.cos(rotation) : -Math.sin(rotation);
      return {
        x: a.x + dx * t,
        z: a.z + dz * t,
        normalX,
        normalZ,
        rotation,
        /** +1 when local +x runs away from the blueprint's "from edge" side. */
        along: localX >= 0 ? 1 : -1,
      };
    }

    _hideWithWall(object, anchor) {
      this.wallItems.push({ object, anchor, room: this.roomGroup });
    }

    /** Builds one wall item per entry and hangs it on its wall. */
    _buildWallItems(items, layout, create, centerHeight) {
      (items || []).forEach((item) => {
        try {
          const textureUrl = this._resolveTextureUrl(item.textureDataUrl, item.texturePath);
          const palette = this._fixturePalette(item.color || '#FFFFFF', textureUrl);
          const anchor = this._wallAnchor(item.wall, item.positionFromEdge, item.width * FT, layout);
          const object = create(item, palette, anchor);
          object.position.set(anchor.x, centerHeight(item) * FT, anchor.z);
          object.rotation.y = anchor.rotation + (item.rotation || 0) * Math.PI / 180;
          // Walls do not block the sun, so items on them would shade the floor
          // as if the wall were missing.
          object.traverse((part) => { part.castShadow = false; });
          this.roomGroup.add(object);
          this._hideWithWall(object, anchor);
        } catch (err) {
          console.error('Wall item build failed:', item.id, err);
        }
      });
    }

    _fixturePalette(color, textureUrl) {
      return FurnitureMaterials.createPalette({
        color,
        materialPreset: null,
        textureUrl,
        premium: this._isPremiumFurniture(),
        loadTexture: (url, repeat, onLoad) => loadTexture(url, repeat, repeat, onLoad),
      });
    }

    _buildDoors(doors, layout) {
      this._buildWallItems(doors, layout, (door, palette, anchor) => {
        const hingeAtStart = door.hingeSide !== 'end';
        return WallFixtures.door(door, palette, hingeAtStart ? anchor.along : -anchor.along);
      }, (door) => door.height / 2);
    }

    _buildWindows(windows, layout) {
      this._buildWallItems(windows, layout, WallFixtures.window,
        (win) => win.positionFromFloor + win.height / 2);
    }

    _buildCurtains(curtains, layout) {
      this._buildWallItems(curtains, layout, WallFixtures.curtain,
        (curtain) => curtain.positionFromFloor + curtain.height / 2);
    }

    _buildAcUnits(units, layout) {
      this._buildWallItems(units, layout, WallFixtures.acUnit,
        (unit) => unit.positionFromFloor + unit.height / 2);
    }

    _buildWallTvUnits(units, layout) {
      this._buildWallItems(units, layout, WallFixtures.wallTv,
        (unit) => (unit.positionFromFloor || 0) + unit.height / 2);
    }

    _buildCupboards(cupboards, w, l) {
      this._buildFurniture(cupboards.map((cupboard) => Object.assign(
        { blueprintX: 0.5, blueprintY: 0.5 }, cupboard, { type: 'wardrobe' }
      )), w, l);
    }

    _buildStairs(stairs, w, l) {
      if (!stairs || !stairs.length) return;

      stairs.forEach((stair) => {
        try {
          const group = new THREE.Group();
          const fw = stair.width * FT;
          const totalH = stair.height * FT;
          const totalD = stair.depth * FT;
          const n = Math.max(2, Math.min(30, parseInt(stair.stepCount, 10) || 10));
          const rise = totalH / n;
          const tread = totalD / n;
          const tex = this._resolveTextureUrl(stair.textureDataUrl, stair.texturePath);
          const finish = this._stairFinishProps(stair.materialPreset);
          const treadMat = this._makeMaterial(
            stair.color,
            finish.rough,
            finish.metal,
            tex,
            finish.proc,
            1,
            1
          );
          const riserMat = this._cloneMaterial(treadMat);
          if (riserMat.color) riserMat.color.multiplyScalar(0.92);
          const railMat = this._surface('#B0BEC5', 0.18, 0.82);
          const glassRail = this._surface('#DFE7EF', 0.08, 0);
          Object.assign(glassRail, { transparent: true, opacity: 0.45, depthWrite: false });

          for (let i = 0; i < n; i++) {
            const yBase = i * rise;
            const zCenter = totalD / 2 - tread * (i + 0.5);

            const riser = new THREE.Mesh(
              new THREE.BoxGeometry(fw * 0.94, rise * 0.96, tread * 0.07),
              riserMat
            );
            riser.position.set(0, yBase + rise * 0.48, zCenter - tread * 0.46);
            group.add(riser);

            const treadMesh = new THREE.Mesh(
              new THREE.BoxGeometry(fw * 0.94, rise * 0.09, tread * 0.96),
              treadMat
            );
            treadMesh.position.set(0, yBase + rise - rise * 0.045, zCenter);
            group.add(treadMesh);

            const nosing = new THREE.Mesh(
              new THREE.BoxGeometry(fw * 0.94, rise * 0.045, tread * 0.08),
              treadMat
            );
            nosing.position.set(0, yBase + rise - rise * 0.02, zCenter + tread * 0.44);
            group.add(nosing);
          }

          const buildRail = (side, useGlass) => {
            const railX = side * fw * 0.44;
            const mat = useGlass ? glassRail : railMat;
            for (let i = 0; i <= n; i++) {
              const postH = 0.75 + (i / n) * 0.35;
              const post = new THREE.Mesh(
                new THREE.CylinderGeometry(0.022, 0.026, postH, 10),
                mat
              );
              post.position.set(
                railX,
                i * rise + postH / 2,
                totalD / 2 - tread * i
              );
              group.add(post);
            }
            // Runs from the top of the first post (0.75 m) to the last (1.1 m).
            const railRise = totalH + 0.35;
            const railLen = Math.hypot(railRise, totalD) * 1.02;
            const handrail = new THREE.Mesh(
              new THREE.CylinderGeometry(0.032, 0.032, railLen, 12),
              mat
            );
            handrail.rotation.x = -Math.atan2(totalD, railRise);
            handrail.position.set(railX, 0.75 + railRise / 2, 0);
            group.add(handrail);

            for (let i = 0; i < n; i++) {
              const bal = new THREE.Mesh(
                new THREE.CylinderGeometry(0.012, 0.012, 0.42 + (i / n) * 0.12, 8),
                mat
              );
              bal.position.set(
                railX,
                i * rise + 0.55,
                totalD / 2 - tread * (i + 0.5)
              );
              group.add(bal);
            }
          };

          if (stair.showLeftRailing !== false) buildRail(-1, false);
          if (stair.showRightRailing !== false) buildRail(1, stair.materialPreset === 'glass');

          const x = (stair.blueprintX - 0.5) * w;
          const z = (stair.blueprintY - 0.5) * l;
          group.position.set(x, 0, z);
          group.rotation.y = -(stair.rotation || 0) * Math.PI / 180;
          group.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
            }
          });
          this.roomGroup.add(group);
        } catch (err) {
          console.error('Stair build failed:', stair.id, err);
        }
      });
    }

    _stairFinishProps(preset) {
      switch (preset) {
        case 'marble':
          return { rough: 0.16, metal: 0.08, proc: null };
        case 'carpet':
          return { rough: 0.94, metal: 0.0, proc: 'fabric' };
        case 'metallic':
          return { rough: 0.2, metal: 0.78, proc: null };
        case 'glossy':
          return { rough: 0.12, metal: 0.32, proc: null };
        default:
          return { rough: 0.62, metal: 0.04, proc: 'wood' };
      }
    }

    _buildFurniture(furniture, w, l) {
      furniture.forEach((item) => {
        try {
          const group = this._createFurnitureModel(item);
          group.position.set(
            (item.blueprintX - 0.5) * w,
            (item.heightFromFloor || 0) * FT,
            (item.blueprintY - 0.5) * l
          );
          group.rotation.y = -(item.rotation || 0) * Math.PI / 180;
          this.roomGroup.add(group);
        } catch (err) {
          console.error('Furniture build failed:', item.type, item.id, err);
        }
      });
    }

    _createFurnitureModel(item) {
      return FurnitureRegistry.build(item, {
        premium: this._isPremiumFurniture(),
        textureUrl: this._resolveTextureUrl(item.textureDataUrl, item.texturePath),
        loadTexture: (url, repeat, onLoad) => loadTexture(url, repeat, repeat, onLoad),
      });
    }

    _nearestWall(x, z, layout) {
      const outline = this._layoutOutline(layout);
      let nearest = null;
      outline.forEach((a, i) => {
        const b = outline[(i + 1) % outline.length];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const length = Math.hypot(dx, dz);
        if (length < 1e-4) return;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (length * length)));
        const wall = { x: a.x + dx * t, z: a.z + dz * t, normalX: -dz / length, normalZ: dx / length };
        wall.distance = Math.hypot(x - wall.x, z - wall.z);
        wall.rotation = Math.atan2(wall.normalX, wall.normalZ);
        if (!nearest || wall.distance < nearest.distance) nearest = wall;
      });
      return nearest;
    }

    _lampColor(light) {
      const tint = LIGHT_TEMPERATURES[light.temperature] || LIGHT_TEMPERATURES.neutralWhite;
      return new THREE.Color(light.color).convertSRGBToLinear()
        .multiply(new THREE.Color(tint).convertSRGBToLinear());
    }

    _buildLights(lights, layout, ceilingY) {
      const { w, l } = layout;
      const reach = Math.max(6, Math.hypot(w, l) * 1.4);
      let shadowLamps = 0;
      lights.filter((light) => light.enabled).forEach((light) => {
        const position = new THREE.Vector3(
          (light.positionX - 0.5) * w,
          Math.min(light.positionZ * layout.h, ceilingY - 0.06),
          (light.positionY - 0.5) * l
        );
        const wall = this._nearestWall(position.x, position.z, layout);
        const color = this._lampColor(light);
        const strength = light.brightness;

        const lamp = WallFixtures.lamp(light.type, this._fixturePalette('#FFFFFF', null), {
          color,
          drop: ceilingY - position.y,
          length: Math.min(1.5, Math.max(w, l) * 0.6),
        });
        if (light.type === 'wall') {
          position.x = wall.x + wall.normalX * WallFixtures.SCONCE_OFFSET;
          position.z = wall.z + wall.normalZ * WallFixtures.SCONCE_OFFSET;
          this._hideWithWall(lamp, wall);
        }
        if (light.type === 'wall' || light.type === 'ledStrip') lamp.rotation.y = wall.rotation;
        lamp.position.copy(position);
        this.roomGroup.add(lamp);

        let source;
        if (light.type === 'spot') {
          source = new THREE.SpotLight(color, strength * 4, reach, Math.PI / 5, 0.6, 1.5);
          source.target.position.set(position.x, 0, position.z);
          this.scene.add(source.target);
          this.lights.push(source.target);
        } else {
          const output = { ledStrip: 0.9, wall: 0.9, chandelier: 1.7 }[light.type] || 1.4;
          source = new THREE.PointLight(color, strength * output, reach, 2);
        }
        source.position.copy(position);
        // Keep the source off the ceiling and wall so it does not burn a hot spot.
        source.position.y = Math.min(position.y, ceilingY - 0.35);
        if (light.type === 'wall') {
          source.position.x += wall.normalX * 0.25;
          source.position.z += wall.normalZ * 0.25;
        }
        const throwsShadow = light.type !== 'ledStrip' && light.type !== 'wall';
        if (throwsShadow && shadowLamps < MAX_SHADOW_LAMPS) {
          shadowLamps++;
          source.castShadow = true;
          source.shadow.mapSize.set(1024, 1024);
          source.shadow.bias = -0.002;
          source.shadow.normalBias = 0.03;
          source.shadow.radius = 5;
        }
        this.scene.add(source);
        this.lights.push(source);
      });
    }

    _buildFans(fans, w, l, h, opts = {}) {
      const animate = opts.animate !== false;
      fans.forEach((fan) => {
        const x = (fan.positionX - 0.5) * w;
        const z = (fan.positionY - 0.5) * l;
        const mountY = Math.min(h, Math.max(h * 0.85, (fan.height || 0.95) * h));

        const group = new THREE.Group();
        group.position.set(x, mountY, z);

        const mountMat = this._surface(fan.color, 0.45, 0.1);
        const bladeMat = this._surface(fan.color, 0.55, 0);
        const darkMat = this._surface('#455A64', 0.5, 0.2);

        const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.06, 16), mountMat);
        canopy.position.y = 0.03;
        group.add(canopy);

        const downrod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.35, 8), darkMat);
        downrod.position.y = -0.14;
        group.add(downrod);

        const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.12, 16), mountMat);
        motor.position.y = -0.35;
        group.add(motor);

        const rotor = new THREE.Group();
        rotor.position.y = -0.38;

        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), darkMat);
        rotor.add(hub);

        const bladeLen = 0.55;
        const bladeW = 0.14;
        for (let i = 0; i < 3; i++) {
          const bladeGroup = new THREE.Group();
          bladeGroup.rotation.y = (i * Math.PI * 2) / 3;
          const blade = new THREE.Mesh(
            new THREE.BoxGeometry(bladeLen, 0.02, bladeW),
            bladeMat
          );
          blade.position.x = bladeLen * 0.48;
          bladeGroup.add(blade);
          rotor.add(bladeGroup);
        }

        group.add(rotor);
        group.traverse((obj) => {
          if (obj.isMesh) obj.castShadow = false;
        });
        if (animate) this.fanRotors.push(rotor);
        this.roomGroup.add(group);
      });
    }

    _ceilingMaterialProps(material) {
      const map = {
        matte: { roughness: 0.95, metalness: 0 },
        glossy: { roughness: 0.2, metalness: 0.1 },
        pop: { roughness: 0.8, metalness: 0.02 },
        gypsum: { roughness: 0.85, metalness: 0.03 },
      };
      return map[material] || { roughness: 0.9, metalness: 0 };
    }

    _animate() {
      requestAnimationFrame(() => this._animate());
      const delta = this.clock.getDelta();

      if (this.fanRotors && this.fanRotors.length) {
        this.fanRotors.forEach((rotor) => {
          rotor.rotation.y += delta * 2.4;
        });
      }

      if (this.walkthrough) {
        this.walkthrough.update(delta);
      }
      if (this.cameraMode !== 'walkthrough') {
        this.controls.update();
      }
      this._updateWallVisibility();
      this.renderer.render(this.scene, this.camera);
    }
  }

  function showError(msg) {
    var el = document.getElementById('loading');
    if (el) {
      el.textContent = msg;
      el.classList.add('error');
    }
    console.error(msg);
  }

  function initRenderer() {
    try {
      if (typeof THREE === 'undefined') {
        showError('Three.js failed to load');
        return false;
      }
      if (typeof THREE.OrbitControls === 'undefined') {
        showError('OrbitControls failed to load');
        return false;
      }
      window.RoomRenderer = RoomRenderer;
      window.roomRenderer = new RoomRenderer();
      return true;
    } catch (e) {
      showError('3D init error: ' + e.message);
      return false;
    }
  }

  window.updateRoomScene = function (json) {
    if (!window.roomRenderer && !initRenderer()) return;
    window.roomRenderer.updateScene(json);
  };

  window.setCameraMode = function (mode) {
    if (window.roomRenderer) window.roomRenderer.setCameraMode(mode);
  };

  window.setWalkInput = function (key, active) {
    if (window.roomRenderer) window.roomRenderer.setWalkInput(key, active);
  };

  window.setWalkInputs = function (inputs) {
    if (window.roomRenderer) window.roomRenderer.setWalkInputs(inputs);
  };

  window.setWalkRunActive = function (active) {
    if (window.roomRenderer) window.roomRenderer.setWalkRunActive(active);
  };

  window.getWalkthroughHeading = function () {
    if (window.roomRenderer) return window.roomRenderer.getWalkthroughHeading();
    return 0;
  };

  window.setWalkthroughSettings = function (settings) {
    if (window.roomRenderer) window.roomRenderer.setWalkthroughSettings(settings);
  };

  window.orbitZoomIn = function () {
    if (window.roomRenderer) window.roomRenderer.orbitZoomIn();
  };

  window.orbitZoomOut = function () {
    if (window.roomRenderer) window.roomRenderer.orbitZoomOut();
  };

  window.captureScreenshot = function () {
    if (window.roomRenderer) return window.roomRenderer.captureScreenshot();
    return null;
  };

  window.captureExportViews = function () {
    if (window.roomRenderer) return window.roomRenderer.captureExportViews();
    return null;
  };

  initRenderer();
})();
