import { useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';

import { colores } from '@/components/tema';
import { Boton, Campo, Mensaje, Tarjeta, estilos } from '@/components/ui';
import { useSesion } from '@/lib/auth-context';
import { actualizarPerfil, PREFERENCIAS_POR_DEFECTO } from '@/lib/usuarios';
import { mensajeError } from '@/lib/validacion';

const REGEX_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export default function Notificaciones() {
  const { perfil, recargarPerfil } = useSesion();
  const inicial = perfil?.preferencias ?? PREFERENCIAS_POR_DEFECTO;
  const [avisos, setAvisos] = useState(inicial.avisos);
  const [recordatorios, setRecordatorios] = useState(inicial.recordatorios);
  const [inicio, setInicio] = useState(inicial.silencioInicio);
  const [fin, setFin] = useState(inicial.silencioFin);
  const [mensaje, setMensaje] = useState<{ texto: string; tipo: 'error' | 'exito' } | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    if (!REGEX_HORA.test(inicio) || !REGEX_HORA.test(fin)) {
      return setMensaje({ texto: 'Usa el formato HH:MM (24 h) para el horario de silencio.', tipo: 'error' });
    }
    if (!perfil) return;
    setGuardando(true);
    try {
      await actualizarPerfil(perfil.uid, {
        preferencias: { avisos, recordatorios, silencioInicio: inicio, silencioFin: fin },
      });
      await recargarPerfil();
      setMensaje({ texto: 'Preferencias guardadas.', tipo: 'exito' });
    } catch (e) {
      setMensaje({ texto: mensajeError(e), tipo: 'error' });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
      <Mensaje texto={mensaje?.texto ?? null} tipo={mensaje?.tipo} />
      <Tarjeta>
        <Fila titulo="Nuevos avisos" detalle="Alertas cuando se publica un aviso" valor={avisos} onChange={setAvisos} />
        <Fila titulo="Recordatorios de citas" detalle="Un día antes de cada asesoría" valor={recordatorios} onChange={setRecordatorios} />
      </Tarjeta>
      <Text style={estilos.subtitulo}>Horario de silencio</Text>
      <View style={estilos.fila}>
        <View style={{ flex: 1, marginRight: 8 }}>
          <Campo etiqueta="Desde" value={inicio} onChangeText={setInicio} maxLength={5} keyboardType="numbers-and-punctuation" />
        </View>
        <View style={{ flex: 1 }}>
          <Campo etiqueta="Hasta" value={fin} onChangeText={setFin} maxLength={5} keyboardType="numbers-and-punctuation" />
        </View>
      </View>
      <Boton titulo="Guardar" onPress={guardar} cargando={guardando} />
    </ScrollView>
  );
}

function Fila({ titulo, detalle, valor, onChange }: { titulo: string; detalle: string; valor: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={[estilos.fila, { justifyContent: 'space-between', paddingVertical: 8 }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '600' }}>{titulo}</Text>
        <Text style={estilos.textoSuave}>{detalle}</Text>
      </View>
      <Switch value={valor} onValueChange={onChange} trackColor={{ true: colores.acento, false: colores.borde }} />
    </View>
  );
}
