import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { colores } from '@/components/tema';

type Icono = ComponentProps<typeof Ionicons>['name'];

function icono(nombre: Icono) {
  function IconoPestana({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={nombre} color={typeof color === 'number' ? undefined : (color ?? undefined)} size={size} />;
  }
  return IconoPestana;
}

export default function LayoutPestanas() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colores.primario },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: '700' },
        tabBarActiveTintColor: colores.primario,
        tabBarInactiveTintColor: colores.textoSuave,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Inicio', tabBarIcon: icono('home-outline') }} />
      <Tabs.Screen name="avisos" options={{ title: 'Avisos', tabBarIcon: icono('megaphone-outline') }} />
      <Tabs.Screen name="asesorias" options={{ title: 'Asesorías', tabBarIcon: icono('people-outline') }} />
      <Tabs.Screen name="citas" options={{ title: 'Mis citas', tabBarIcon: icono('calendar-outline') }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: icono('person-circle-outline') }} />
    </Tabs>
  );
}
