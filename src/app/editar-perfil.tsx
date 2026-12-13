import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { Boton, Campo, Mensaje, estilos } from '@/components/ui';
import { useSesion } from '@/lib/auth-context';
import { actualizarPerfil } from '@/lib/usuarios';
import { mensajeError, validarTexto } from '@/lib/validacion';

export default function EditarPerfil() {
  const { perfil, recargarPerfil } = useSesion();
  const [nombre, setNombre] = useState(perfil?.nombre ?? '');
  const [carrera, setCarrera] = useState(perfil?.carrera ?? '');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    const err = validarTexto(nombre, 'Nombre', 3, 80) ?? validarTexto(carrera, 'Carrera', 3, 80);
    if (err) return setError(err);
    if (!perfil) return;
    setGuardando(true);
    try {
      await actualizarPerfil(perfil.uid, { nombre: nombre.trim(), carrera: carrera.trim() });
      await recargarPerfil();
      router.back();
    } catch (e) {
      setError(mensajeError(e));
      setGuardando(false);
    }
  }

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
      <Mensaje texto={error} />
      <Campo etiqueta="Nombre completo" value={nombre} onChangeText={setNombre} maxLength={80} />
      <Campo etiqueta="Carrera" value={carrera} onChangeText={setCarrera} maxLength={80} />
      <Boton titulo="Guardar cambios" onPress={guardar} cargando={guardando} />
    </ScrollView>
  );
}
