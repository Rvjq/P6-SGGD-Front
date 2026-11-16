import { Navigate, Outlet } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
export function Layout() {
  const { autenticado, verificandoSessao } = useApp();
  if (verificandoSessao) return <main className="loading-screen">Verificando sessão...</main>;
  if (!autenticado) return <Navigate to="/" replace />;
  return <div className="app-shell"><Sidebar /><div className="app-main">
    <Header /><main className="page-content"><Outlet /></main>
  </div></div>;
}
