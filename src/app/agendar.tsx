import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { colores } from '@/components/tema';
import { Boton, Campo, Cargando, Chip, Mensaje, Vacio, estilos } from '@/components/ui';
import { useSesion } from '@/lib/auth-context';
import { crearCita, horasOcupadas, obtenerCita, reprogramarCita } from '@/lib/citas';
import { obtenerDocente } from '@/lib/docentes';
import { deISO, formatoCorto, formatoLargo, proximosDias } from '@/lib/fechas';
import { mejorarTemaConIA } from '@/lib/ia';
import type { Cita, Docente } from '@/lib/types';
import { mensajeError, validarTexto } from '@/lib/validacion';

/**
 * Agendar (CREATE) o reprogramar (UPDATE) una asesoría.
 * - /agendar?docenteId=X          -> nueva cita
 * - /agendar?docenteId=X&citaId=Y -> reprogramar la cita Y
 */
export default function Agendar() {
  const { docenteId, citaId } = useLocalSearchParams<{ docenteId: string; citaId?: string }>();
  const { perfil, usuarioAuth } = useSesion();
  const navigation = useNavigation();

  const [docente, setDocente] = useState<Docente | null | undefined>(undefined);
  const [citaOriginal, setCitaOriginal] = useState<Cita | null>(null);
  const [fecha, setFecha] = useState<string | null>(null);
  const [hora, setHora] = useState<string | null>(null);
  const [asignatura, setAsignatura] = useState<string | null>(null);
  const [tema, setTema] = useState('');
  const [ocupadas, setOcupadas] = useState<Set<string>>(new Set());
  const [cargandoHoras, setCargandoHoras] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [pensandoIA, setPensandoIA] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: citaId ? 'Reprogramar cita' : 'Agendar asesoría' });
  }, [citaId, navigation]);

  useEffect(() => {
    (async () => {
      try {
        const d = await obtenerDocente(String(docenteId));
        setDocente(d);
        setAsignatura(d?.asignaturas[0] ?? null);
        if (citaId) {
          const c = await obtenerCita(citaId);
          if (c) {
            setCitaOriginal(c);
            setTema(c.tema);
            setAsignatura(c.asignatura);
          }
        }
      } catch (e) {
        setError(mensajeError(e));
        setDocente(null);
      }
    })();
  }, [docenteId, citaId]);

  const dias = useMemo(() => (docente ? proximosDias(docente.disponibilidad) : []), [docente]);

  function elegirFecha(d: string) {
    if (!docente) return;
    setFecha(d);
    setHora(null);
    setCargandoHoras(true);
    horasOcupadas(docente.id, d)
      .then(setOcupadas)
      .catch((e) => setError(mensajeError(e)))
      .finally(() => setCargandoHoras(false));
  }

  const horasDelDia = useMemo(() => {
    if (!docente || !fecha) return [];
    return docente.disponibilidad[String(deISO(fecha).getDay())] ?? [];
  }, [docente, fecha]);

  /** El horario actual de la cita que se reprograma no cuenta como ocupado. */
  function estaOcupada(h: string) {
    if (citaOriginal && citaOriginal.fecha === fecha && citaOriginal.hora === h) return false;
    return ocupadas.has(h);
  }

  async function sugerirConIA() {
    setPensandoIA(true);
    setError(null);
    try {
      setTema(await mejorarTemaConIA(tema, asignatura ?? 'general'));
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setPensandoIA(false);
    }
  }

  async function confirmar() {
    if (!docente) return;
    const err =
      (!asignatura ? 'Elige la asignatura.' : null) ??
      (!fecha ? 'Elige una fecha.' : null) ??
      (!hora ? 'Elige un horario.' : null) ??
      validarTexto(tema, 'Tema', 5, 300);
    if (err) return setError(err);
    setError(null);
    setGuardando(true);
    try {
      let id: string;
      if (citaOriginal) {
        await reprogramarCita(citaOriginal, fecha!, hora!, tema);
        id = citaOriginal.id;
      } else {
        id = await crearCita({
          docente,
          asignatura: asignatura!,
          fecha: fecha!,
          hora: hora!,
          tema,
          alumnoNombre: perfil?.nombre || usuarioAuth?.displayName || 'Estudiante',
        });
      }
      router.replace(`/confirmacion?citaId=${id}&reprogramada=${citaOriginal ? '1' : '0'}`);
    } catch (e) {
      setError(mensajeError(e));
      setGuardando(false);
      if (fecha) horasOcupadas(docente.id, fecha).then(setOcupadas).catch(() => {});
    }
  }

  if (docente === undefined) return <Cargando />;
  if (!docente) return <Vacio texto={error ?? 'Docente no encontrado.'} />;

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 18, fontWeight: '800' }}>{docente.nombre}</Text>
      {citaOriginal ? (
        <Text style={estilos.textoSuave}>
          Cita actual: {formatoLargo(citaOriginal.fecha)} · {citaOriginal.hora} h
        </Text>
      ) : null}
      <Mensaje texto={error} />

      <Text style={estilos.subtitulo}>1. Asignatura</Text>
      <View style={estilos.filaEnvolver}>
        {docente.asignaturas.map((a) => (
          <Chip key={a} texto={a} activo={asignatura === a} onPress={() => !citaOriginal && setAsignatura(a)} />
        ))}
      </View>

      <Text style={estilos.subtitulo}>2. Fecha</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {dias.map((d) => {
          const f = formatoCorto(d);
          const activo = d === fecha;
          return (
            <Pressable
              key={d}
              onPress={() => elegirFecha(d)}
              style={{
                width: 64,
                paddingVertical: 10,
                marginRight: 8,
                borderRadius: 12,
                alignItems: 'center',
                backgroundColor: activo ? colores.primario : '#FFFFFF',
                borderWidth: 1,
                borderColor: activo ? colores.primario : colores.borde,
              }}
            >
              <Text style={{ color: activo ? '#FFF' : colores.textoSuave, fontSize: 12 }}>{f.dia}</Text>
              <Text style={{ color: activo ? '#FFF' : colores.texto, fontSize: 20, fontWeight: '800' }}>{f.numero}</Text>
              <Text style={{ color: activo ? '#FFF' : colores.textoSuave, fontSize: 12 }}>{f.mes}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={estilos.subtitulo}>3. Horario</Text>
      {!fecha ? <Text style={estilos.textoSuave}>Selecciona primero una fecha.</Text> : null}
      {cargandoHoras ? <ActivityIndicator color={colores.primario} /> : null}
      {fecha && !cargandoHoras ? (
        <View style={estilos.filaEnvolver}>
          {horasDelDia.map((h) => {
            const ocupada = estaOcupada(h);
            return (
              <Chip key={h} texto={ocupada ? `${h} (ocupado)` : h} activo={hora === h} onPress={() => !ocupada && setHora(h)} />
            );
          })}
        </View>
      ) : null}

      <Text style={estilos.subtitulo}>4. Tema de la asesoría</Text>
      <Campo
        etiqueta="¿En qué necesitas apoyo?"
        value={tema}
        onChangeText={setTema}
        multiline
        maxLength={300}
        placeholder="Ej. no entiendo cómo usar useEffect para cargar datos"
      />
      <Boton titulo="✨ Mejorar redacción con Gemini" variante="ia" cargando={pensandoIA} onPress={sugerirConIA} />
      <Boton titulo={citaOriginal ? 'Guardar nueva fecha' : 'Confirmar cita'} onPress={confirmar} cargando={guardando} estilo={{ marginTop: 12 }} />
    </ScrollView>
  );
}
