import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Text, View } from 'react-native';

import { colores } from '@/components/tema';
import { SesionProvider, useSesion } from '@/lib/auth-context';
import { firebaseConfigurado } from '@/lib/firebase';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Navegacion() {
  const { cargando, usuarioAuth } = useSesion();

  useEffect(() => {
    if (!cargando) SplashScreen.hideAsync().catch(() => {});
  }, [cargando]);

  if (cargando) return null; // La pantalla de bienvenida sigue visible mientras se verifica la sesión.

  const conSesion = Boolean(usuarioAuth);
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colores.primario },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colores.fondo },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Protected guard={!conSesion}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="registro" options={{ title: 'Crear cuenta' }} />
      </Stack.Protected>
      <Stack.Protected guard={conSesion}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="aviso/[id]" options={{ title: 'Aviso' }} />
        <Stack.Screen name="aviso-editor" options={{ title: 'Aviso' }} />
        <Stack.Screen name="docente/[id]" options={{ title: 'Docente' }} />
        <Stack.Screen name="agendar" options={{ title: 'Agendar asesoría' }} />
        <Stack.Screen name="confirmacion" options={{ title: 'Confirmación', headerBackVisible: false, gestureEnabled: false }} />
        <Stack.Screen name="cita/[id]" options={{ title: 'Detalle de cita' }} />
        <Stack.Screen name="notificaciones" options={{ title: 'Notificaciones' }} />
        <Stack.Screen name="editar-perfil" options={{ title: 'Editar perfil' }} />
      </Stack.Protected>
    </Stack>
  );
}

function FaltaConfiguracion() {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: colores.fondo }}>
      <Text style={{ fontSize: 20, fontWeight: '700', marginBottom: 12 }}>Falta configurar Firebase</Text>
      <Text style={{ fontSize: 15, color: colores.textoSuave }}>
        Copia el archivo .env.example como .env, llena las variables EXPO_PUBLIC_FIREBASE_* con los datos de tu
        proyecto y vuelve a ejecutar «npx expo start --clear».
      </Text>
    </View>
  );
}

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      {firebaseConfigurado ? (
        <SesionProvider>
          <Navegacion />
        </SesionProvider>
      ) : (
        <FaltaConfiguracion />
      )}
    </>
  );
}
