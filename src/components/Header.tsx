import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useApp } from '../context/AppContext';
export function Header() {
  const { usuarioLogado, sair } = useApp();
  const [erro, setErro] = useState('');
  const navigate = useNavigate();
  async function encerrar() {
    try { await sair(); navigate('/', { replace: true }); }
    catch (e) { setErro(e instanceof Error ? e.message : 'Falha ao sair.'); }
  }
  return <header className="app-header"><span className="header-product">Gestão da Gratificação por Desempenho</span>
    <div className="header-user"><div><strong>{usuarioLogado?.nome}</strong><small>{usuarioLogado?.papeis.join(' · ') || 'Usuário'}</small></div>
    <button className="btn btn-sm" type="button" onClick={() => void encerrar()}>Sair</button>
    {erro && <span role="alert" className="text-error">{erro}</span>}</div>
  </header>;
}
