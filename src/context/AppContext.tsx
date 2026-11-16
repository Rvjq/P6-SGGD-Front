import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { iniciarSessao, obterSessao, encerrarSessao } from '../services/auth';
import type { UsuarioAutenticado } from '../services/auth';

interface Sessao {
  usuarioLogado: UsuarioAutenticado | null;
  autenticado: boolean;
  verificandoSessao: boolean;
  entrar: (email: string, senha: string) => Promise<void>;
  sair: () => Promise<void>;
}
const AppContext = createContext<Sessao | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [usuarioLogado, setUsuario] = useState<UsuarioAutenticado | null>(null);
  const [verificandoSessao, setVerificando] = useState(true);
  useEffect(() => {
    let ativo = true;
    obterSessao().then((u) => { if (ativo) setUsuario(u); }).catch(() => {
      if (ativo) setUsuario(null);
    }).finally(() => { if (ativo) setVerificando(false); });
    return () => { ativo = false; };
  }, []);
  async function entrar(email: string, senha: string) {
    const usuario = await iniciarSessao(email, senha);
    setUsuario(usuario);
  }
  async function sair() { await encerrarSessao(); setUsuario(null); }
  return <AppContext.Provider value={{ usuarioLogado, autenticado: !!usuarioLogado,
    verificandoSessao, entrar, sair }}>{children}</AppContext.Provider>;
}
export function useApp() {
  const contexto = useContext(AppContext);
  if (!contexto) throw new Error('useApp exige AppProvider');
  return contexto;
}
