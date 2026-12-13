import type { Timestamp } from 'firebase/firestore';

export type Rol = 'estudiante' | 'docente';

export interface PreferenciasNotificacion {
  avisos: boolean;
  recordatorios: boolean;
  silencioInicio: string; // "22:00"
  silencioFin: string; // "07:00"
}

export interface Usuario {
  uid: string;
  nombre: string;
  correo: string;
  carrera: string;
  rol: Rol;
  preferencias: PreferenciasNotificacion;
}

export const CATEGORIAS_AVISO = ['Académico', 'Becas', 'Trámites', 'Eventos', 'Urgente'] as const;
export type CategoriaAviso = (typeof CATEGORIAS_AVISO)[number];

export interface Aviso {
  id: string;
  titulo: string;
  categoria: CategoriaAviso;
  area: string;
  contenido: string;
  autorId: string;
  creadoEn: Timestamp | null;
  actualizadoEn?: Timestamp | null;
}

/** Disponibilidad semanal: clave = día de la semana (1 = lunes ... 5 = viernes). */
export type Disponibilidad = Record<string, string[]>;

export interface Docente {
  id: string;
  nombre: string;
  correo: string;
  cubiculo: string;
  asignaturas: string[];
  disponibilidad: Disponibilidad;
}

export type EstadoCita = 'programada' | 'cancelada' | 'completada';

export interface Cita {
  id: string;
  alumnoId: string;
  alumnoNombre: string;
  docenteId: string;
  docenteNombre: string;
  asignatura: string;
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:mm
  tema: string;
  estado: EstadoCita;
  creadaEn: Timestamp | null;
  actualizadaEn: Timestamp | null;
}
