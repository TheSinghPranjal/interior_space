#!/bin/bash
# Rebuild the self-contained 3D viewer HTML after editing JS files.
# Inlines every <script src="..."> listed in assets/three/index.html, so adding
# a file only means adding its script tag there.
set -euo pipefail
cd "$(dirname "$0")/../assets/three"

python3 - <<'PY'
import re
from pathlib import Path

inline = lambda match: f'<script>\n{Path(match.group(1)).read_text()}\n</script>'
bundle = re.sub(r'<script src="([^"]+)"></script>', inline, Path('index.html').read_text())

Path('viewer.html').write_text(bundle)
print(f'Built viewer.html ({len(bundle)} bytes)')
PY
