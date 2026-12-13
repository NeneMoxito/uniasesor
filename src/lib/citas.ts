import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';

import { auth, db } from './firebase';
import { hoyISO } from './fechas';
import type { Cita, Docente } from './types';
import { errorUsuario } from './validacion';

/**
 * Modelo de datos:
 *  - citas/{citaId}: la cita del alumno (solo él puede leerla y modificarla).
 *  - horarios_ocupados/{docenteId_fecha_hora}: "candado" del horario. Su id es único,
 *    así que dos alumnos no pueden reservar el mismo horario (lo valida la transacción
 *    y las reglas de Firestore). No guarda datos personales salvo el uid del dueño.
 */
const colCitas = collection(db, 'citas');

export function idHorario(docenteId: string, fecha: string, hora: string) {
  return `${docenteId}_${fecha}_${hora.replace(':', '')}`;
}

function aCita(id: string, d: Record<string, unknown>): Cita {
  return {
    id,
    alumnoId: String(d.alumnoId ?? ''),
    alumnoNombre: String(d.alumnoNombre ?? ''),
    docenteId: String(d.docenteId ?? ''),
    docenteNombre: String(d.docenteNombre ?? ''),
    asignatura: String(d.asignatura ?? ''),
    fecha: String(d.fecha ?? ''),
    hora: String(d.hora ?? ''),
    tema: String(d.tema ?? ''),
    estado: (d.estado as Cita['estado']) ?? 'programada',
    creadaEn: (d.creadaEn as Cita['creadaEn']) ?? null,
    actualizadaEn: (d.actualizadaEn as Cita['actualizadaEn']) ?? null,
  };
}

function uidActual(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw errorUsuario('Tu sesión expiró. Vuelve a iniciar sesión.');
  return uid;
}

/** Una cita programada cuya fecha ya pasó se muestra como completada. */
export function estadoVisible(c: Cita): Cita['estado'] {
  return c.estado === 'programada' && c.fecha < hoyISO() ? 'completada' : c.estado;
}

/** READ en tiempo real: citas del alumno autenticado, ordenadas por fecha y hora. */
export function escucharMisCitas(cb: (citas: Cita[]) => void, onError: (e: unknown) => void) {
  const q = query(colCitas, where('alumnoId', '==', uidActual()));
  return onSnapshot(
    q,
    (snap) => {
      const citas = snap.docs.map((d) => aCita(d.id, d.data()));
      citas.sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`));
      cb(citas);
    },
    onError,
  );
}

export function escucharCita(id: string, cb: (cita: Cita | null) => void, onError: (e: unknown) => void) {
  return onSnapshot(doc(db, 'citas', id), (snap) => cb(snap.exists() ? aCita(snap.id, snap.data()) : null), onError);
}

export async function obtenerCita(id: string): Promise<Cita | null> {
  const snap = await getDoc(doc(db, 'citas', id));
  return snap.exists() ? aCita(snap.id, snap.data()) : null;
}

/** READ: horas ya reservadas de un docente en una fecha. */
export async function horasOcupadas(docenteId: string, fecha: string): Promise<Set<string>> {
  const q = query(
    collection(db, 'horarios_ocupados'),
    where('docenteId', '==', docenteId),
    where('fecha', '==', fecha),
  );
  const snap = await getDocs(q);
  return new Set(snap.docs.map((d) => String(d.data().hora)));
}

interface NuevaCita {
  docente: Docente;
  asignatura: string;
  fecha: string;
  hora: string;
  tema: string;
  alumnoNombre: string;
}

/** CREATE: agenda una cita y bloquea el horario en una sola transacción. */
export async function crearCita(datos: NuevaCita): Promise<string> {
  const uid = uidActual();
  const refCita = doc(colCitas);
  const refHorario = doc(db, 'horarios_ocupados', idHorario(datos.docente.id, datos.fecha, datos.hora));

  await runTransaction(db, async (tx) => {
    const ocupado = await tx.get(refHorario);
    if (ocupado.exists()) throw errorUsuario('Ese horario acaba de ser reservado. Elige otro.');
    tx.set(refHorario, {
      docenteId: datos.docente.id,
      fecha: datos.fecha,
      hora: datos.hora,
      alumnoId: uid,
      citaId: refCita.id,
    });
    tx.set(refCita, {
      alumnoId: uid,
      alumnoNombre: datos.alumnoNombre,
      docenteId: datos.docente.id,
      docenteNombre: datos.docente.nombre,
      asignatura: datos.asignatura,
      fecha: datos.fecha,
      hora: datos.hora,
      tema: datos.tema.trim(),
      estado: 'programada',
      creadaEn: serverTimestamp(),
      actualizadaEn: serverTimestamp(),
    });
  });
  return refCita.id;
}

/** UPDATE: reprograma la cita (libera el horario anterior y bloquea el nuevo). */
export async function reprogramarCita(cita: Cita, fecha: string, hora: string, tema: string) {
  uidActual();
  const refCita = doc(db, 'citas', cita.id);
  const refAnterior = doc(db, 'horarios_ocupados', idHorario(cita.docenteId, cita.fecha, cita.hora));
  const refNuevo = doc(db, 'horarios_ocupados', idHorario(cita.docenteId, fecha, hora));
  const mismoHorario = refAnterior.id === refNuevo.id;

  await runTransaction(db, async (tx) => {
    if (!mismoHorario) {
      const ocupado = await tx.get(refNuevo);
      if (ocupado.exists()) throw errorUsuario('Ese horario ya está ocupado. Elige otro.');
      tx.delete(refAnterior);
      tx.set(refNuevo, { docenteId: cita.docenteId, fecha, hora, alumnoId: cita.alumnoId, citaId: cita.id });
    }
    tx.update(refCita, { fecha, hora, tema: tema.trim(), estado: 'programada', actualizadaEn: serverTimestamp() });
  });
}

/** UPDATE: cancela la cita y libera el horario para otros alumnos. */
export async function cancelarCita(cita: Cita) {
  const refCita = doc(db, 'citas', cita.id);
  const refHorario = doc(db, 'horarios_ocupados', idHorario(cita.docenteId, cita.fecha, cita.hora));
  await runTransaction(db, async (tx) => {
    tx.update(refCita, { estado: 'cancelada', actualizadaEn: serverTimestamp() });
    tx.delete(refHorario);
  });
}

/** DELETE: borra la cita del historial (si seguía programada también libera el horario). */
export async function eliminarCita(cita: Cita) {
  if (cita.estado === 'programada' && cita.fecha >= hoyISO()) {
    await runTransaction(db, async (tx) => {
      tx.delete(doc(db, 'horarios_ocupados', idHorario(cita.docenteId, cita.fecha, cita.hora)));
      tx.delete(doc(db, 'citas', cita.id));
    });
  } else {
    await deleteDoc(doc(db, 'citas', cita.id));
  }
}
