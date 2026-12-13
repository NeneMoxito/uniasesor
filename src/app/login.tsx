import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colores } from '@/components/tema';
import { Boton, Campo, Mensaje, estilos } from '@/components/ui';
import { iniciarSesion } from '@/lib/usuarios';
import { mensajeError, validarCorreo } from '@/lib/validacion';

export default function Login() {
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function entrar() {
    const errCorreo = validarCorreo(correo);
    if (errCorreo) return setError(errCorreo);
    if (!contrasena) return setError('Escribe tu contraseña.');
    setError(null);
    setCargando(true);
    try {
      await iniciarSesion(correo, contrasena);
      // Al cambiar la sesión, el layout raíz redirige a Inicio.
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargando(false);
    }
  }

  return (
    <SafeAreaView style={[estilos.pantalla, { backgroundColor: colores.primario }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', marginBottom: 28 }}>
            <View style={{ width: 72, height: 72, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 30, fontWeight: '800', color: colores.primario }}>UA</Text>
            </View>
            <Text style={{ color: '#FFFFFF', fontSize: 28, fontWeight: '800', marginTop: 12 }}>UniAsesor</Text>
            <Text style={{ color: colores.primarioClaro, fontSize: 15 }}>Avisos y asesorías en un solo lugar</Text>
          </View>
          <View style={[estilos.tarjeta, { padding: 20 }]}>
            <Mensaje texto={error} />
            <Campo
              etiqueta="Correo institucional"
              value={correo}
              onChangeText={setCorreo}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              placeholder="alumno@universidad.mx"
            />
            <Campo
              etiqueta="Contraseña"
              value={contrasena}
              onChangeText={setContrasena}
              secureTextEntry
              autoComplete="password"
              placeholder="••••••••"
            />
            <Boton titulo="Entrar" onPress={entrar} cargando={cargando} />
            <Link href="/registro" style={{ textAlign: 'center', color: colores.acento, marginTop: 12, fontSize: 15 }}>
              ¿No tienes cuenta? Regístrate
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
