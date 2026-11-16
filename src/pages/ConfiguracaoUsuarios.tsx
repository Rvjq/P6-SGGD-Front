import { useEffect, useState } from 'react';
import { alterarPapel, criarOperador, listarUsuariosSistema } from '../services/configuracao';
import type { UsuarioConsulta } from '../services/catalogo';

function mensagemErro(e: unknown) { return e instanceof Error ? e.message : 'Não foi possível concluir a operação.'; }
export function ConfiguracaoUsuarios() {
  const [todos, setTodos] = useState<UsuarioConsulta[]>([]);
  const [busca, setBusca] = useState('');
  const [nome, setNome] = useState('');
  const [sobrenome, setSobrenome] = useState('');
  const [cargo, setCargo] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [papel, setPapel] = useState<'Registrador' | 'Consultador'>('Registrador');
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  async function atualizar() { const usuarios = await listarUsuariosSistema(); setTodos(usuarios); }
  useEffect(() => { let ativo = true;
    atualizar().catch(e => { if (ativo) setErro(mensagemErro(e)); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);
  async function executar(fn: () => Promise<unknown>, sucesso: string) {
    setOcupado(true); setErro(''); setMensagem('');
    try { await fn(); await atualizar(); setMensagem(sucesso); }
    catch (e) { setErro(mensagemErro(e)); }
    finally { setOcupado(false); }
  }
  return <div>
    <div className="page-heading"><div><div className="eyebrow">CONFIGURAÇÃO · USUÁRIOS</div>
      <h1>Usuários cadastrados</h1><p>Consulte todas as contas do sistema. Apenas Registradores e Consultadores podem ser criados ou alterados aqui.</p></div></div>
    {erro && <div className="alert error" role="alert">{erro}</div>}
    {mensagem && <div className="alert success" role="status">{mensagem}</div>}
    <div className="alert muted">Este papel não permite criar Configuradores, Homologadores ou superusuários. Mudanças de senha e desativação de contas ainda não estão disponíveis nesta interface.</div>
    <section className="panel"><div className="panel-heading"><div><h2>Criar conta</h2><p>O acesso será feito pelo e-mail cadastrado. Escolha apenas um dos papéis permitidos.</p></div></div>
      <form className="form-inline" onSubmit={e => { e.preventDefault(); if (ocupado || !nome.trim() || !email.trim() || !senha) return;
        void executar(async () => { await criarOperador({ nome: nome.trim(), sobrenome: sobrenome.trim(), cargo: cargo.trim(), email: email.trim(), senha, papel });
          setNome(''); setSobrenome(''); setCargo(''); setEmail(''); setSenha(''); }, 'Conta criada com sucesso.'); }}>
        <label className="field">Nome<input value={nome} onChange={e => setNome(e.target.value)} required maxLength={150} placeholder="Primeiro nome" /></label>
        <label className="field">Sobrenome<input value={sobrenome} onChange={e=>setSobrenome(e.target.value)} maxLength={150} placeholder="Sobrenome" /></label>
        <label className="field">Cargo / função<input value={cargo} onChange={e=>setCargo(e.target.value)} maxLength={120} placeholder="Cargo informado pelo usuário" /></label>
        <label className="field">E-mail institucional<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="off" placeholder="nome@exemplo.com" /></label>
        <label className="field">Senha inicial<input type="password" autoComplete="new-password" value={senha}
          onChange={e => setSenha(e.target.value)} required placeholder="Conforme política de segurança" /></label>
        <label className="field">Papel<select value={papel} onChange={e => setPapel(e.target.value as 'Registrador' | 'Consultador')}>
          <option value="Registrador">Registrador</option><option value="Consultador">Consultador</option>
        </select></label>
        <button className="btn btn-primary" type="submit" disabled={ocupado || !nome.trim() || !email.trim() || !senha}>Criar conta</button>
      </form>
    </section>
    <section className="panel"><div className="panel-heading"><div><h2>Contas existentes ({todos.length})</h2><p>Consulte todas as contas; ações de alteração ficam restritas às contas operacionais.</p></div></div>
      <label className="field">Pesquisar contas<input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Nome, e-mail, papel ou cargo"/></label>
      {carregando ? <p className="text-muted">Carregando usuários...</p> : <div className="table-scroll"><table className="data-table">
        <thead><tr><th>Usuário</th><th>E-mail</th><th>Cargo / função</th><th>Papel</th><th>Situação</th><th>Ação</th></tr></thead><tbody>
        {todos.filter(u=>`${u.nome} ${u.email} ${u.cargo} ${u.papeis.join(' ')}`.toLowerCase().includes(busca.toLowerCase())).map(op => <tr key={op.id}><td><strong>{op.nome}</strong></td><td>{op.email}</td>
          <td>{op.cargo||'Não informado'}</td><td><span className="scope-chip">{op.papeis.join(', ')||op.tipo_conta}</span></td><td>{op.ativo ? 'Ativo' : 'Inativo'}</td><td>
          {op.administravel ? <button className="btn btn-sm" disabled={ocupado} type="button"
            onClick={() => { const novo = op.papeis.includes('Registrador') ? 'Consultador' : 'Registrador';
              if (window.confirm(`Alterar o papel de ${op.email} para ${novo}?`))
                void executar(() => alterarPapel(op.id, novo), 'Papel atualizado.'); }}>
            Tornar {op.papeis.includes('Registrador') ? 'Consultador' : 'Registrador'}</button> : <span className="text-muted">Somente consulta</span>}
        </td></tr>)}
        {!todos.length && <tr><td colSpan={6}>Nenhum usuário cadastrado.</td></tr>}
        </tbody></table></div>}
    </section>
  </div>;
}
