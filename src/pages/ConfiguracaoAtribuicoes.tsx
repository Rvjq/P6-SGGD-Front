import { useEffect, useState } from 'react';
import { buscarOpcoesConfiguracao, criarAutorizacao, excluirAutorizacao, listarAutorizacoes } from '../services/configuracao';
import type { OpcoesConfiguracao, Autorizacao } from '../services/configuracao';

function mensagemErro(e: unknown) { return e instanceof Error ? e.message : 'Não foi possível concluir a operação.'; }
export function ConfiguracaoAtribuicoes() {
  const [opcoes, setOpcoes] = useState<OpcoesConfiguracao | null>(null);
  const [autorizacoes, setAutorizacoes] = useState<Autorizacao[]>([]);
  const [usuario, setUsuario] = useState('');
  const [tipo, setTipo] = useState<'UNIDADE' | 'DISTRITO'>('UNIDADE');
  const [local, setLocal] = useState('');
  const [filtroDistrito, setFiltroDistrito] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  async function atualizar() {
    const [o, a] = await Promise.all([buscarOpcoesConfiguracao(), listarAutorizacoes()]);
    setOpcoes(o); setAutorizacoes(a);
    setUsuario(u => u || String(o.registradores[0]?.id ?? ''));
  }
  useEffect(() => { let ativo = true;
    atualizar().catch(e => { if (ativo) setErro(mensagemErro(e)); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);
  async function executar(fn: () => Promise<unknown>, sucesso: string) {
    setOcupado(true); setErro(''); setMensagem('');
    try { await fn(); await atualizar(); setMensagem(sucesso); }
    catch(e) { setErro(mensagemErro(e)); }
    finally { setOcupado(false); }
  }
  const locais = tipo === 'DISTRITO'
    ? opcoes?.distritos ?? []
    : (opcoes?.unidades ?? []).filter(u => !filtroDistrito || String(u.distrito) === filtroDistrito);
  function nomeLocal(a: Autorizacao) {
    return a.unidade != null
      ? opcoes?.unidades.find(u => u.id === a.unidade)?.nome ?? `Unidade ${a.unidade}`
      : opcoes?.distritos.find(d => d.id === a.distrito)?.nome ?? `Distrito ${a.distrito}`;
  }
  function nomeUsuario(id: number) {
    const u = opcoes?.registradores.find(r => r.id === id);
    return u ? `${u.first_name || u.email} · ${u.email}` : `Usuário ${id}`;
  }
  return <div>
    <div className="page-heading"><div><div className="eyebrow">CONFIGURAÇÃO · ATRIBUIÇÕES</div>
      <h1>Atribuições de lançamento</h1><p>Defina onde cada Registrador poderá trabalhar. As tarefas serão geradas automaticamente para essas localidades.</p></div></div>
    {erro && <div className="alert error" role="alert">{erro}</div>}
    {mensagem && <div className="alert success" role="status">{mensagem}</div>}
    {carregando && <div className="panel">Carregando atribuições...</div>}
    {!carregando && opcoes && <>
      <div className="alert muted">Uma atribuição de distrito libera as unidades pertencentes a ele e as tarefas distritais disponíveis. A autorização ainda vale para todos os períodos — a limitação será tratada numa etapa posterior. A designação de Homologadores por localidade também não está implementada.</div>
      <section className="panel"><div className="panel-heading"><div><h2>Nova atribuição</h2><p>Selecione o Registrador e o âmbito. Não é necessário escolher indicadores manualmente.</p></div></div>
        <div className="form-inline">
          <label className="field">Registrador<select value={usuario} onChange={e => setUsuario(e.target.value)}>
            <option value="">Selecione o Registrador</option>{opcoes.registradores.map(u => <option key={u.id} value={u.id}>{u.first_name || u.email} · {u.email}</option>)}
          </select></label>
          <label className="field">Tipo de atribuição<select value={tipo} onChange={e => { setTipo(e.target.value as 'UNIDADE'|'DISTRITO'); setLocal(''); }}>
            <option value="UNIDADE">Uma unidade</option><option value="DISTRITO">Distrito e suas unidades</option>
          </select></label>
          {tipo === 'UNIDADE' && <label className="field">Filtrar distrito<select value={filtroDistrito} onChange={e => { setFiltroDistrito(e.target.value); setLocal(''); }}>
            <option value="">Todos os distritos</option>{opcoes.distritos.map(d => <option key={d.id} value={d.id}>{d.codigo} · {d.nome}</option>)}
          </select></label>}
          <label className="field">{tipo === 'UNIDADE' ? 'Unidade de saúde' : 'Distrito sanitário'}
            <select value={local} onChange={e => setLocal(e.target.value)}><option value="">Selecione</option>
              {locais.map(l => <option key={l.id} value={l.id}>{l.nome}{'categoria' in l ? ` · ${l.categoria}` : ''}</option>)}
            </select></label>
          <button className="btn btn-primary" disabled={ocupado || !usuario || !local}
            onClick={() => void executar(() => criarAutorizacao({ usuario: Number(usuario),
              ...(tipo === 'UNIDADE' ? { unidade: Number(local) } : { distrito: Number(local) }) }),
              'Atribuição criada com sucesso.')}>Adicionar atribuição</button>
        </div>
        {!opcoes.registradores.length && <div className="alert muted">Não há Registradores cadastrados. Crie uma conta na tela Usuários antes de adicionar atribuições.</div>}
      </section>
      <section className="panel"><div className="panel-heading"><div><h2>Atribuições existentes</h2><p>{autorizacoes.length} atribuição(ões) registrada(s). Ao remover, as tarefas futuras deixam de aparecer para esse Registrador.</p></div></div>
        <div className="table-scroll"><table className="data-table"><thead><tr><th>Registrador</th><th>Âmbito</th><th>Localidade</th><th>Ação</th></tr></thead><tbody>
          {autorizacoes.map(a => <tr key={a.id}><td>{nomeUsuario(a.usuario)}</td>
            <td><span className="scope-chip">{a.unidade != null ? 'Unidade' : 'Distrito'}</span></td>
            <td><strong>{nomeLocal(a)}</strong></td>
            <td><button className="btn btn-sm" type="button" disabled={ocupado}
              onClick={() => { if (window.confirm(`Remover a atribuição de ${nomeLocal(a)}?`))
                void executar(() => excluirAutorizacao(a.id), 'Atribuição removida.'); }}>Remover</button></td>
          </tr>)}
          {!autorizacoes.length && <tr><td colSpan={4}>Nenhuma atribuição cadastrada.</td></tr>}
        </tbody></table></div>
      </section>
    </>}
  </div>;
}
