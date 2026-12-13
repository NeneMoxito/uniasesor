#!/usr/bin/env bash
# Sube el APK a MobSF (REST API), ejecuta el análisis estático y descarga los reportes.
set -euo pipefail
APK="$1"; KEY="$2"; URL="http://localhost:8000"
mkdir -p mobsf
RESP=$(curl -sf -F "file=@${APK}" -H "Authorization: ${KEY}" "${URL}/api/v1/upload")
echo "$RESP" > mobsf/upload.json
HASH=$(echo "$RESP" | python3 -c "import sys,json;print(json.load(sys.stdin)['hash'])")
curl -sf -X POST -d "hash=${HASH}" -H "Authorization: ${KEY}" "${URL}/api/v1/scan" > mobsf/reporte.json
curl -sf -X POST -d "hash=${HASH}" -H "Authorization: ${KEY}" "${URL}/api/v1/scorecard" > mobsf/scorecard.json
curl -sf -X POST -d "hash=${HASH}" -H "Authorization: ${KEY}" "${URL}/api/v1/download_pdf" -o mobsf/reporte-mobsf.pdf
python3 - <<'PY'
import json
s = json.load(open('mobsf/scorecard.json'))
print('Puntaje de seguridad:', s.get('security_score'))
for nivel in ('high', 'warning', 'info', 'secure', 'hotspot'):
    items = s.get(nivel, [])
    print(f'{nivel}: {len(items)}')
    for it in items:
        print('  -', it.get('title'))
PY
