import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { colores, espacio } from './tema';

type VarianteBoton = 'primario' | 'secundario' | 'peligro' | 'ia';

export function Boton({
  titulo,
  onPress,
  variante = 'primario',
  cargando = false,
  deshabilitado = false,
  estilo,
}: {
  titulo: string;
  onPress: () => void;
  variante?: VarianteBoton;
  cargando?: boolean;
  deshabilitado?: boolean;
  estilo?: ViewStyle;
}) {
  const fondo = {
    primario: colores.primario,
    secundario: colores.tarjeta,
    peligro: colores.peligro,
    ia: colores.ia,
  }[variante];
  const colorTexto = variante === 'secundario' ? colores.primario : '#FFFFFF';
  const inactivo = deshabilitado || cargando;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactivo }}
      onPress={onPress}
      disabled={inactivo}
      style={({ pressed }) => [
        estilos.boton,
        { backgroundColor: fondo, opacity: inactivo ? 0.5 : pressed ? 0.85 : 1 },
        variante === 'secundario' && { borderWidth: 1.5, borderColor: colores.primario },
        estilo,
      ]}
    >
      {cargando ? <ActivityIndicator color={colorTexto} /> : <Text style={[estilos.textoBoton, { color: colorTexto }]}>{titulo}</Text>}
    </Pressable>
  );
}

export function Campo({ etiqueta, error, ...props }: TextInputProps & { etiqueta: string; error?: string | null }) {
  return (
    <View style={{ marginBottom: espacio.m }}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <TextInput
        placeholderTextColor={colores.textoSuave}
        {...props}
        style={[estilos.campo, props.multiline && { minHeight: 90, textAlignVertical: 'top' }, error ? { borderColor: colores.peligro } : null]}
      />
      {error ? <Text style={estilos.error}>{error}</Text> : null}
    </View>
  );
}

export function Tarjeta({ children, estilo, onPress }: { children: ReactNode; estilo?: ViewStyle; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [estilos.tarjeta, pressed && { opacity: 0.85 }, estilo]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[estilos.tarjeta, estilo]}>{children}</View>;
}

export function Chip({ texto, activo, onPress }: { texto: string; activo?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[estilos.chip, activo && { backgroundColor: colores.primario, borderColor: colores.primario }]}
    >
      <Text style={[estilos.textoChip, activo && { color: '#FFFFFF' }]}>{texto}</Text>
    </Pressable>
  );
}

const COLORES_ESTADO: Record<string, [string, string]> = {
  programada: [colores.primarioClaro, colores.primario],
  completada: [colores.exitoClaro, colores.exito],
  cancelada: [colores.peligroClaro, colores.peligro],
  Urgente: [colores.peligroClaro, colores.peligro],
  Becas: [colores.exitoClaro, colores.exito],
  Trámites: [colores.avisoClaro, colores.aviso],
};

export function Insignia({ texto }: { texto: string }) {
  const [fondo, color] = COLORES_ESTADO[texto] ?? [colores.primarioClaro, colores.primario];
  return (
    <View style={[estilos.insignia, { backgroundColor: fondo }]}>
      <Text style={[estilos.textoInsignia, { color }]}>{texto}</Text>
    </View>
  );
}

export function Mensaje({ texto, tipo = 'error' }: { texto: string | null; tipo?: 'error' | 'exito' | 'info' }) {
  if (!texto) return null;
  const [fondo, color] =
    tipo === 'error' ? [colores.peligroClaro, colores.peligro] : tipo === 'exito' ? [colores.exitoClaro, colores.exito] : [colores.primarioClaro, colores.primario];
  return (
    <View style={[estilos.mensaje, { backgroundColor: fondo }]}>
      <Text style={{ color, fontSize: 14 }}>{texto}</Text>
    </View>
  );
}

export function Vacio({ texto }: { texto: string }) {
  return <Text style={estilos.vacio}>{texto}</Text>;
}

export function Cargando() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: espacio.xl }}>
      <ActivityIndicator size="large" color={colores.primario} />
    </View>
  );
}

export function Titulo({ children }: { children: ReactNode }) {
  return <Text style={estilos.titulo}>{children}</Text>;
}

export const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: espacio.l, paddingBottom: 40 },
  boton: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', marginVertical: espacio.xs },
  textoBoton: { fontSize: 16, fontWeight: '600' },
  etiqueta: { fontSize: 14, fontWeight: '600', color: colores.texto, marginBottom: 6 },
  campo: {
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colores.texto,
  },
  error: { color: colores.peligro, fontSize: 13, marginTop: 4 },
  tarjeta: {
    backgroundColor: colores.tarjeta,
    borderRadius: 14,
    padding: espacio.l,
    marginBottom: espacio.m,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: '#FFFFFF',
    marginRight: espacio.s,
    marginBottom: espacio.s,
  },
  textoChip: { fontSize: 14, color: colores.texto },
  insignia: { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  textoInsignia: { fontSize: 12, fontWeight: '700' },
  mensaje: { borderRadius: 10, padding: espacio.m, marginBottom: espacio.m },
  vacio: { textAlign: 'center', color: colores.textoSuave, marginTop: 40, fontSize: 15 },
  titulo: { fontSize: 20, fontWeight: '700', color: colores.texto, marginBottom: espacio.m },
  subtitulo: { fontSize: 16, fontWeight: '700', color: colores.texto, marginTop: espacio.l, marginBottom: espacio.s },
  textoSuave: { color: colores.textoSuave, fontSize: 14 },
  fila: { flexDirection: 'row', alignItems: 'center' },
  filaEnvolver: { flexDirection: 'row', flexWrap: 'wrap' },
});
