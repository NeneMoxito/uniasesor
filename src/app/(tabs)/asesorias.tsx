import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';

import { Campo, Chip, Mensaje, Tarjeta, Vacio, estilos } from '@/components/ui';
import { listarDocentes } from '@/lib/docentes';
import type { Docente } from '@/lib/types';
import { mensajeError } from '@/lib/validacion';

export default function Asesorias() {
  const [docentes, setDocentes] = useState<Docente[] | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [refrescando, setRefrescando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const lista = await listarDocentes();
      setError(null);
      setDocentes(lista);
    } catch (e) {
      setError(mensajeError(e));
      setDocentes([]);
    }
  }, []);

  useEffect(() => {
    listarDocentes()
      .then(setDocentes)
      .catch((e) => {
        setError(mensajeError(e));
        setDocentes([]);
      });
  }, []);

  const filtrados = useMemo(() => {
    const t = busqueda.trim().toLowerCase();
    if (!t) return docentes ?? [];
    return (docentes ?? []).filter(
      (d) => d.nombre.toLowerCase().includes(t) || d.asignaturas.some((a) => a.toLowerCase().includes(t)),
    );
  }, [docentes, busqueda]);

  return (
    <FlatList
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      data={filtrados}
      keyExtractor={(d) => d.id}
      refreshControl={
        <RefreshControl
          refreshing={refrescando}
          onRefresh={async () => {
            setRefrescando(true);
            await cargar();
            setRefrescando(false);
          }}
        />
      }
      ListHeaderComponent={
        <>
          <Mensaje texto={error} />
          <Campo etiqueta="Buscar docente o asignatura" value={busqueda} onChangeText={setBusqueda} placeholder="Ej. Bases de Datos" />
        </>
      }
      ListEmptyComponent={docentes ? <Vacio texto="No se encontraron docentes." /> : <Vacio texto="Cargando docentes…" />}
      renderItem={({ item }) => (
        <Tarjeta onPress={() => router.push(`/docente/${item.id}`)}>
          <Text style={{ fontSize: 16, fontWeight: '700' }}>{item.nombre}</Text>
          <Text style={[estilos.textoSuave, { marginBottom: 8 }]}>{item.cubiculo}</Text>
          <View style={estilos.filaEnvolver}>
            {item.asignaturas.map((a) => (
              <Chip key={a} texto={a} />
            ))}
          </View>
          <Text style={{ color: '#2563EB', fontWeight: '600' }}>
            {Object.values(item.disponibilidad).reduce((n, h) => n + h.length, 0)} horarios por semana
          </Text>
        </Tarjeta>
      )}
    />
  );
}
