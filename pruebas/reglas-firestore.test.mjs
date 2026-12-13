/**
 * Pruebas dinámicas de las reglas de seguridad de Firestore.
 * Se ejecutan contra el emulador local de Firebase con:  npm run test:reglas
 */
import { after, before, beforeEach, describe, test } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, getDocs, collection, query, setDoc, updateDoc, where } from 'firebase/firestore';

let env;
const ANA = 'alumna-ana';
const BETO = 'alumno-beto';
const PROFE = 'docente-laura';

const cita = (alumnoId, extra = {}) => ({
  alumnoId,
  alumnoNombre: 'Ana',
  docenteId: 'doc-ramirez',
  docenteNombre: 'Mtra. Laura Ramírez',
  asignatura: 'Programación Móvil',
  fecha: '2027-01-11',
  hora: '10:00',
  tema: 'Dudas con useEffect',
  estado: 'programada',
  ...extra,
});

const horario = (alumnoId) => ({ docenteId: 'doc-ramirez', fecha: '2027-01-11', hora: '10:00', alumnoId, citaId: 'c1' });

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-uniasesor',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'usuarios', ANA), { nombre: 'Ana López', carrera: 'Sistemas', correo: 'ana@u.mx', rol: 'estudiante' });
    await setDoc(doc(db, 'usuarios', PROFE), { nombre: 'Laura Ramírez', carrera: 'Docencia', correo: 'laura@u.mx', rol: 'docente' });
    await setDoc(doc(db, 'citas', 'c1'), cita(ANA));
    await setDoc(doc(db, 'horarios_ocupados', 'doc-ramirez_2027-01-11_1000'), horario(ANA));
    await setDoc(doc(db, 'avisos', 'a1'), { titulo: 'Aviso de prueba', area: 'Coordinación', contenido: 'Contenido del aviso', categoria: 'Académico' });
  });
});

after(async () => {
  await env?.cleanup();
});

const como = (uid) => env.authenticatedContext(uid).firestore();
const anonimo = () => env.unauthenticatedContext().firestore();

describe('Autenticación obligatoria', () => {
  test('un usuario sin sesión NO puede leer avisos', async () => {
    await assertFails(getDoc(doc(anonimo(), 'avisos', 'a1')));
  });
  test('un usuario sin sesión NO puede leer citas', async () => {
    await assertFails(getDocs(collection(anonimo(), 'citas')));
  });
  test('un usuario autenticado SÍ puede leer avisos', async () => {
    await assertSucceeds(getDoc(doc(como(ANA), 'avisos', 'a1')));
  });
});

describe('Perfiles (escalamiento de privilegios)', () => {
  test('al registrarse NO puede asignarse el rol docente', async () => {
    await assertFails(setDoc(doc(como(BETO), 'usuarios', BETO), { nombre: 'Beto', carrera: 'Sistemas', correo: 'b@u.mx', rol: 'docente' }));
  });
  test('al registrarse SÍ puede crear su perfil de estudiante', async () => {
    await assertSucceeds(setDoc(doc(como(BETO), 'usuarios', BETO), { nombre: 'Beto', carrera: 'Sistemas', correo: 'b@u.mx', rol: 'estudiante' }));
  });
  test('un estudiante NO puede cambiar su rol a docente', async () => {
    await assertFails(updateDoc(doc(como(ANA), 'usuarios', ANA), { rol: 'docente' }));
  });
  test('un estudiante NO puede leer el perfil de otro usuario', async () => {
    await assertFails(getDoc(doc(como(BETO), 'usuarios', ANA)));
  });
});

