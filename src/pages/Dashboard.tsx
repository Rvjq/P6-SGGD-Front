import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ITENS_NAVEGACAO, temPermissao } from '../config/navegacao';
import { buscarCompetencias, mesCompetencia } from '../services/coleta';
import type { CompetenciaColeta } from '../services/coleta';
import { buscarResumo } from '../services/resumo';
import type { ResumoOperacional, TotaisTarefas } from '../services/resumo';
import { PainelConfigurador } from './PainelConfigurador';

function mensagemErro(e: unknown) { return e instanceof Error ? e.message : 'Não foi possível carregar o progresso.'; }
const ESTADOS: { chave: keyof TotaisTarefas; rotulo: string; cor: string }[] = [
  { chave: 'HOMOLOGADA', rotulo: 'Homologadas', cor: 'completed' },
  { chave: 'ENVIADA', rotulo: 'Enviadas', cor: 'submitted' },
  { chave: 'EM_ANDAMENTO', rotulo: 'Em andamento', cor: 'progress' },
  { chave: 'DEVOLVIDA', rotulo: 'Devolvidas', cor: 'returned' },
  { chave: 'NAO_INICIADA', rotulo: 'Não iniciadas', cor: 'pending' },
];

function Progresso({ totais }: { totais: TotaisTarefas }) {
  const entregues = totais.ENVIADA + totais.HOMOLOGADA;
  const percentual = totais.TOTAL ? Math.round(entregues / totais.TOTAL * 100) : 0;
  return <section className="panel dashboard-progress" aria-label="Progresso do período">
    <div className="panel-heading"><div><h2>Andamento da coleta</h2>
      <p>Entregues = tarefas enviadas ou homologadas; itens indisponíveis não contam como pendência.</p></div>
      <div className="progress-big" aria-label={`${percentual}% das tarefas entregues`}>{percentual}%<small>entregues</small></div>
    </div>
    <div className="progress-stacked" role="img" aria-label={`${entregues} de ${totais.TOTAL} tarefas entregues`}>
      {ESTADOS.map(e => totais[e.chave] > 0 ? <div key={e.chave}
        className={`segment segment-${e.cor}`} style={{ width: `${100 * totais[e.chave] / (totais.TOTAL || 1)}%` }} /> : null)}
    </div>
    <div className="progress-legend">
      {ESTADOS.map(e => <div className="legend-entry" key={e.chave}><span className={`legend-dot dot-${e.cor}`}/>
        <span>{e.rotulo}</span><strong>{totais[e.chave]}</strong></div>)}
    </div>
    {totais.INDISPONIVEL > 0 && <p className="notice-inline">{totais.INDISPONIVEL} tarefa(s) indisponível(is) por regra não definida, sem nota zero automática.</p>}
    {!totais.TOTAL && <p className="text-muted">Ainda não há tarefas preenchíveis para acompanhar neste período.</p>}
  </section>;
}

function CartaoNumero({ numero, titulo, detalhe, tom }: { numero: number; titulo: string; detalhe: string; tom: string }) {
  return <div className={`metric-card metric-${tom}`}><span className="metric-label">{titulo}</span>
    <strong className="metric-value">{numero}</strong><span className="metric-detail">{detalhe}</span></div>;
}

