import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useLayoutEffect, useState } from 'react';
import { Alert, ScrollView, Text } from 'react-native';

import { colores } from '@/components/tema';
import { Boton, Cargando, Insignia, Mensaje, Vacio, estilos } from '@/components/ui';
import { useSesion } from '@/lib/auth-context';
import { eliminarAviso, obtenerAviso } from '@/lib/avisos';
import { fechaHora } from '@/lib/fechas';
import type { Aviso } from '@/lib/types';
import { mensajeError } from '@/lib/validacion';

export default function DetalleAviso() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { perfil } = useSesion();
  const navigation = useNavigation();
  const [aviso, setAviso] = useState<Aviso | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [borrando, setBorrando] = useState(false);

  useEffect(() => {
    obtenerAviso(String(id))
      .then(setAviso)
      .catch((e) => {
        setError(mensajeError(e));
        setAviso(null);
      });
  }, [id]);

  useLayoutEffect(() => {
    if (aviso) navigation.setOptions({ title: aviso.categoria });
  }, [aviso, navigation]);

  function confirmarBorrado() {
    Alert.alert('Eliminar aviso', 'Esta acción no se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          setBorrando(true);
          try {
            await eliminarAviso(String(id));
            router.back();
          } catch (e) {
            setError(mensajeError(e));
            setBorrando(false);
          }
        },
      },
    ]);
  }

  if (aviso === undefined) return <Cargando />;
  if (!aviso) return <Vacio texto={error ?? 'El aviso ya no existe.'} />;

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
      <Mensaje texto={error} />
      <Insignia texto={aviso.categoria} />
      <Text style={{ fontSize: 22, fontWeight: '800', marginTop: 8, color: colores.texto }}>{aviso.titulo}</Text>
      <Text style={[estilos.textoSuave, { marginBottom: 16 }]}>
        {aviso.area} · {fechaHora(aviso.creadoEn)}
      </Text>
      <Text style={{ fontSize: 16, lineHeight: 24, color: colores.texto }}>{aviso.contenido}</Text>

      {perfil?.rol === 'docente' ? (
        <>
          <Boton titulo="Editar aviso" variante="secundario" onPress={() => router.push(`/aviso-editor?id=${aviso.id}`)} estilo={{ marginTop: 24 }} />
          <Boton titulo="Eliminar aviso" variante="peligro" cargando={borrando} onPress={confirmarBorrado} />
        </>
      ) : null}
    </ScrollView>
  );
}