describe('CRUD de citas', () => {
  test('CREATE: SÍ puede crear una cita propia válida', async () => {
    await assertSucceeds(setDoc(doc(como(BETO), 'citas', 'c2'), cita(BETO, { fecha: '2027-01-12' })));
  });
  test('CREATE: NO puede crear una cita a nombre de otro alumno', async () => {
    await assertFails(setDoc(doc(como(BETO), 'citas', 'c3'), cita(ANA)));
  });
  test('CREATE: NO acepta datos inválidos (tema vacío, hora mal formada)', async () => {
    await assertFails(setDoc(doc(como(BETO), 'citas', 'c4'), cita(BETO, { tema: '' })));
    await assertFails(setDoc(doc(como(BETO), 'citas', 'c5'), cita(BETO, { hora: '25:99' })));
  });
  test('READ: SÍ puede consultar sus propias citas', async () => {
    await assertSucceeds(getDocs(query(collection(como(ANA), 'citas'), where('alumnoId', '==', ANA))));
  });
  test('READ: NO puede leer la cita de otro alumno', async () => {
    await assertFails(getDoc(doc(como(BETO), 'citas', 'c1')));
  });
  test('UPDATE: SÍ puede reprogramar su cita', async () => {
    await assertSucceeds(updateDoc(doc(como(ANA), 'citas', 'c1'), { fecha: '2027-01-13', hora: '11:00' }));
  });
  test('UPDATE: NO puede transferir su cita a otro alumno', async () => {
    await assertFails(updateDoc(doc(como(ANA), 'citas', 'c1'), { alumnoId: BETO }));
  });
  test('UPDATE: NO puede modificar la cita de otro alumno', async () => {
    await assertFails(updateDoc(doc(como(BETO), 'citas', 'c1'), { estado: 'cancelada' }));
  });
  test('DELETE: NO puede borrar la cita de otro alumno', async () => {
    await assertFails(deleteDoc(doc(como(BETO), 'citas', 'c1')));
  });
  test('DELETE: SÍ puede borrar su propia cita', async () => {
    await assertSucceeds(deleteDoc(doc(como(ANA), 'citas', 'c1')));
  });
});

describe('Horarios ocupados (doble reserva)', () => {
  test('SÍ se puede reservar un horario libre con id docente_fecha_hora', async () => {
    await assertSucceeds(
      setDoc(doc(como(BETO), 'horarios_ocupados', 'doc-ramirez_2027-01-12_1100'), { ...horario(BETO), fecha: '2027-01-12', hora: '11:00' }),
    );
  });
  test('NO se puede sobrescribir un horario ya reservado por otro alumno', async () => {
    await assertFails(setDoc(doc(como(BETO), 'horarios_ocupados', 'doc-ramirez_2027-01-11_1000'), horario(BETO)));
  });
  test('NO se puede liberar el horario de otro alumno', async () => {
    await assertFails(deleteDoc(doc(como(BETO), 'horarios_ocupados', 'doc-ramirez_2027-01-11_1000')));
  });
  test('NO se acepta un id de horario que no coincide con docente_fecha_hora', async () => {
    await assertFails(setDoc(doc(como(BETO), 'horarios_ocupados', 'cualquier-id'), { ...horario(BETO), fecha: '2027-01-14' }));
  });
});

describe('Avisos (solo docentes)', () => {
  const aviso = { titulo: 'Nuevo aviso', area: 'Coordinación', contenido: 'Texto de un aviso nuevo', categoria: 'Eventos' };
  test('un estudiante NO puede publicar avisos', async () => {
    await assertFails(setDoc(doc(como(ANA), 'avisos', 'a2'), aviso));
  });
  test('un estudiante NO puede borrar avisos', async () => {
    await assertFails(deleteDoc(doc(como(ANA), 'avisos', 'a1')));
  });
  test('un docente SÍ puede crear, editar y borrar avisos', async () => {
    await assertSucceeds(setDoc(doc(como(PROFE), 'avisos', 'a2'), aviso));
    await assertSucceeds(updateDoc(doc(como(PROFE), 'avisos', 'a2'), { titulo: 'Aviso editado' }));
    await assertSucceeds(deleteDoc(doc(como(PROFE), 'avisos', 'a2')));
  });
  test('un docente NO puede publicar un aviso con categoría inválida', async () => {
    await assertFails(setDoc(doc(como(PROFE), 'avisos', 'a3'), { ...aviso, categoria: 'Spam' }));
  });
});
