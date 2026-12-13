import { collection, doc, getDocs, limit, query, serverTimestamp, writeBatch } from 'firebase/firestore';

import { auth, db } from './firebase';

/** Datos de ejemplo para demostrar la app. Solo un usuario con rol "docente" puede cargarlos (reglas). */
const DOCENTES = [
  {
    id: 'doc-ramirez',
    nombre: 'Mtra. Laura Ramírez',
    correo: 'laura.ramirez@universidad.mx',
    cubiculo: 'Edificio B, cubículo 12',
    asignaturas: ['Programación Móvil', 'Desarrollo Web'],
    disponibilidad: { '1': ['10:00', '11:00', '12:00'], '3': ['16:00', '17:00'], '5': ['09:00', '10:00'] },
  },
  {
    id: 'doc-gonzalez',
    nombre: 'Mtro. Ernesto Salas',
    correo: 'ernesto.salas@universidad.mx',
    cubiculo: 'Edificio A, cubículo 4',
    asignaturas: ['Bases de Datos', 'Ingeniería de Software'],
    disponibilidad: { '2': ['08:00', '09:00'], '4': ['12:00', '13:00', '14:00'] },
  },
  {
    id: 'doc-martinez',
    nombre: 'Dra. Sofía Martínez',
    correo: 'sofia.martinez@universidad.mx',
    cubiculo: 'Edificio C, cubículo 7',
    asignaturas: ['Matemáticas Discretas', 'Estadística'],
    disponibilidad: { '1': ['15:00', '16:00'], '2': ['11:00', '12:00'], '4': ['10:00'] },
  },
];

const AVISOS = [
  {
    titulo: 'Cambio de aula: Programación Móvil',
    categoria: 'Académico',
    area: 'Coordinación de Ingeniería',
    contenido:
      'A partir del lunes, la clase de Programación Móvil del grupo 8A se impartirá en el laboratorio L-3 del edificio B, en el mismo horario.',
  },
  {
    titulo: 'Convocatoria de becas de excelencia',
    categoria: 'Becas',
    area: 'Servicios Escolares',
    contenido:
      'Se abre la convocatoria de becas de excelencia académica. Requisitos: promedio mínimo de 9.0 y estar inscrito. Entrega de documentos en ventanilla hasta el viernes 18.',
  },
  {
    titulo: 'Fecha límite de reinscripción',
    categoria: 'Trámites',
    area: 'Control Escolar',
    contenido: 'El periodo de reinscripción en línea cierra el 20 del presente mes a las 23:59 horas.',
  },
];

export async function hayDatos(): Promise<boolean> {
  const snap = await getDocs(query(collection(db, 'docentes'), limit(1)));
  return !snap.empty;
}

export async function cargarDatosDeEjemplo() {
  const lote = writeBatch(db);
  for (const { id, ...d } of DOCENTES) lote.set(doc(db, 'docentes', id), d);
  for (const a of AVISOS) {
    lote.set(doc(collection(db, 'avisos')), {
      ...a,
      autorId: auth.currentUser?.uid,
      creadoEn: serverTimestamp(),
      actualizadoEn: serverTimestamp(),
    });
  }
  await lote.commit();
}
