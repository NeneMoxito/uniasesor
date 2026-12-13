import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';

import { auth, db } from './firebase';
import type { Aviso, CategoriaAviso } from './types';

const col = collection(db, 'avisos');

function aAviso(id: string, d: Record<string, unknown>): Aviso {
  return {
    id,
    titulo: String(d.titulo ?? ''),
    categoria: (d.categoria as CategoriaAviso) ?? 'Académico',
    area: String(d.area ?? ''),
    contenido: String(d.contenido ?? ''),
    autorId: String(d.autorId ?? ''),
    creadoEn: (d.creadoEn as Aviso['creadoEn']) ?? null,
    actualizadoEn: (d.actualizadoEn as Aviso['actualizadoEn']) ?? null,
  };
}

/** READ en tiempo real: lista de avisos más recientes. */
export function escucharAvisos(cb: (avisos: Aviso[]) => void, onError: (e: unknown) => void, max = 50) {
  const q = query(col, orderBy('creadoEn', 'desc'), limit(max));
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => aAviso(d.id, d.data()))), onError);
}

export async function obtenerAviso(id: string): Promise<Aviso | null> {
  const snap = await getDoc(doc(db, 'avisos', id));
  return snap.exists() ? aAviso(snap.id, snap.data()) : null;
}

type DatosAviso = Pick<Aviso, 'titulo' | 'categoria' | 'area' | 'contenido'>;

/** CREATE (solo docentes, lo exigen las reglas de Firestore). */
export async function crearAviso(datos: DatosAviso) {
  return addDoc(col, {
    ...limpiar(datos),
    autorId: auth.currentUser?.uid,
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
  });
}

/** UPDATE (solo docentes). */
export async function actualizarAviso(id: string, datos: DatosAviso) {
  await updateDoc(doc(db, 'avisos', id), { ...limpiar(datos), actualizadoEn: serverTimestamp() });
}

/** DELETE (solo docentes). */
export async function eliminarAviso(id: string) {
  await deleteDoc(doc(db, 'avisos', id));
}

function limpiar(d: DatosAviso): DatosAviso {
  return { titulo: d.titulo.trim(), categoria: d.categoria, area: d.area.trim(), contenido: d.contenido.trim() };
}
