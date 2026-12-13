import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { colores } from '@/components/tema';
import { Boton, Cargando, Tarjeta, estilos } from '@/components/ui';
import { escucharCita } from '@/lib/citas';
import { formatoLargo } from '@/lib/fechas';
import type { Cita } from '@/lib/types';

export default function Confirmacion() {
  const { citaId, reprogramada } = useLocalSearchParams<{ citaId: string; reprogramada?: string }>();
  const [cita, setCita] = useState<Cita | null | undefined>(undefined);

  // Se escucha en tiempo real para mostrar siempre la versión confirmada por el servidor
  // (una lectura simple podía devolver la copia en caché previa a la reprogramación).
  useEffect(() => escucharCita(String(citaId), setCita, () => setCita(null)), [citaId]);

  if (cita === undefined) return <Cargando />;

  return (
    <View style={[estilos.pantalla, estilos.contenido, { justifyContent: 'center' }]}>
      <View style={{ alignItems: 'center', marginBottom: 20 }}>
        <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: colores.exitoClaro, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 40, color: colores.exito }}>✓</Text>
        </View>
        <Text style={{ fontSize: 22, fontWeight: '800', marginTop: 12 }}>
          {reprogramada === '1' ? '¡Cita reprogramada!' : '¡Cita agendada!'}
        </Text>
      </View>
      {cita ? (
        <Tarjeta>
          <Text style={{ fontWeight: '700', fontSize: 16 }}>{cita.docenteNombre}</Text>
          <Text style={estilos.textoSuave}>{cita.asignatura}</Text>
          <Text style={{ marginTop: 6, color: colores.primario, fontWeight: '600' }}>
            {formatoLargo(cita.fecha)} · {cita.hora} h
          </Text>
          <Text style={{ marginTop: 6 }}>{cita.tema}</Text>
        </Tarjeta>
      ) : null}
      <Boton titulo="Ver mis citas" onPress={() => router.dismissTo('/citas')} />
    </View>
  );
}
