# UniAsesor

Aplicación móvil (Expo + React Native + TypeScript) para centralizar los **avisos institucionales** y **agendar asesorías** con docentes. Proyecto integrador, etapa 3 (Soluciones de Programación Móvil).

- **Nube:** Firebase Authentication + Cloud Firestore (persistencia de datos).
- **Google IA:** Gemini mediante Firebase AI Logic (redacción del tema de la asesoría y resumen de avisos).
- **CRUD:** citas (agendar, consultar, reprogramar/cancelar, eliminar), avisos (docentes), perfil.

## Estructura

```
src/app/            pantallas (Expo Router)
  (tabs)/           Inicio, Avisos, Asesorías, Mis citas, Perfil
  aviso/[id]        detalle de aviso      aviso-editor   alta/edición de aviso (docente)
  docente/[id]      detalle del docente   agendar        crear o reprogramar cita
  cita/[id]         detalle de cita       confirmacion · notificaciones · editar-perfil
src/lib/            servicios: firebase, usuarios, avisos, docentes, citas, ia, validacion
src/components/     componentes de interfaz y tema
firestore.rules     reglas de seguridad de la base de datos
pruebas/            pruebas de las reglas contra el emulador de Firebase
docs/diagramas/     diagramas de arquitectura y flujo CRUD
reportes/           salidas de las pruebas de seguridad
```

## 1. Requisitos

- Node.js 20 o superior (`node -v`)
- Git
- Cuenta de Google (Firebase) y cuenta gratuita de Expo (https://expo.dev/signup)
- Teléfono con **Expo Go** (Play Store / App Store) o emulador de Android Studio
- Java 21+ solo si vas a correr las pruebas de reglas con el emulador

## 2. Configurar Firebase

1. Entra a https://console.firebase.google.com → **Agregar proyecto** → nombre `uniasesor`.
2. **Authentication** → Comenzar → habilita **Correo electrónico/contraseña**.
3. **Firestore Database** → Crear base de datos → modo **producción** → ubicación cercana (p. ej. `us-central1`).
4. **AI Logic** (menú *Compilación / Build*) → Comenzar → elige **Gemini Developer API** (plan sin costo).
5. **Configuración del proyecto** → *Tus apps* → ícono **Web (</>)** → registra `uniasesor-app` → copia los valores de `firebaseConfig`.
6. En la carpeta del proyecto: copia `.env.example` como `.env` y pega los valores.

## 3. Instalar y ejecutar

```bash
npm install
npx firebase login
npx firebase use --add          # elige tu proyecto
npx firebase deploy --only firestore:rules
npx expo start                  # escanea el QR con Expo Go
```

### Primer uso (datos de ejemplo)

1. Regístrate en la app (se crea con rol `estudiante`).
2. En Firebase → Firestore → `usuarios/{tu uid}` cambia `rol` a `docente` (solo se puede desde la consola, las reglas lo impiden desde la app).
3. En la app → Perfil → **Cargar datos de ejemplo** (docentes y avisos).
4. Si quieres probar como estudiante, crea otra cuenta.

## 4. Generar el APK

```bash
npx eas-cli@latest login
npx eas-cli@latest init
npm run build:apk               # perfil "preview" de eas.json → .apk descargable
```

El archivo `.easignore` permite que tu `.env` se suba a EAS Build (Git lo ignora), así el APK queda conectado a tu proyecto de Firebase. La configuración web de Firebase no es secreta: la seguridad la dan las reglas de Firestore.

Al terminar, EAS muestra un enlace y un QR para descargar el `.apk`.

## 5. Pruebas de seguridad

| Tipo | Herramienta | Comando |
|---|---|---|
| Estática (código) | ESLint + `eslint-plugin-security` | `npm run lint` |
| Estática (dependencias) | npm audit | `npm run audit:deps` |
| Estática (APK) | MobSF | ver abajo |
| Dinámica (reglas de la BD) | Emulador de Firestore + `@firebase/rules-unit-testing` | `npm run test:reglas` |
| Dinámica (app en ejecución) | MobSF Dynamic Analyzer + emulador Android | ver abajo |

**MobSF** (Mobile Security Framework) con Docker Desktop:

```bash
docker pull opensecurity/mobile-security-framework-mobsf:latest
docker run -it --rm -p 8000:8000 opensecurity/mobile-security-framework-mobsf:latest
```

Abre http://localhost:8000 (usuario/contraseña `mobsf`/`mobsf`), arrastra el `.apk` y espera el reporte estático. Para el dinámico, inicia un emulador de Android Studio (imagen *Google APIs*, sin Play Store, Android 11-13) antes de abrir MobSF y usa **Dynamic Analyzer**.
