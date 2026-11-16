import { useEffect, useMemo, useState } from 'react';
import { buscarCompetencias, mesCompetencia } from '../services/coleta';
import type { CompetenciaColeta } from '../services/coleta';
import { buscarRevisoes, decidirRevisao } from '../services/tarefas';
import type { GrupoRevisao, SituacaoRevisao } from '../services/tarefas';
import { useApp } from '../context/AppContext';
import { EstadoTarefa } from '../components/EstadoTarefa';

const filtros: { valor: SituacaoRevisao; rotulo: string; vazio: string }[] = [
  { valor: 'ENVIADO', rotulo: 'Aguardando análise', vazio: 'Nenhum indicador aguardando homologação neste período.' },
  { valor: 'HOMOLOGADO', rotulo: 'Homologados', vazio: 'Nenhum indicador homologado neste período.' },
  { valor: 'DEVOLVIDO', rotulo: 'Devolvidos', vazio: 'Nenhum indicador devolvido neste período.' },
];

function mensagemErro(e: unknown) {
  return e instanceof Error ? e.message : 'Não foi possível concluir a operação.';
}
function textoCampo(chave: string) {
  return ({ numerador: 'Quantidade atendida', denominador: 'Quantidade total',
    valor: 'Resultado aferido', nota: 'Nota aferida' } as Record<string, string>)[chave] || chave;
}
function textoValor(valor: unknown) {
  if (valor === null || valor === undefined) return 'Não informado';
  if (typeof valor === 'object') return JSON.stringify(valor);
  return String(valor);
}
function formatarData(valor: string | null | undefined) {
  if (!valor) return '—';
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? '—' : data.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}
function chaveGrupo(g: GrupoRevisao) {
  return `${g.competencia}-${g.unidade ? `U${g.unidade}` : `D${g.distrito}`}-${g.categoria}-${g.indicador}-${g.situacao}`;
}

