import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useLayoutEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Boton, Campo, Chip, Mensaje, estilos } from '@/components/ui';
import { actualizarAviso, crearAviso, obtenerAviso } from '@/lib/avisos';
import { CATEGORIAS_AVISO, type CategoriaAviso } from '@/lib/types';
import { mensajeError, validarTexto } from '@/lib/validacion';

/** Formulario para crear (sin id) o actualizar (con id) un aviso. Solo visible para docentes. */
export default function EditorAviso() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const navigation = useNavigation();
  const [titulo, setTitulo] = useState('');
  const [area, setArea] = useState('');
  const [contenido, setContenido] = useState('');
  const [categoria, setCategoria] = useState<CategoriaAviso>('Académico');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: id ? 'Editar aviso' : 'Nuevo aviso' });
  }, [id, navigation]);

  useEffect(() => {
    if (!id) return;
    obtenerAviso(id)
      .then((a) => {
        if (!a) return;
        setTitulo(a.titulo);
        setArea(a.area);
        setContenido(a.contenido);
        setCategoria(a.categoria);
      })
      .catch((e) => setError(mensajeError(e)));
  }, [id]);

  async function guardar() {
    const err =
      validarTexto(titulo, 'Título', 5, 120) ?? validarTexto(area, 'Área emisora', 3, 80) ?? validarTexto(contenido, 'Contenido', 10, 2000);
    if (err) return setError(err);
    setError(null);
    setGuardando(true);
    try {
      const datos = { titulo, area, contenido, categoria };
      if (id) await actualizarAviso(id, datos);
      else await crearAviso(datos);
      router.back();
    } catch (e) {
      setError(mensajeError(e));
      setGuardando(false);
    }
  }

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
      <Mensaje texto={error} />
      <Campo etiqueta="Título" value={titulo} onChangeText={setTitulo} maxLength={120} />
      <Campo etiqueta="Área emisora" value={area} onChangeText={setArea} maxLength={80} placeholder="Coordinación académica" />
      <View style={[estilos.filaEnvolver, { marginBottom: 8 }]}>
        {CATEGORIAS_AVISO.map((c) => (
          <Chip key={c} texto={c} activo={categoria === c} onPress={() => setCategoria(c)} />
        ))}
      </View>
      <Campo etiqueta="Contenido" value={contenido} onChangeText={setContenido} multiline maxLength={2000} />
      <Boton titulo={id ? 'Guardar cambios' : 'Publicar aviso'} onPress={guardar} cargando={guardando} />
    </ScrollView>
  );
}
