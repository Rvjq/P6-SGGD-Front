import { NavLink } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ITENS_NAVEGACAO, temPermissao } from '../config/navegacao';
export function Sidebar() {
  const { usuarioLogado } = useApp();
  const itens = ITENS_NAVEGACAO.filter(i => temPermissao(usuarioLogado, i.permissao));
  const grupos = Array.from(new Set(itens.map(i => i.grupo ?? 'Navegação')));
  return <aside className="sidebar">
    <div className="sidebar-brand"><div className="sidebar-brand-mark">SG</div><div>
      <div className="sidebar-brand-title">SGGD</div><div className="sidebar-brand-sub">Gestão por desempenho</div>
    </div></div>
    <nav className="sidebar-nav" aria-label="Navegação principal">
      {grupos.map(grupo => <div className="sidebar-group" key={grupo}>
        <div className="sidebar-group-title">{grupo}</div>
        {itens.filter(i => (i.grupo ?? 'Navegação') === grupo).map(item =>
          <NavLink key={item.to} className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
            to={item.to} aria-label={item.label}><span className="sidebar-link-dot" aria-hidden="true"/>{item.label}</NavLink>)}
      </div>)}
    </nav>
    <div className="sidebar-footer">CAM 1.2 · Protótipo acadêmico</div>
  </aside>;
}
