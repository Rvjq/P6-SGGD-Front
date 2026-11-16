import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { temPermissao } from './config/navegacao';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Preenchimento } from './pages/Preenchimento';
import { Validacao } from './pages/Validacao';
import { Configuracao } from './pages/Configuracao';
import { ConfiguracaoAtribuicoes } from './pages/ConfiguracaoAtribuicoes';
import { ConfiguracaoUsuarios } from './pages/ConfiguracaoUsuarios';
import { ConsultaUnidades } from './pages/ConsultaUnidades';
import { ConsultaDistritos } from './pages/ConsultaDistritos';
import { ConsultaNormativa } from './pages/ConsultaNormativa';
import { ConfiguracaoAvaliados } from './pages/ConfiguracaoAvaliados';
import { ConfiguracaoResponsabilidades } from './pages/ConfiguracaoResponsabilidades';

function Autorizado({ permissao }: { permissao?: string }) {
  const { usuarioLogado } = useApp();
  return temPermissao(usuarioLogado, permissao) ? <Outlet /> : <Navigate to="/dashboard" replace />;
}
export default function App() {
  return <AppProvider><HashRouter><Routes>
    <Route path="/" element={<Login />} />
    <Route element={<Layout />}>
      <Route path="/dashboard" element={<Dashboard />} />
      <Route element={<Autorizado permissao="acesso.gerenciar_competencia" />}>
        <Route path="/configuracao" element={<Navigate to="/configuracao/periodos" replace />} />
        <Route path="/configuracao/periodos" element={<Configuracao />} />
        <Route path="/configuracao/atribuicoes" element={<ConfiguracaoAtribuicoes />} />
        <Route path="/configuracao/usuarios" element={<ConfiguracaoUsuarios />} />
        <Route path="/configuracao/unidades" element={<ConsultaUnidades />} />
        <Route path="/configuracao/distritos" element={<ConsultaDistritos />} />
        <Route path="/configuracao/normativa" element={<ConsultaNormativa />} />
        <Route path="/configuracao/avaliados" element={<ConfiguracaoAvaliados />} />
        <Route path="/configuracao/responsabilidades" element={<ConfiguracaoResponsabilidades />} />
      </Route>
      <Route element={<Autorizado permissao="acesso.registrar_resultado" />}>
        <Route path="/preenchimento" element={<Preenchimento />} />
      </Route>
      <Route element={<Autorizado permissao="acesso.homologar_resultado" />}>
        <Route path="/validacao" element={<Validacao />} />
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes></HashRouter></AppProvider>;
}
