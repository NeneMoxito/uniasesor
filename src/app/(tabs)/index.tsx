import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { colores } from '@/components/tema';
import { Boton, Insignia, Mensaje, Tarjeta, Vacio, estilos } from '@/components/ui';
import { useSesion } from '@/lib/auth-context';
import { escucharAvisos } from '@/lib/avisos';
import { escucharMisCitas, estadoVisible } from '@/lib/citas';
import { fechaHora, formatoLargo } from '@/lib/fechas';
import { resumirAvisoConIA } from '@/lib/ia';
import type { Aviso, Cita } from '@/lib/types';
import { mensajeError } from '@/lib/validacion';

export default function Inicio() {
  const { perfil, usuarioAuth } = useSesion();
  const [citas, setCitas] = useState<Cita[]>([]);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [resumen, setResumen] = useState<string | null>(null);
  const [resumiendo, setResumiendo] = useState(false);

  useEffect(() => escucharMisCitas(setCitas, (e) => setError(mensajeError(e))), []);
  useEffect(() => escucharAvisos(setAvisos, (e) => setError(mensajeError(e)), 3), []);

  const proxima = useMemo(() => citas.find((c) => estadoVisible(c) === 'programada'), [citas]);
  const nombre = (perfil?.nombre || usuarioAuth?.displayName || '').split(' ')[0];

  async function resumir(aviso: Aviso) {
    setResumiendo(true);
    setResumen(null);
    try {
      setResumen(await resumirAvisoConIA(aviso.titulo, aviso.contenido));
    } catch (e) {
      setResumen(mensajeError(e));
    } finally {
      setResumiendo(false);
    }
  }

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
      <Text style={{ fontSize: 24, fontWeight: '800', color: colores.texto }}>Hola{nombre ? `, ${nombre}` : ''} 👋</Text>
      <Text style={[estilos.textoSuave, { marginBottom: 16 }]}>Este es tu resumen del día.</Text>
      <Mensaje texto={error} />

      <Text style={estilos.subtitulo}>Próxima asesoría</Text>
      {proxima ? (
        <Tarjeta onPress={() => router.push(`/cita/${proxima.id}`)} estilo={{ borderLeftWidth: 4, borderLeftColor: colores.acento }}>
          <Text style={{ fontSize: 16, fontWeight: '700' }}>{proxima.docenteNombre}</Text>
          <Text style={estilos.textoSuave}>{proxima.asignatura}</Text>
          <Text style={{ marginTop: 6, color: colores.primario, fontWeight: '600' }}>
            {formatoLargo(proxima.fecha)} · {proxima.hora} h
          </Text>
        </Tarjeta>
      ) : (
        <Tarjeta>
          <Text style={estilos.textoSuave}>No tienes asesorías programadas.</Text>
          <Boton titulo="Agendar una asesoría" variante="secundario" onPress={() => router.push('/asesorias')} estilo={{ marginTop: 10 }} />
        </Tarjeta>
      )}

      <View style={[estilos.fila, { justifyContent: 'space-between' }]}>
        <Text style={estilos.subtitulo}>Avisos recientes</Text>
        <Text style={{ color: colores.acento, fontWeight: '600' }} onPress={() => router.push('/avisos')}>
          Ver todos
        </Text>
      </View>
      {avisos.length === 0 ? <Vacio texto="Sin avisos por ahora." /> : null}
      {avisos.map((a) => (
        <Tarjeta key={a.id} onPress={() => router.push(`/aviso/${a.id}`)}>
          <Insignia texto={a.categoria} />
          <Text style={{ fontSize: 16, fontWeight: '700', marginTop: 6 }}>{a.titulo}</Text>
          <Text style={estilos.textoSuave}>
            {a.area} · {fechaHora(a.creadoEn)}
          </Text>
        </Tarjeta>
      ))}

      {avisos[0] ? (
        <Tarjeta estilo={{ backgroundColor: colores.iaClaro, borderColor: colores.iaClaro }}>
          <Text style={{ fontWeight: '700', color: colores.ia }}>✨ Resumen con Gemini</Text>
          <Text style={[estilos.textoSuave, { marginVertical: 6 }]}>
            {resumen ?? 'Pide a la IA un resumen en una frase del aviso más reciente.'}
          </Text>
          <Boton titulo="Resumir último aviso" variante="ia" cargando={resumiendo} onPress={() => resumir(avisos[0])} />
        </Tarjeta>
      ) : null}
    </ScrollView>
  );
}
