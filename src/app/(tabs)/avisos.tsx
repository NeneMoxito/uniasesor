import { router, useNavigation } from 'expo-router';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { FlatList, ScrollView, Text } from 'react-native';

import { Chip, Insignia, Mensaje, Tarjeta, Vacio, estilos } from '@/components/ui';
import { useSesion } from '@/lib/auth-context';
import { escucharAvisos } from '@/lib/avisos';
import { fechaHora } from '@/lib/fechas';
import { CATEGORIAS_AVISO, type Aviso } from '@/lib/types';
import { mensajeError } from '@/lib/validacion';

export default function Avisos() {
  const { perfil } = useSesion();
  const navigation = useNavigation();
  const [avisos, setAvisos] = useState<Aviso[] | null>(null);
  const [filtro, setFiltro] = useState<string>('Todos');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => escucharAvisos(setAvisos, (e) => setError(mensajeError(e))), []);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight:
        perfil?.rol === 'docente'
          ? () => (
              <Text style={{ color: '#FFFFFF', fontWeight: '700', marginRight: 16 }} onPress={() => router.push('/aviso-editor')}>
                + Nuevo
              </Text>
            )
          : undefined,
    });
  }, [navigation, perfil?.rol]);

  const visibles = useMemo(
    () => (avisos ?? []).filter((a) => filtro === 'Todos' || a.categoria === filtro),
    [avisos, filtro],
  );

  return (
    <FlatList
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      data={visibles}
      keyExtractor={(a) => a.id}
      ListHeaderComponent={
        <>
          <Mensaje texto={error} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
            {['Todos', ...CATEGORIAS_AVISO].map((c) => (
              <Chip key={c} texto={c} activo={filtro === c} onPress={() => setFiltro(c)} />
            ))}
          </ScrollView>
        </>
      }
      ListEmptyComponent={avisos ? <Vacio texto="No hay avisos en esta categoría." /> : <Vacio texto="Cargando avisos…" />}
      renderItem={({ item }) => (
        <Tarjeta onPress={() => router.push(`/aviso/${item.id}`)}>
          <Insignia texto={item.categoria} />
          <Text style={{ fontSize: 16, fontWeight: '700', marginTop: 6 }}>{item.titulo}</Text>
          <Text style={estilos.textoSuave}>
            {item.area} · {fechaHora(item.creadoEn)}
          </Text>
          <Text numberOfLines={2} style={{ marginTop: 6 }}>
            {item.contenido}
          </Text>
        </Tarjeta>
      )}
    />
  );
}