function DashboardOperacional() {
  const { usuarioLogado } = useApp();
  const [competencias, setCompetencias] = useState<CompetenciaColeta[]>([]);
  const [competenciaId, setCompetenciaId] = useState<number | null>(null);
  const [resumo, setResumo] = useState<ResumoOperacional | null>(null);
  const [carregandoPeriodos, setCarregandoPeriodos] = useState(true);
  const [carregandoResumo, setCarregandoResumo] = useState(false);
  const [erro, setErro] = useState('');
  const podeVerColeta = ['acesso.gerenciar_competencia','acesso.registrar_resultado','acesso.homologar_resultado']
    .some(permissao => temPermissao(usuarioLogado, permissao));

  useEffect(() => {
    if (!podeVerColeta) { setCarregandoPeriodos(false); return; }
    let ativo = true;
    buscarCompetencias().then(periodos => { if (!ativo) return;
      setCompetencias(periodos);
      setCompetenciaId(periodos.find(p => p.estado === 'ABERTA')?.id ?? periodos[0]?.id ?? null);
    }).catch(e => { if (ativo) setErro(mensagemErro(e)); })
      .finally(() => { if (ativo) setCarregandoPeriodos(false); });
    return () => { ativo = false; };
  }, [podeVerColeta]);
  useEffect(() => {
    if (competenciaId == null) { setResumo(null); return; }
    let ativo = true;
    setResumo(null); setCarregandoResumo(true); setErro('');
    buscarResumo(competenciaId).then(r => { if (ativo) setResumo(r); })
      .catch(e => { if (ativo) setErro(mensagemErro(e)); })
      .finally(() => { if (ativo) setCarregandoResumo(false); });
    return () => { ativo = false; };
  }, [competenciaId]);

  const atalhos = ITENS_NAVEGACAO.filter(i => i.to !== '/dashboard' && temPermissao(usuarioLogado, i.permissao));
  const titulos: Record<string, string> = {
    '/configuracao/periodos': 'Abrir e encerrar os períodos de avaliação',
    '/configuracao/atribuicoes': 'Distribuir unidades e distritos aos Registradores',
    '/configuracao/usuarios': 'Administrar Registradores e Consultadores',
    '/preenchimento': 'Preencher indicadores das unidades atribuídas',
    '/validacao': 'Revisar lançamentos enviados',
  };
  const t = resumo?.tarefas;
  return <div className="dashboard-page">
    <div className="page-heading"><div><div className="eyebrow">SGGD · ACOMPANHAMENTO OPERACIONAL</div>
      <h1>Visão geral</h1><p>Olá, {usuarioLogado?.nome}. Acompanhe o que está pendente e avance para sua próxima atividade.</p></div>
      {!!competencias.length && <label className="field compact-field">Período de avaliação
        <select aria-label="Período de avaliação" value={competenciaId ?? ''}
          onChange={e => setCompetenciaId(Number(e.target.value))}>
          {competencias.map(c => <option value={c.id} key={c.id}>{mesCompetencia(c.mes)} · {c.estado === 'ABERTA' ? 'Aberto' : 'Encerrado'}</option>)}
        </select></label>}
    </div>
    {erro && <div className="alert error" role="alert">{erro}</div>}
    {(carregandoPeriodos || carregandoResumo) && <div className="panel" role="status">Carregando indicadores do PostgreSQL...</div>}
    {!podeVerColeta && <div className="panel empty-panel"><h2>Consulta de resultados ainda não disponível</h2>
      <p className="text-muted">As avaliações dos gestores serão exibidas após a implementação da Apuração. A página não mostra resultados simulados.</p></div>}
    {!carregandoPeriodos && podeVerColeta && !competencias.length && <div className="panel empty-panel">
      <h2>Nenhum período de avaliação</h2><p className="text-muted">O Configurador precisa abrir um período para começar a coleta de dados.</p>
      {temPermissao(usuarioLogado,'acesso.gerenciar_competencia') && <Link className="btn btn-primary" to="/configuracao/periodos">Abrir período</Link>}
    </div>}
    {resumo && t && <>
      <div className="metric-grid">
        <CartaoNumero numero={t.TOTAL} titulo="Tarefas acompanhadas" detalhe={resumo.perfil === 'HOMOLOGADOR' ? 'Com lançamentos registrados' : 'Aplicáveis e preenchíveis'} tom="neutral"/>
        <CartaoNumero numero={t.HOMOLOGADA} titulo="Homologadas" detalhe="Dados validados" tom="completed"/>
        <CartaoNumero numero={t.ENVIADA} titulo="Aguardando revisão" detalhe="Enviadas ao Homologador" tom="submitted"/>
        <CartaoNumero numero={t.NAO_INICIADA + t.DEVOLVIDA + t.EM_ANDAMENTO} titulo="Para acompanhar" detalhe="Não iniciadas, em andamento ou devolvidas" tom="progress"/>
      </div>
      <div className="dashboard-main-grid">
        <Progresso totais={t}/>
        <section className="panel quick-summary"><div className="panel-heading"><div><h2>Seu contexto</h2>
          <p>{resumo.perfil === 'CONFIGURADOR' ? 'Atribuições e pessoas responsáveis' :
            resumo.perfil === 'REGISTRADOR' ? 'Unidades e distritos sob sua responsabilidade' : 'Fila de revisão dos lançamentos'}</p></div></div>
          {resumo.perfil === 'CONFIGURADOR' ? <>
            <div className="quick-stat"><span>Unidades e distritos atribuídos</span><strong>{resumo.escopos}</strong></div>
            <div className="quick-stat"><span>Atribuições cadastradas</span><strong>{resumo.atribuicoes}</strong></div>
            <div className="quick-stat"><span>Registradores com atribuições</span><strong>{resumo.operadores}</strong></div>
            <Link to="/configuracao/atribuicoes" className="text-link">Gerenciar atribuições →</Link>
          </> : resumo.perfil === 'REGISTRADOR' ? <>
            <div className="quick-stat"><span>Unidades / distritos disponíveis</span><strong>{resumo.escopos}</strong></div>
            <div className="quick-stat"><span>Rascunhos e tarefas iniciadas</span><strong>{t.EM_ANDAMENTO}</strong></div>
            <div className="quick-stat"><span>Devolvidas para corrigir</span><strong>{t.DEVOLVIDA}</strong></div>
            <Link to="/preenchimento" className="text-link">Ir para minhas tarefas →</Link>
          </> : <>
            <div className="quick-stat"><span>Indicadores enviados</span><strong>{t.ENVIADA}</strong></div>
            <div className="quick-stat"><span>Grupos devolvidos</span><strong>{t.DEVOLVIDA}</strong></div>
            <div className="quick-stat"><span>Grupos homologados</span><strong>{t.HOMOLOGADA}</strong></div>
            <Link to="/validacao" className="text-link">Abrir fila de homologação →</Link>
          </>}
        </section>
      </div>
    </>}
    {resumo && !t && <div className="panel empty-panel"><h2>Consulta de resultados ainda não disponível</h2>
      <p className="text-muted">As avaliações dos gestores serão exibidas quando o componente Apuração for implementado. Nenhum resultado foi simulado.</p></div>}
    <section className="dashboard-links"><h2>Acessos rápidos</h2><div className="home-grid">
      {atalhos.map(i => <Link to={i.to} key={i.to} className="home-link">
        <div className="home-link-kicker">{i.grupo}</div><h3>{i.label}</h3><p>{titulos[i.to]}</p><span>Acessar →</span>
      </Link>)}
    </div></section>
    <div className="alert muted">Os números são provenientes da Coleta e se referem ao período selecionado. A contagem não representa a nota da gratificação. Regras indisponíveis não geram nota zero.</div>
  </div>;
}

export function Dashboard() {
  const { usuarioLogado } = useApp();
  if (temPermissao(usuarioLogado, 'acesso.gerenciar_competencia')) return <PainelConfigurador/>;
  return <DashboardOperacional/>;
}
