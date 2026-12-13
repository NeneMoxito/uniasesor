import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

import { auth, db } from './firebase';
import type { PreferenciasNotificacion, Usuario } from './types';

export const PREFERENCIAS_POR_DEFECTO: PreferenciasNotificacion = {
  avisos: true,
  recordatorios: true,
  silencioInicio: '22:00',
  silencioFin: '07:00',
};

export async function iniciarSesion(correo: string, contrasena: string) {
  await signInWithEmailAndPassword(auth, correo.trim().toLowerCase(), contrasena);
}

/** CREATE: alta de cuenta en Firebase Auth y de su perfil en Firestore (siempre con rol estudiante). */
export async function registrar(nombre: string, carrera: string, correo: string, contrasena: string) {
  const cred = await createUserWithEmailAndPassword(auth, correo.trim().toLowerCase(), contrasena);
  await updateProfile(cred.user, { displayName: nombre.trim() });
  await setDoc(doc(db, 'usuarios', cred.user.uid), {
    nombre: nombre.trim(),
    carrera: carrera.trim(),
    correo: cred.user.email,
    rol: 'estudiante',
    preferencias: PREFERENCIAS_POR_DEFECTO,
    creadoEn: serverTimestamp(),
  });
}

export async function cerrarSesion() {
  await signOut(auth);
}

/** READ: perfil del usuario autenticado. */
export async function obtenerUsuario(uid: string): Promise<Usuario | null> {
  const snap = await getDoc(doc(db, 'usuarios', uid));
  if (!snap.exists()) return null;
  const d = snap.data();
  return {
    uid,
    nombre: d.nombre ?? '',
    correo: d.correo ?? '',
    carrera: d.carrera ?? '',
    rol: d.rol === 'docente' ? 'docente' : 'estudiante',
    preferencias: { ...PREFERENCIAS_POR_DEFECTO, ...(d.preferencias ?? {}) },
  };
}

/** UPDATE: datos editables del perfil (el rol no se puede cambiar desde la app). */
export async function actualizarPerfil(
  uid: string,
  cambios: Partial<Pick<Usuario, 'nombre' | 'carrera' | 'preferencias'>>,
) {
  await updateDoc(doc(db, 'usuarios', uid), { ...cambios, actualizadoEn: serverTimestamp() });
}
