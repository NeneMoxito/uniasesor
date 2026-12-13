import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { colores } from '@/components/tema';
import { Boton, Cargando, Chip, Tarjeta, Vacio, estilos } from '@/components/ui';
import { obtenerDocente } from '@/lib/docentes';
import { nombreDia } from '@/lib/fechas';
import type { Docente } from '@/lib/types';
import { mensajeError } from '@/lib/validacion';

export default function DetalleDocente() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [docente, setDocente] = useState<Docente | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    obtenerDocente(String(id))
      .then(setDocente)
      .catch((e) => {
        setError(mensajeError(e));
        setDocente(null);
      });
  }, [id]);

  if (docente === undefined) return <Cargando />;
  if (!docente) return <Vacio texto={error ?? 'Docente no encontrado.'} />;

  const dias = Object.keys(docente.disponibilidad).sort();

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
      <Text style={{ fontSize: 22, fontWeight: '800', color: colores.texto }}>{docente.nombre}</Text>
      <Text style={estilos.textoSuave}>{docente.correo}</Text>
      <Text style={estilos.textoSuave}>{docente.cubiculo}</Text>

      <Text style={estilos.subtitulo}>Asignaturas</Text>
      <View style={estilos.filaEnvolver}>
        {docente.asignaturas.map((a) => (
          <Chip key={a} texto={a} />
        ))}
      </View>

      <Text style={estilos.subtitulo}>Horarios libres por semana</Text>
      <Tarjeta>
        {dias.map((d) => (
          <View key={d} style={[estilos.fila, { justifyContent: 'space-between', paddingVertical: 6 }]}>
            <Text style={{ fontWeight: '600' }}>{nombreDia(d)}</Text>
            <Text style={estilos.textoSuave}>{docente.disponibilidad[d].join(' · ')}</Text>
          </View>
        ))}
      </Tarjeta>

      <Boton titulo="Agendar asesoría" onPress={() => router.push(`/agendar?docenteId=${docente.id}`)} />
    </ScrollView>
  );
}
