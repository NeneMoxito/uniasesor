import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';

import { colores } from '@/components/tema';
import { Chip, Insignia, Mensaje, Tarjeta, Vacio, estilos } from '@/components/ui';
import { escucharMisCitas, estadoVisible } from '@/lib/citas';
import { formatoCorto } from '@/lib/fechas';
import type { Cita } from '@/lib/types';
import { mensajeError } from '@/lib/validacion';

export default function MisCitas() {
  const [citas, setCitas] = useState<Cita[] | null>(null);
  const [pestana, setPestana] = useState<'proximas' | 'historial'>('proximas');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => escucharMisCitas(setCitas, (e) => setError(mensajeError(e))), []);

  const lista = useMemo(() => {
    const todas = citas ?? [];
    if (pestana === 'proximas') return todas.filter((c) => estadoVisible(c) === 'programada');
    return todas.filter((c) => estadoVisible(c) !== 'programada').reverse();
  }, [citas, pestana]);

  return (
    <FlatList
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      data={lista}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={
        <>
          <Mensaje texto={error} />
          <View style={[estilos.fila, { marginBottom: 8 }]}>
            <Chip texto="Próximas" activo={pestana === 'proximas'} onPress={() => setPestana('proximas')} />
            <Chip texto="Historial" activo={pestana === 'historial'} onPress={() => setPestana('historial')} />
          </View>
        </>
      }
      ListEmptyComponent={
        citas ? (
          <Vacio texto={pestana === 'proximas' ? 'No tienes citas próximas. Agenda una en Asesorías.' : 'Tu historial está vacío.'} />
        ) : (
          <Vacio texto="Cargando citas…" />
        )
      }
      renderItem={({ item }) => {
        const f = formatoCorto(item.fecha);
        return (
          <Tarjeta onPress={() => router.push(`/cita/${item.id}`)} estilo={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 56, alignItems: 'center', marginRight: 14, backgroundColor: colores.primarioClaro, borderRadius: 10, paddingVertical: 6 }}>
              <Text style={{ fontSize: 12, color: colores.primario }}>{f.dia}</Text>
              <Text style={{ fontSize: 22, fontWeight: '800', color: colores.primario }}>{f.numero}</Text>
              <Text style={{ fontSize: 12, color: colores.primario }}>{f.mes}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '700' }}>{item.docenteNombre}</Text>
              <Text style={estilos.textoSuave}>
                {item.asignatura} · {item.hora} h
              </Text>
              <Text numberOfLines={1} style={{ marginVertical: 4 }}>
                {item.tema}
              </Text>
              <Insignia texto={estadoVisible(item)} />
            </View>
          </Tarjeta>
        );
      }}
    />
  );
}
