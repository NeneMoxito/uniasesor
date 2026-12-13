import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';

import { colores } from '@/components/tema';
import { Boton, Cargando, Insignia, Mensaje, Tarjeta, Vacio, estilos } from '@/components/ui';
import { cancelarCita, eliminarCita, escucharCita, estadoVisible } from '@/lib/citas';
import { fechaHora, formatoLargo } from '@/lib/fechas';
import type { Cita } from '@/lib/types';
import { mensajeError } from '@/lib/validacion';

export default function DetalleCita() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [cita, setCita] = useState<Cita | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [trabajando, setTrabajando] = useState(false);

  useEffect(() => escucharCita(String(id), setCita, (e) => setError(mensajeError(e))), [id]);

  if (cita === undefined) return <Cargando />;
  if (!cita) return <Vacio texto={error ?? 'La cita ya no existe.'} />;

  const estado = estadoVisible(cita);
  const actual = cita;

  function confirmarCancelacion() {
    Alert.alert('Cancelar cita', 'El horario quedará libre para otros alumnos.', [
      { text: 'Volver', style: 'cancel' },
      {
        text: 'Cancelar cita',
        style: 'destructive',
        onPress: async () => {
          setTrabajando(true);
          try {
            await cancelarCita(actual);
          } catch (e) {
            setError(mensajeError(e));
          } finally {
            setTrabajando(false);
          }
        },
      },
    ]);
  }

  function confirmarEliminacion() {
    Alert.alert('Eliminar del historial', 'La cita se borrará de forma permanente.', [
      { text: 'Volver', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          setTrabajando(true);
          try {
            await eliminarCita(actual);
            router.back();
          } catch (e) {
            setError(mensajeError(e));
            setTrabajando(false);
          }
        },
      },
    ]);
  }

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
      <Mensaje texto={error} />
      <Tarjeta>
        <Insignia texto={estado} />
        <Text style={{ fontSize: 20, fontWeight: '800', marginTop: 8 }}>{cita.docenteNombre}</Text>
        <Text style={estilos.textoSuave}>{cita.asignatura}</Text>
        <View style={{ marginTop: 12, padding: 12, borderRadius: 10, backgroundColor: colores.primarioClaro }}>
          <Text style={{ color: colores.primario, fontWeight: '700', fontSize: 16 }}>
            {formatoLargo(cita.fecha)} · {cita.hora} h
          </Text>
        </View>
        <Text style={estilos.subtitulo}>Tema</Text>
        <Text style={{ fontSize: 15, lineHeight: 22 }}>{cita.tema}</Text>
        <Text style={[estilos.textoSuave, { marginTop: 12 }]}>
          Creada: {fechaHora(cita.creadaEn)} · Última actualización: {fechaHora(cita.actualizadaEn)}
        </Text>
      </Tarjeta>

      {estado === 'programada' ? (
        <>
          <Boton
            titulo="Reprogramar"
            variante="secundario"
            deshabilitado={trabajando}
            onPress={() => router.push(`/agendar?docenteId=${cita.docenteId}&citaId=${cita.id}`)}
          />
          <Boton titulo="Cancelar cita" variante="peligro" cargando={trabajando} onPress={confirmarCancelacion} />
        </>
      ) : (
        <Boton titulo="Eliminar del historial" variante="peligro" cargando={trabajando} onPress={confirmarEliminacion} />
      )}
    </ScrollView>
  );
}
