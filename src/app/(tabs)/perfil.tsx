import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';

import { colores } from '@/components/tema';
import { Boton, Insignia, Mensaje, Tarjeta, estilos } from '@/components/ui';
import { useSesion } from '@/lib/auth-context';
import { cargarDatosDeEjemplo, hayDatos } from '@/lib/seed';
import { cerrarSesion } from '@/lib/usuarios';
import { mensajeError } from '@/lib/validacion';

export default function Perfil() {
  const { perfil, usuarioAuth } = useSesion();
  const [mensaje, setMensaje] = useState<{ texto: string; tipo: 'error' | 'exito' } | null>(null);
  const [cargando, setCargando] = useState(false);

  const nombre = perfil?.nombre || usuarioAuth?.displayName || 'Usuario';
  const iniciales = nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  async function sembrar() {
    setCargando(true);
    try {
      if (await hayDatos()) {
        setMensaje({ texto: 'Ya existen docentes registrados; no se duplicaron datos.', tipo: 'exito' });
      } else {
        await cargarDatosDeEjemplo();
        setMensaje({ texto: 'Se cargaron docentes y avisos de ejemplo.', tipo: 'exito' });
      }
    } catch (e) {
      setMensaje({ texto: mensajeError(e), tipo: 'error' });
    } finally {
      setCargando(false);
    }
  }

  function salir() {
    Alert.alert('Cerrar sesión', '¿Seguro que deseas salir?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Salir', style: 'destructive', onPress: () => cerrarSesion() },
    ]);
  }

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
      <View style={{ alignItems: 'center', marginBottom: 20 }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: colores.primario, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#FFFFFF', fontSize: 30, fontWeight: '800' }}>{iniciales}</Text>
        </View>
        <Text style={{ fontSize: 20, fontWeight: '800', marginTop: 10 }}>{nombre}</Text>
        <Text style={estilos.textoSuave}>{perfil?.correo || usuarioAuth?.email}</Text>
        <Text style={[estilos.textoSuave, { marginBottom: 6 }]}>{perfil?.carrera}</Text>
        <Insignia texto={perfil?.rol ?? 'estudiante'} />
      </View>
      <Mensaje texto={mensaje?.texto ?? null} tipo={mensaje?.tipo} />

      <Tarjeta onPress={() => router.push('/editar-perfil')}>
        <Text style={{ fontSize: 16, fontWeight: '600' }}>✏️  Editar mis datos</Text>
      </Tarjeta>
      <Tarjeta onPress={() => router.push('/notificaciones')}>
        <Text style={{ fontSize: 16, fontWeight: '600' }}>🔔  Configuración de notificaciones</Text>
      </Tarjeta>

      {perfil?.rol === 'docente' ? (
        <Tarjeta>
          <Text style={{ fontSize: 16, fontWeight: '700', marginBottom: 6 }}>Herramientas de docente</Text>
          <Boton titulo="Publicar aviso" variante="secundario" onPress={() => router.push('/aviso-editor')} />
          <Boton titulo="Cargar datos de ejemplo" variante="secundario" cargando={cargando} onPress={sembrar} />
        </Tarjeta>
      ) : null}

      <Boton titulo="Cerrar sesión" variante="peligro" onPress={salir} estilo={{ marginTop: 12 }} />
      <Text style={[estilos.textoSuave, { textAlign: 'center', marginTop: 16 }]}>UniAsesor v1.0.0</Text>
    </ScrollView>
  );
}
