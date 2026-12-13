/** Validaciones de entrada compartidas por las pantallas (las reglas de Firestore repiten las críticas). */

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validarCorreo(correo: string): string | null {
  const limpio = correo.trim().toLowerCase();
  if (!REGEX_CORREO.test(limpio)) return 'Escribe un correo válido.';
  const dominio = (process.env.EXPO_PUBLIC_DOMINIO_INSTITUCIONAL || '').trim().toLowerCase();
  if (dominio && !limpio.endsWith(`@${dominio}`)) {
    return `Usa tu correo institucional (@${dominio}).`;
  }
  return null;
}

export function validarContrasena(contrasena: string): string | null {
  if (contrasena.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
  if (!/[A-Za-z]/.test(contrasena) || !/\d/.test(contrasena)) {
    return 'La contraseña debe combinar letras y números.';
  }
  return null;
}

export function validarTexto(valor: string, campo: string, min: number, max: number): string | null {
  const largo = valor.trim().length;
  if (largo < min) return `${campo}: escribe al menos ${min} caracteres.`;
  if (largo > max) return `${campo}: máximo ${max} caracteres.`;
  return null;
}

/** Traduce los códigos de error de Firebase a mensajes para el usuario sin exponer detalles internos. */
export function mensajeError(error: unknown): string {
  const codigo = (error as { code?: string })?.code ?? '';
  const mapa: Record<string, string> = {
    'auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'auth/invalid-email': 'El correo no es válido.',
    'auth/user-disabled': 'La cuenta está deshabilitada.',
    'auth/email-already-in-use': 'Ya existe una cuenta con ese correo.',
    'auth/weak-password': 'La contraseña es demasiado débil.',
    'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.',
    'auth/network-request-failed': 'Sin conexión. Revisa tu internet.',
    'permission-denied': 'No tienes permiso para realizar esta acción.',
    'unavailable': 'El servicio no está disponible. Intenta más tarde.',
  };
  if (mapa[codigo]) return mapa[codigo];
  if (error instanceof Error && error.message.startsWith('UA:')) return error.message.slice(3);
  return 'Ocurrió un error inesperado. Intenta de nuevo.';
}

/** Error con mensaje pensado para mostrarse al usuario. */
export function errorUsuario(mensaje: string): Error {
  return new Error(`UA:${mensaje}`);
}
