import { collection, doc, getDoc, getDocs, orderBy, query } from 'firebase/firestore';

import { db } from './firebase';
import type { Docente } from './types';

function aDocente(id: string, d: Record<string, unknown>): Docente {
  return {
    id,
    nombre: String(d.nombre ?? ''),
    correo: String(d.correo ?? ''),
    cubiculo: String(d.cubiculo ?? ''),
    asignaturas: Array.isArray(d.asignaturas) ? (d.asignaturas as string[]) : [],
    disponibilidad: (d.disponibilidad as Docente['disponibilidad']) ?? {},
  };
}

/** READ: catálogo de docentes. */
export async function listarDocentes(): Promise<Docente[]> {
  const snap = await getDocs(query(collection(db, 'docentes'), orderBy('nombre')));
  return snap.docs.map((d) => aDocente(d.id, d.data()));
}

export async function obtenerDocente(id: string): Promise<Docente | null> {
  const snap = await getDoc(doc(db, 'docentes', id));
  return snap.exists() ? aDocente(snap.id, snap.data()) : null;
}
