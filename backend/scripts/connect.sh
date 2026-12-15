#!/bin/bash
# Run in your own Terminal: bash scripts/connect.sh
# Asks for the keys with hidden input, then links this folder to your Back4App app.
cd "$(dirname "$0")/.." || exit 1
[ -f .env ] || cp .env.example .env
chmod 600 .env
echo "Back4App > your app > App Settings > Security & Keys. Paste each key (nothing is shown)."
for name in PARSE_JS_KEY PARSE_REST_KEY PARSE_MASTER_KEY; do
  value=""
  while [ -z "$value" ]; do read -r -s -p "$name: " value; echo; done
  KEY="$value" NAME="$name" python3 -I - <<'PY'
import os, re
name, key = os.environ['NAME'], os.environ['KEY'].strip()
s = open('.env').read()
s, n = re.subn(r'(?m)^%s=.*$' % name, lambda m: name + '=' + key, s)
if not n: s += '%s=%s\n' % (name, key)
open('.env', 'w').write(s)
PY
done
echo
echo "Now your ACCOUNT key: hover 'Hello, <you>' > Account Keys > create a new one."
b4a configure accountkey || exit 1
mkdir -p public cloud
echo
echo "Pick 'SDET Midterm TerminalCast' when asked."
b4a add || exit 1
echo "Connected. Tell Claude: ready"
