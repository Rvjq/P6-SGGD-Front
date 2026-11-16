import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { buscarCompetencias, mesCompetencia } from '../services/coleta';
import type { CompetenciaColeta } from '../services/coleta';
import { buscarPainelConfigurador } from '../services/painelConfigurador';
import type { PainelConfiguradorDados } from '../services/painelConfigurador';

const mensagemErro = (e: unknown) => e instanceof Error ? e.message : 'Falha ao carregar o painel.';

export function PainelConfigurador() {
  const [competencias, setCompetencias] = useState<CompetenciaColeta[]>([]);
  const [escolhida, setEscolhida] = useState<number|null>(null);
  const [dados, setDados] = useState<PainelConfiguradorDados|null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  useEffect(() => { let vivo=true;
    buscarCompetencias().then(lista => { if (!vivo) return; setCompetencias(lista);
      setEscolhida(lista.find(c=>c.estado==='ABERTA')?.id ?? lista[0]?.id ?? null);
    }).catch(e=>{if(vivo)setErro(mensagemErro(e));});
    return ()=>{vivo=false;};
  },[]);
  useEffect(() => { let vivo=true; setCarregando(true);
    buscarPainelConfigurador(escolhida).then(p=>{if(vivo){setDados(p);setErro('');}})
      .catch(e=>{if(vivo)setErro(mensagemErro(e));}).finally(()=>{if(vivo)setCarregando(false);});
    return ()=>{vivo=false;};
  },[escolhida]);
  const cards = dados ? [
    {nome:'Usuários cadastrados',valor:String(dados.contagens.usuarios),link:'/configuracao/usuarios',detalhe:'Consultar contas e papéis'},
    {nome:'Unidades de saúde',valor:String(dados.contagens.unidades),link:'/configuracao/unidades',detalhe:'Ver tipo, distrito e avaliado'},
    {nome:'Distritos sanitários',valor:String(dados.contagens.distritos),link:'/configuracao/distritos',detalhe:'Consultar unidades e gestores'},
    {nome:'Normativa da avaliação',valor:dados.normativa?.codigo ?? 'Não definida',link:'/configuracao/normativa',detalhe:'Consultar indicadores e pesos'},
  ] : [];
  const tarefas = dados?.tarefas;
  const entregues = tarefas ? tarefas.ENVIADA + tarefas.HOMOLOGADA : 0;
  const pendentes = tarefas ? tarefas.NAO_INICIADA + tarefas.EM_ANDAMENTO + tarefas.DEVOLVIDA : 0;
  return <div className="dashboard-page">
    <div className="page-heading"><div><div className="eyebrow">GESTÃO DO SGGD</div><h1>Painel do Configurador</h1>
      <p>Consulte os cadastros do sistema e acompanhe o trabalho dos Registradores.</p></div>
      {!!competencias.length && <label className="field compact-field">Período acompanhado
        <select value={escolhida??''} onChange={e=>setEscolhida(Number(e.target.value))}>
          {competencias.map(c=><option value={c.id} key={c.id}>{mesCompetencia(c.mes)} · {c.estado==='ABERTA'?'Aberto':'Encerrado'}</option>)}
        </select></label>}
    </div>
    {erro && <div role="alert" className="alert error">{erro}</div>}
    {carregando && <div className="panel" role="status">Consultando cadastros e atividades...</div>}
    {dados && <>
      <div className="admin-overview-grid">
        {cards.map(card=><Link key={card.link} to={card.link} className="admin-overview-card">
          <span className="admin-overview-card-title">{card.nome} <span aria-hidden="true">↗</span></span>
          <strong>{card.valor}</strong><span>{card.detalhe}</span>
        </Link>)}
      </div>
      <div className="admin-actions">
        <Link className="btn" to="/configuracao/avaliados">Pessoas avaliadas <strong>{dados.contagens.avaliados}</strong></Link>
        <Link className="btn" to="/configuracao/responsabilidades">Responsabilidades</Link>
        <Link className="btn" to="/configuracao/periodos">Gerenciar períodos</Link>
        <Link className="btn" to="/configuracao/atribuicoes">Atribuições de lançamento</Link>
      </div>
      <div className="dashboard-main-grid admin-dashboard-grid">
        <section className="panel"><div className="panel-heading"><div><h2>Progresso da coleta</h2><p>Visão consolidada do período selecionado. Não representa pontuação dos gestores.</p></div></div>
          {tarefas && <>
            <div className="admin-mini-stats">
              <div><strong>{tarefas.TOTAL}</strong><span>Tarefas preenchíveis</span></div>
              <div><strong>{entregues}</strong><span>Enviadas ou homologadas</span></div>
              <div><strong>{pendentes}</strong><span>Pendentes ou devolvidas</span></div>
              <div><strong>{tarefas.HOMOLOGADA}</strong><span>Homologadas</span></div>
            </div>
            <div className="progress-track" aria-label={`${tarefas.TOTAL ? Math.round(100*entregues/tarefas.TOTAL) : 0}% entregues`}>
              <div style={{width:`${tarefas.TOTAL ? 100*entregues/tarefas.TOTAL : 0}%`}} /></div>
            {!!tarefas.INDISPONIVEL && <p className="notice-inline">{tarefas.INDISPONIVEL} tarefa(s) indisponível(is) por regras ainda não implementadas.</p>}
          </>}
        </section>
        <section className="panel"><div className="panel-heading"><div><h2>Controle de estrutura</h2><p>Informações relevantes para configurar a avaliação.</p></div></div>
          <div className="quick-stat"><span>Atribuições de coleta</span><strong>{dados.contagens.atribuicoes}</strong></div>
          <div className="quick-stat"><span>Registradores ativos</span><strong>{dados.contagens.registradores}</strong></div>
          <div className="quick-stat"><span>Locais com tarefas atribuídas</span><strong>{dados.contagens.escopos}</strong></div>
          {!dados.competencia && <p className="notice-inline">Não há período cadastrado. Abra um período para acompanhar as tarefas.</p>}
        </section>
      </div>
      <section className="panel"><div className="panel-heading"><div><h2>Acompanhamento dos Registradores</h2>
        <p>Veja quantos lançamentos cada pessoa precisa preencher e quantos já foram entregues.</p></div></div>
        <div className="table-scroll"><table className="data-table"><thead><tr><th>Registrador</th><th>Locais</th><th>Tarefas</th><th>Entregues</th><th>Devolvidas</th><th>Progresso</th></tr></thead><tbody>
          {dados.registradores.map(r=><tr key={r.id}><td><strong>{r.nome}</strong><br/><small>{r.email}</small></td>
            <td>{r.escopos}</td><td>{r.tarefas.TOTAL}</td><td>{r.tarefas.ENVIADA+r.tarefas.HOMOLOGADA}</td><td>{r.tarefas.DEVOLVIDA}</td>
            <td><div className="admin-progress-cell"><div className="progress-track"><div style={{width:`${r.percentual_entregue}%`}} /></div>
              <strong>{r.percentual_entregue}%</strong></div></td></tr>)}
          {!dados.registradores.length && <tr><td colSpan={6}>Nenhum Registrador ativo cadastrado.</td></tr>}
        </tbody></table></div>
        <p className="text-muted admin-footnote">{dados.observacao}</p>
      </section>
    </>}
  </div>;
}
