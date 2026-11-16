import { useEffect, useState } from 'react';
import { buscarCompetencias, mesCompetencia } from '../services/coleta';
import type { CompetenciaColeta } from '../services/coleta';
import { buscarOpcoesConfiguracao, criarCompetencia, fecharCompetencia } from '../services/configuracao';
import type { OpcoesConfiguracao } from '../services/configuracao';
import { EstadoTarefa } from '../components/EstadoTarefa';

function mensagemErro(e: unknown) { return e instanceof Error ? e.message : 'Não foi possível concluir a operação.'; }
export function Configuracao() {
  const [opcoes, setOpcoes] = useState<OpcoesConfiguracao | null>(null);
  const [competencias, setCompetencias] = useState<CompetenciaColeta[]>([]);
  const [mes, setMes] = useState('');
  const [versao, setVersao] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  async function atualizar() {
    const [o, c] = await Promise.all([buscarOpcoesConfiguracao(), buscarCompetencias()]);
    setOpcoes(o); setCompetencias(c);
    setVersao(v => v || String(o.versoes.find(x => x.codigo === 'CAM 1.2')?.id ?? o.versoes[0]?.id ?? ''));
  }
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
  const abertos = competencias.filter(c => c.estado === 'ABERTA').length;
  return <div>
    <div className="page-heading"><div><div className="eyebrow">CONFIGURAÇÃO · PERÍODOS</div>
      <h1>Períodos de avaliação</h1><p>Defina o mês e a versão da normativa para organizar os lançamentos.</p></div></div>
    {erro && <div className="alert error" role="alert">{erro}</div>}
    {mensagem && <div className="alert success" role="status">{mensagem}</div>}
    {carregando && <div className="panel">Carregando períodos...</div>}
    {!carregando && opcoes && <>
      <div className="metric-grid metric-grid-compact">
        <div className="metric-card metric-completed"><span className="metric-label">Abertos</span><strong className="metric-value">{abertos}</strong><span className="metric-detail">Recebendo lançamentos</span></div>
        <div className="metric-card metric-neutral"><span className="metric-label">Encerrados</span><strong className="metric-value">{competencias.length - abertos}</strong><span className="metric-detail">Somente consulta</span></div>
      </div>
      <section className="panel"><div className="panel-heading"><div><h2>Abrir novo período</h2><p>Uma vez aberto, o período usa sempre a mesma versão normativa.</p></div></div>
        <div className="form-inline">
          <label className="field">Mês de referência<input type="month" value={mes} onChange={e => setMes(e.target.value)}/></label>
          <label className="field">Versão normativa<select value={versao} onChange={e => setVersao(e.target.value)}>
            {opcoes.versoes.map(v => <option key={v.id} value={v.id}>{v.codigo} · {v.titulo}</option>)}
          </select></label>
          <button className="btn btn-primary" type="button" disabled={ocupado || !mes || !versao}
            onClick={() => void executar(() => criarCompetencia(`${mes}-01`, Number(versao)), 'Período aberto com sucesso.')}>Abrir período</button>
        </div>
      </section>
      <section className="panel"><div className="panel-heading"><div><h2>Períodos cadastrados</h2><p>Confira o estado antes de encerrar. Esta ação não pode ser desfeita pelo Configurador.</p></div></div>
        <div className="table-scroll"><table className="data-table"><thead><tr><th>Referência</th><th>Normativa</th><th>Situação</th><th>Ação</th></tr></thead><tbody>
          {competencias.map(c => <tr key={c.id}><td><strong>{mesCompetencia(c.mes)}</strong></td>
            <td>{opcoes.versoes.find(v => v.id === c.versao)?.codigo ?? `ID ${c.versao}`}</td>
            <td><EstadoTarefa estado={c.estado}/></td>
            <td>{c.estado === 'ABERTA' ? <button type="button" className="btn btn-sm" disabled={ocupado}
              onClick={() => { if (window.confirm(`Encerrar ${mesCompetencia(c.mes)}? Essa ação não pode ser desfeita.`))
                void executar(() => fecharCompetencia(c.id), 'Período encerrado.'); }}>Encerrar</button> : <span className="text-muted">Encerrado</span>}</td>
          </tr>)}
          {!competencias.length && <tr><td colSpan={4}>Nenhum período cadastrado.</td></tr>}
        </tbody></table></div>
      </section>
    </>}
  </div>;
}
