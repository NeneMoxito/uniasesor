import { onAuthStateChanged, type User } from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { auth } from './firebase';
import type { Usuario } from './types';
import { obtenerUsuario } from './usuarios';

interface EstadoSesion {
  cargando: boolean;
  usuarioAuth: User | null;
  perfil: Usuario | null;
  recargarPerfil: () => Promise<void>;
}

const SesionContext = createContext<EstadoSesion>({
  cargando: true,
  usuarioAuth: null,
  perfil: null,
  recargarPerfil: async () => {},
});

export function SesionProvider({ children }: { children: ReactNode }) {
  const [cargando, setCargando] = useState(true);
  const [usuarioAuth, setUsuarioAuth] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<Usuario | null>(null);

  const cargarPerfil = useCallback(async (u: User | null) => {
    if (!u) {
      setPerfil(null);
      return;
    }
    try {
      setPerfil(await obtenerUsuario(u.uid));
    } catch {
      setPerfil(null);
    }
  }, []);

  useEffect(() => {
    const cancelar = onAuthStateChanged(auth, async (u) => {
      setUsuarioAuth(u);
      await cargarPerfil(u);
      setCargando(false);
    });
    return cancelar;
  }, [cargarPerfil]);

  const recargarPerfil = useCallback(() => cargarPerfil(auth.currentUser), [cargarPerfil]);

  const valor = useMemo(
    () => ({ cargando, usuarioAuth, perfil, recargarPerfil }),
    [cargando, usuarioAuth, perfil, recargarPerfil],
  );
  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

export function useSesion() {
  return useContext(SesionContext);
}
