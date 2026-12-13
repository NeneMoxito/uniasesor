import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp, type FirebaseOptions } from 'firebase/app';
import { getAI, getGenerativeModel, GoogleAIBackend, ThinkingLevel } from 'firebase/ai';
// En React Native, Metro resuelve "firebase/auth" a la versión que expone getReactNativePersistence.
import { connectAuthEmulator, getAuth, getReactNativePersistence, initializeAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigurado = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function crearAuth(): Auth {
  try {
    // La sesión se conserva entre aperturas de la app (pantalla de bienvenida -> Inicio).
    return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch {
    // initializeAuth lanza error si ya se inicializó (recarga en caliente).
    return getAuth(app);
  }
}

export const auth = crearAuth();
export const db = getFirestore(app);

// Solo para desarrollo y pruebas: usa los emuladores locales de Firebase en lugar de la nube.
if (process.env.EXPO_PUBLIC_USAR_EMULADOR === '1') {
  const host = process.env.EXPO_PUBLIC_EMULADOR_HOST || '127.0.0.1';
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, host, 8080);
}

const ai = getAI(app, { backend: new GoogleAIBackend() });
export const modeloGemini = getGenerativeModel(ai, {
  model: process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-3.6-flash',
  // Tareas cortas: razonamiento bajo y margen de tokens suficiente para el razonamiento + la respuesta.
  generationConfig: { maxOutputTokens: 2048, temperature: 0.4, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
});
