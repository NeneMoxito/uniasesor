import { useState } from 'react';
import { ScrollView } from 'react-native';

import { Boton, Campo, Mensaje, estilos } from '@/components/ui';
import { useSesion } from '@/lib/auth-context';
import { registrar } from '@/lib/usuarios';
import { mensajeError, validarContrasena, validarCorreo, validarTexto } from '@/lib/validacion';

export default function Registro() {
  const [nombre, setNombre] = useState('');
  const [carrera, setCarrera] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const { recargarPerfil } = useSesion();

  async function crear() {
    const err =
      validarTexto(nombre, 'Nombre', 3, 80) ??
      validarTexto(carrera, 'Carrera', 3, 80) ??
      validarCorreo(correo) ??
      validarContrasena(contrasena) ??
      (contrasena !== confirmar ? 'Las contraseñas no coinciden.' : null);
    if (err) return setError(err);
    setError(null);
    setCargando(true);
    try {
      await registrar(nombre, carrera, correo, contrasena);
      // El perfil se escribe después de crear la cuenta; se vuelve a leer para tenerlo en la sesión.
      await recargarPerfil();
    } catch (e) {
      setError(mensajeError(e));
      setCargando(false);
    }
  }

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
      <Mensaje texto={error} />
      <Campo etiqueta="Nombre completo" value={nombre} onChangeText={setNombre} maxLength={80} />
      <Campo etiqueta="Carrera" value={carrera} onChangeText={setCarrera} maxLength={80} placeholder="Ing. en Sistemas" />
      <Campo etiqueta="Correo institucional" value={correo} onChangeText={setCorreo} autoCapitalize="none" keyboardType="email-address" />
      <Campo etiqueta="Contraseña (mín. 8, letras y números)" value={contrasena} onChangeText={setContrasena} secureTextEntry />
      <Campo etiqueta="Confirmar contraseña" value={confirmar} onChangeText={setConfirmar} secureTextEntry />
      <Boton titulo="Crear cuenta" onPress={crear} cargando={cargando} />
    </ScrollView>
  );
}
