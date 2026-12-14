#!/usr/bin/env bash
# Prueba dinámica: instala el APK en el emulador, inicia sesión con una cuenta de prueba,
# recorre la app tomando capturas y revisa el logcat en busca de fugas de datos.
set -uo pipefail
APK="$1"; OUT=emulador; PKG=mx.uniasesor.app
mkdir -p "$OUT"
cap() { sleep "${2:-3}"; adb exec-out screencap -p > "$OUT/$1.png"; echo "captura $1"; }
tocar() { # toca el centro del elemento cuyo texto contiene $1
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull /sdcard/ui.xml "$OUT/ui.xml" >/dev/null 2>&1
  python3 - "$1" "$OUT/ui.xml" <<'PY'
import re, sys, subprocess, xml.etree.ElementTree as ET
texto, archivo = sys.argv[1], sys.argv[2]
# Se usa la coincidencia más baja en pantalla (el botón o la pestaña, no el título del encabezado).
hallados = [n for n in ET.parse(archivo).iter('node')
            if texto in (n.get('text') or '') or texto in (n.get('content-desc') or '')]
if not hallados:
    print('NO ENCONTRADO', texto); sys.exit(0)
hallados.sort(key=lambda n: int(re.findall(r'\d+', n.get('bounds'))[1]))
x1, y1, x2, y2 = map(int, re.findall(r'\d+', hallados[-1].get('bounds')))
subprocess.run(['adb', 'shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2)])
print('tocar', texto)
PY
}
escribir() { adb shell input text "$(echo "$1" | sed 's/ /%s/g')"; }

adb install -r "$APK"
adb logcat -c
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
cap 01-bienvenida 4
cap 02-login 8
# Se crea una cuenta nueva de estudiante solo para esta prueba (contraseña aleatoria).
CORREO_PRUEBA="ci.$(date +%s)@uniasesor-demo.mx"
PASS_PRUEBA="Ci$(head -c 6 /dev/urandom | od -An -tx1 | tr -d ' \n')9"
tocar "Regístrate"; cap 02b-registro 4
ocultar_teclado() { # BACK solo si el teclado está visible (si no, BACK regresaría de pantalla)
  if adb shell dumpsys input_method | grep -q "mInputShown=true"; then adb shell input keyevent 4; sleep 1; fi
}
campo() { # toca el campo de texto número $1 (0 = primero) visible en la pantalla actual
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull /sdcard/ui.xml "$OUT/ui.xml" >/dev/null 2>&1
  python3 - "$1" "$OUT/ui.xml" <<'PY2'
import re, sys, subprocess, xml.etree.ElementTree as ET
i, archivo = int(sys.argv[1]), sys.argv[2]
campos = [n for n in ET.parse(archivo).iter('node') if n.get('class') == 'android.widget.EditText']
if i >= len(campos):
    print('CAMPO NO VISIBLE', i); sys.exit(0)
x1, y1, x2, y2 = map(int, re.findall(r'\d+', campos[i].get('bounds')))
subprocess.run(['adb', 'shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2)])
PY2
}
VALORES=("Alumno Prueba CI" "Ing. en Sistemas" "$CORREO_PRUEBA" "$PASS_PRUEBA" "$PASS_PRUEBA")
for i in 0 1 2 3 4; do ocultar_teclado; campo $i; sleep 1; escribir "${VALORES[$i]}"; done
ocultar_teclado
cap 02c-registro-lleno 2
tocar "Crear cuenta"; cap 03-inicio 10
tocar "Avisos"; cap 04-avisos 4
tocar "Asesorías"; cap 05-asesorias 4
tocar "Mis citas"; cap 06-mis-citas 4
tocar "Perfil"; cap 07-perfil 3

# Permanencia de la sesión: se cierra la app por completo y se vuelve a abrir.
adb shell am force-stop "$PKG"
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
cap 08-reapertura-sesion-activa 10

# Sin conexión: se desactiva la red y se intenta cargar docentes.
adb shell svc wifi disable; adb shell svc data disable
tocar "Asesorías"; cap 09-sin-conexion 6
adb shell svc wifi enable; adb shell svc data enable

# Revisión de logcat: la contraseña ni el token deben aparecer en los registros.
adb logcat -d > "$OUT/logcat.txt"
{
  echo "Líneas del logcat: $(wc -l < "$OUT/logcat.txt")"
  if grep -q "${PASS_PRUEBA}" "$OUT/logcat.txt"; then echo "FALLA: la contraseña aparece en el logcat"; else echo "OK: la contraseña no aparece en el logcat"; fi
  if grep -qE '"idToken"|Bearer [A-Za-z0-9._-]{20,}|eyJhbGciOi' "$OUT/logcat.txt"; then echo "REVISAR: aparecen tokens en el logcat"; else echo "OK: no aparecen tokens de sesión en el logcat"; fi
  echo "Permisos concedidos a la app:"; adb shell dumpsys package "$PKG" | grep -E "permission\.[A-Z_]+: granted=true" | sed 's/^ */  /'
  echo "allowBackup:"; adb shell dumpsys package "$PKG" | grep -i "ALLOW_BACKUP\|flags=" | head -3
  echo "Archivos de la app (almacenamiento privado):"; adb shell run-as "$PKG" ls -R files 2>&1 | head -20 || true
} | tee "$OUT/resultado-dinamico.txt"
rm -f "$OUT/ui.xml"
