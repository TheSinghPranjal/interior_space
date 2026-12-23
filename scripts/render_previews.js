#!/usr/bin/env node
/**
 * Renders the premium catalog thumbnails in assets/catalog from the 3D models.
 *
 * Usage: node scripts/render_previews.js
 * Needs Google Chrome; set CHROME_PATH if it is not in the default location.
 */
'use strict';

const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SIZE = 320;
const ROOT = path.join(__dirname, '..');
const THREE_DIR = path.join(ROOT, 'assets/three');
const OUTPUT_DIR = path.join(ROOT, 'assets/catalog');
const CHROME = process.env.CHROME_PATH
  || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/** Reads the catalog straight from Dart, so sizes and colours never drift. */
function readCatalog() {
  const source = fs.readFileSync(path.join(ROOT, 'lib/models/premium_catalog_item.dart'), 'utf8');
  return source.split('  PremiumCatalogDefinition(\n').slice(1).map((entry) => {
    const read = (pattern) => (entry.match(pattern) || [])[1];
    return {
      premiumCatalogId: read(/id: PremiumCatalogId\.(\w+)/),
      type: read(/baseType: FurnitureType\.(\w+)/),
      width: Number(read(/width: ([\d.]+)/)),
      height: Number(read(/height: ([\d.]+)/)),
      depth: Number(read(/depth: ([\d.]+)/)),
      color: read(/color: '(#\w+)'/),
      variant: read(/carBodyStyle: CarBodyStyle\.(\w+)/),
      materialPreset: 'glossy',
    };
  });
}

/** Runs in the browser. */
function renderAll(items, size) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(size * 2, size * 2);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  FurnitureMaterials.initEnvironment(renderer);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.05, 100);
  const output = document.createElement('canvas');
  output.width = output.height = size;
  const context = output.getContext('2d');

  return items.map((item) => {
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 1));
    const sun = new THREE.DirectionalLight(0xffffff, 2.4);
    sun.position.set(3, 6, 5);
    scene.add(sun);
    const model = FurnitureRegistry.build(item, { premium: true, textureUrl: null, loadTexture: null });
    scene.add(model);
    const sphere = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
    camera.position.set(0.62, 0.42, 0.78).normalize()
      .multiplyScalar(sphere.radius * 4.35).add(sphere.center);
    camera.lookAt(sphere.center);
    renderer.render(scene, camera);
    context.clearRect(0, 0, size, size);
    context.drawImage(renderer.domElement, 0, 0, size, size);
    return { id: item.premiumCatalogId, png: output.toDataURL('image/png').split(',')[1] };
  });
}

function buildPage(items) {
  const scripts = [...fs.readFileSync(path.join(THREE_DIR, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)">/g)]
    .map((match) => match[1])
    .filter((src) => src === 'three.min.js' || src.startsWith('furniture/'))
    .map((src) => `<script>${fs.readFileSync(path.join(THREE_DIR, src), 'utf8')}</script>`);
  return `<body>${scripts.join('\n')}<pre id="result"></pre><script>
    document.getElementById('result').textContent =
      JSON.stringify((${renderAll})(${JSON.stringify(items)}, ${SIZE}));
  </script></body>`;
}

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-previews-'));
try {
  const page = path.join(workDir, 'page.html');
  fs.writeFileSync(page, buildPage(readCatalog()));
  const chrome = spawnSync(CHROME, [
    '--headless=new', '--no-first-run', `--user-data-dir=${path.join(workDir, 'profile')}`,
    '--virtual-time-budget=20000', '--dump-dom', `file://${page}`,
  ], { maxBuffer: 1 << 28, timeout: 120000 });
  const result = String(chrome.stdout).match(/<pre id="result">(\[.*?\])<\/pre>/s);
  if (!result) throw new Error(`Rendering failed: ${chrome.error || chrome.stderr}`);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  JSON.parse(result[1]).forEach(({ id, png }) => {
    fs.writeFileSync(path.join(OUTPUT_DIR, `${id}.png`), Buffer.from(png, 'base64'));
    console.log(`Rendered ${id}.png`);
  });
} finally {
  fs.rmSync(workDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