export function Validacao() {
  const { usuarioLogado } = useApp();
  const [competencias, setCompetencias] = useState<CompetenciaColeta[]>([]);
  const [competenciaId, setCompetenciaId] = useState<number | null>(null);
  const [grupos, setGrupos] = useState<GrupoRevisao[]>([]);
  const [situacao, setSituacao] = useState<SituacaoRevisao>('ENVIADO');
  const [pesquisa, setPesquisa] = useState('');
  const [selecionado, setSelecionado] = useState('');
  const [acao, setAcao] = useState<'HOMOLOGAR' | 'DEVOLVER' | null>(null);
  const [motivo, setMotivo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');

  useEffect(() => {
    let vivo = true;
    buscarCompetencias().then(lista => {
      if (!vivo) return;
      setCompetencias(lista);
      setCompetenciaId(lista.find(c => c.estado === 'ABERTA')?.id ?? lista[0]?.id ?? null);
    }).catch(e => { if (vivo) setErro(mensagemErro(e)); })
      .finally(() => { if (vivo) setCarregando(false); });
    return () => { vivo = false; };
  }, []);

  useEffect(() => {
    let vivo = true;
    setGrupos([]); setErro(''); setMensagem(''); setSelecionado(''); setAcao(null);
    if (competenciaId === null) return;
    setCarregando(true);
    buscarRevisoes(competenciaId, 'TODOS')
      .then(lista => { if (vivo) setGrupos(lista); })
      .catch(e => { if (vivo) setErro(mensagemErro(e)); })
      .finally(() => { if (vivo) setCarregando(false); });
    return () => { vivo = false; };
  }, [competenciaId]);

  const contagens = useMemo(() => ({
    ENVIADO: grupos.filter(g => g.situacao === 'ENVIADO').length,
    HOMOLOGADO: grupos.filter(g => g.situacao === 'HOMOLOGADO').length,
    DEVOLVIDO: grupos.filter(g => g.situacao === 'DEVOLVIDO').length,
  }), [grupos]);

  const filtrados = useMemo(() => {
    const termo = pesquisa.trim().toLocaleLowerCase('pt-BR');
    return grupos.filter(g => g.situacao === situacao && (!termo ||
      [g.distrito_nome, g.escopo_nome, g.indicador_codigo, g.indicador_nome,
        g.registrador, ...g.responsaveis.map(r => r.nome)]
        .some(valor => valor.toLocaleLowerCase('pt-BR').includes(termo))));
  }, [grupos, situacao, pesquisa]);
  const atual = filtrados.find(g => chaveGrupo(g) === selecionado) ?? filtrados[0] ?? null;
  const idsEnviados = atual?.itens.filter(i => i.situacao === 'ENVIADO').map(i => i.id) ?? [];
  const temRegistroProprio = atual?.itens.some(i => i.registrado_por === usuarioLogado?.id) ?? false;
  const podeDecidir = Boolean(atual && atual.situacao === 'ENVIADO' && idsEnviados.length && !temRegistroProprio && !ocupado);

  function trocarFiltro(valor: SituacaoRevisao) {
    setSituacao(valor); setSelecionado(''); setAcao(null); setMotivo(''); setErro('');
  }

  async function decidir() {
    if (competenciaId === null || !atual || !acao || !podeDecidir) return;
    if (acao === 'DEVOLVER' && !motivo.trim()) {
      setErro('Escreva uma justificativa para devolver o indicador.'); return;
    }
    setOcupado(true); setErro(''); setMensagem('');
    try {
      const resposta = await decidirRevisao(idsEnviados, acao, motivo.trim());
      setSelecionado(''); setAcao(null); setMotivo('');
      setMensagem(`${resposta.alterados} lançamento(s) ${acao === 'HOMOLOGAR' ? 'homologado(s)' : 'devolvido(s) para correção'}.`);
      try {
        setGrupos(await buscarRevisoes(competenciaId, 'TODOS'));
      } catch {
        setErro('A decisão foi registrada, mas não foi possível atualizar a lista. Reabra o período para consultar o estado atual.');
      }
    } catch (e) { setErro(mensagemErro(e)); }
    finally { setOcupado(false); }
  }

  return <div>
    <div className="page-heading">
      <div><div className="eyebrow">VALIDAÇÃO DOS DADOS</div><h1>Homologação</h1>
        <p>Revise os valores, as fontes e as observações. Homologue o indicador inteiro ou devolva-o com justificativa.</p></div>
      <label className="field compact-field">Período de avaliação
        <select value={competenciaId ?? ''} onChange={e => setCompetenciaId(e.target.value ? Number(e.target.value) : null)}>
          {!competencias.length && <option value="">Nenhum período disponível</option>}
          {competencias.map(c => <option key={c.id} value={c.id}>{mesCompetencia(c.mes)} · {c.estado === 'ABERTA' ? 'Aberto' : 'Encerrado'}</option>)}
        </select>
      </label>
    </div>

    {erro && <div className="alert error" role="alert">{erro}</div>}
    {mensagem && <div className="alert success" role="status">{mensagem}</div>}
    <div className="review-overview" aria-label="Indicadores por situação">
      {filtros.map(f => <button key={f.valor} type="button"
        className={`review-overview-card${situacao === f.valor ? ' active' : ''}`}
        aria-pressed={situacao === f.valor} onClick={() => trocarFiltro(f.valor)}>
        <span className="review-overview-label"><EstadoTarefa estado={f.valor} /></span>
        <strong>{contagens[f.valor]}</strong><small>{f.rotulo}</small>
      </button>)}
    </div>

    {carregando && <div className="panel" role="status">Carregando indicadores do período...</div>}
    {!carregando && competenciaId === null && <div className="empty-state">Abra ou selecione um período de avaliação para consultar os lançamentos.</div>}
    {!carregando && competenciaId !== null && <div className="review-search-row">
      <label className="field">Buscar por distrito, unidade, indicador ou pessoa
        <input type="search" value={pesquisa} onChange={e => { setPesquisa(e.target.value); setSelecionado(''); setAcao(null); }}
          placeholder="Ex.: Distrito I, USF, medicamentos..." />
      </label>
      <span className="review-results-count">{filtrados.length} indicador(es) encontrado(s)</span>
    </div>}
    {!carregando && competenciaId !== null && !filtrados.length &&
      <div className="empty-state">{pesquisa.trim() ? 'Nenhum indicador corresponde à busca.' : filtros.find(f => f.valor === situacao)?.vazio}</div>}

    {!carregando && filtrados.length > 0 && <div className="workbench">
      <aside className="workbench-menu" aria-label="Indicadores para homologação">
        <div className="workbench-menu-title">{filtros.find(f => f.valor === situacao)?.rotulo}</div>
        {Array.from(new Set(filtrados.map(g => g.distrito_grupo))).map(distritoId => {
          const gruposDistrito = filtrados.filter(g => g.distrito_grupo === distritoId);
          return <div key={distritoId} className="review-district-group">
            <div className="review-district-title">{gruposDistrito[0].distrito_nome}</div>
            {gruposDistrito.map(g => <button type="button" key={chaveGrupo(g)}
              className={`task-nav${atual && chaveGrupo(atual) === chaveGrupo(g) ? ' selected' : ''}`}
              aria-pressed={atual ? chaveGrupo(atual) === chaveGrupo(g) : false}
              onClick={() => { setSelecionado(chaveGrupo(g)); setAcao(null); setMotivo(''); setErro(''); }}>
              <strong>{g.escopo_nome}</strong>
              <span>{g.indicador_codigo}. {g.indicador_nome}</span>
              <small>{g.unidade ? `Unidade · ${g.categoria}` : 'Dado distrital'} · {g.itens.length} lançamento(s)</small>
            </button>)}
          </div>;
        })}
      </aside>

      {atual && <section className="workbench-detail" aria-label="Detalhe do indicador">
        <div className="task-heading">
          <div>
            <div className="eyebrow">{atual.distrito_nome} · {atual.unidade ? 'Unidade' : 'Dado distrital'}</div>
            <h2>{atual.indicador_codigo}. {atual.indicador_nome}</h2>
            <p>{atual.escopo_nome} · Categoria técnica {atual.categoria}</p>
          </div>
          <EstadoTarefa estado={atual.situacao} />
        </div>
        <div className="review-context">
          <div><span>Registrado por</span><strong>{atual.registrador}</strong><small>{atual.registrador_email}</small></div>
          <div><span>Enviado em</span><strong>{formatarData(atual.enviado_em)}</strong></div>
          <div><span>Subindicadores</span><strong>{atual.itens.length} registro(s)</strong></div>
        </div>
        <div className="responsavel-lancamento">
          <strong>Responsáveis avaliados:</strong>{' '}
          {atual.responsaveis.length ? atual.responsaveis.map(r => `${r.nome} (${r.categoria} — ${r.categoria_nome || 'categoria'})`).join('; ')
            : 'A definir pelo Configurador'}
        </div>
        {atual.situacao !== 'ENVIADO' && <div className="review-decision-summary">
          <strong>{atual.situacao === 'HOMOLOGADO' ? 'Indicador homologado' : 'Indicador devolvido para correção'}</strong>
          <span>{atual.revisado_por ? `Revisão: ${atual.revisado_por}` : 'Revisor não identificado'} · {formatarData(atual.decidido_em)}</span>
          {atual.situacao === 'DEVOLVIDO' && <p><strong>Justificativa:</strong> {atual.motivo_devolucao || 'Não registrada'}</p>}
        </div>}

        <div className="review-items-title"><h3>Dados informados</h3><span>{atual.itens.length} item(ns)</span></div>
        {atual.itens.map(i => <article key={i.id} className="review-item">
          <div className="item-header"><div><div className="eyebrow">{i.codigo}</div><h3>{i.nome}</h3></div></div>
          <dl className="review-values">{Object.entries(i.dados).map(([campo, valor]) =>
            <div key={campo}><dt>{textoCampo(campo)}</dt><dd>{textoValor(valor)}</dd></div>)}</dl>
          <p className="item-helper"><strong>Fonte:</strong> {i.fonte}</p>
          {i.observacoes && <p className="item-helper"><strong>Observações:</strong> {i.observacoes}</p>}
        </article>)}
        {temRegistroProprio && <div className="alert muted">Você não pode homologar ou devolver os próprios lançamentos.</div>}
        {atual.situacao === 'ENVIADO' && <>
          {acao && <div className="review-confirmation" role="region" aria-label="Confirmação da decisão">
            <strong>{acao === 'HOMOLOGAR' ? 'Confirmar homologação' : 'Devolver indicador para correção'}</strong>
            <p>{acao === 'HOMOLOGAR'
              ? `Você confirma a homologação dos ${idsEnviados.length} lançamento(s) deste indicador? Os valores ficarão bloqueados para edição.`
              : 'Especifique o que deve ser corrigido. Todos os lançamentos enviados deste indicador serão devolvidos ao Registrador.'}</p>
            {acao === 'DEVOLVER' && <label className="field">Justificativa (obrigatória)
              <textarea rows={3} maxLength={2000} value={motivo} onChange={e => setMotivo(e.target.value)}
                placeholder="Ex.: conferir o relatório de origem e corrigir os valores" />
              <small>{motivo.length}/2000 caracteres</small>
            </label>}
          </div>}
          <div className="task-actions">
            <span className="item-helper">A homologação valida os dados. As notas serão calculadas posteriormente na Apuração.</span>
            {!acao ? <>
              <button className="btn" type="button" disabled={!podeDecidir}
                onClick={() => { setAcao('DEVOLVER'); setMotivo(''); }}>Devolver</button>
              <button className="btn btn-primary" type="button" disabled={!podeDecidir}
                onClick={() => setAcao('HOMOLOGAR')}>Homologar indicador</button>
            </> : <>
              <button className="btn" type="button" disabled={ocupado} onClick={() => { setAcao(null); setMotivo(''); }}>Cancelar</button>
              <button className={`btn ${acao === 'DEVOLVER' ? 'btn-danger' : 'btn-primary'}`}
                type="button" disabled={!podeDecidir || (acao === 'DEVOLVER' && !motivo.trim())}
                onClick={() => void decidir()}>{ocupado ? 'Salvando...' : acao === 'DEVOLVER' ? 'Confirmar devolução' : 'Confirmar homologação'}</button>
            </>}
          </div>
        </>}
      </section>}
    </div>}
  </div>;
}
