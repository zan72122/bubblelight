#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p dist
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
g++ -O3 -std=c++17 src/bake.cpp -o "$work/bake"
"$work/bake" > "$work/layout" 2> "$work/light"
tail -1 "$work/layout"
test "$(wc -c < "$work/light")" = 2150400
python3 - "$work" <<'PY'
from pathlib import Path
import re,sys,base64
w=Path(sys.argv[1])
lib=Path("vendor/three.module.min.js").read_text()
lib,n=re.subn(r'export\s*\{([^}]+)\}',lambda m:'return {'+','.join(':'.join(x.strip().split(' as ')[::-1]) for x in m[1].split(','))+'}',lib)
assert n==1
parts=[Path('src/page.html').read_text(),'const THREE=(()=>{'+lib+'\n})();', (w/'layout').read_text().splitlines()[0],
'const lightBytes="'+base64.b64encode((w/'light').read_bytes()).decode()+'";']
parts.extend(Path('src/'+s+'.js').read_text() for s in ['engine','save','princess','kingdom','bubbles','frost','winter','fair','festival','treasure','marvels','evening','game'])
Path('dist/index.html').write_text('\n'.join(parts+['</script></body></html>']))
PY
