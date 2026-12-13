const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function aISO(fecha: Date): string {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function deISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function hoyISO(): string {
  return aISO(new Date());
}

export function formatoLargo(iso: string): string {
  const f = deISO(iso);
  return `${DIAS[f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()]}`;
}

export function formatoCorto(iso: string): { dia: string; numero: string; mes: string } {
  const f = deISO(iso);
  return { dia: DIAS[f.getDay()].slice(0, 3), numero: String(f.getDate()), mes: MESES[f.getMonth()] };
}

/** Próximos días hábiles (desde mañana) en los que el docente tiene horarios. */
export function proximosDias(disponibilidad: Record<string, string[]>, cantidad = 10): string[] {
  const dias: string[] = [];
  const cursor = new Date();
  for (let i = 0; i < 30 && dias.length < cantidad; i++) {
    cursor.setDate(cursor.getDate() + 1);
    const horas = disponibilidad[String(cursor.getDay())];
    if (horas && horas.length) dias.push(aISO(cursor));
  }
  return dias;
}

export function nombreDia(numero: string): string {
  return DIAS[Number(numero)] ?? numero;
}

export function fechaHora(ts: { toDate: () => Date } | null | undefined): string {
  if (!ts) return '';
  const f = ts.toDate();
  return `${f.getDate()} ${MESES[f.getMonth()]} ${f.getFullYear()}`;
}
