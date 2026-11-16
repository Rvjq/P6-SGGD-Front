import { useEffect, useMemo, useState } from 'react';
import { buscarCompetencias, mesCompetencia } from '../services/coleta';
import type { CompetenciaColeta } from '../services/coleta';
import { buscarTarefas, enviarTarefa, salvarTarefa } from '../services/tarefas';
import type { EscopoTarefa, ItemTarefa, PlanoTarefas, Tarefa, ItemPreenchido } from '../services/tarefas';
import { EstadoTarefa, corSituacao } from '../components/EstadoTarefa';

type Edicao = { dados: Record<string, string>; fonte: string; observacoes: string };
function mensagemErro(e: unknown) { return e instanceof Error ? e.message : 'Não foi possível concluir a operação.'; }
function chave(escopo: EscopoTarefa, tarefa: Tarefa) { return `${escopo.tipo}-${escopo.id}-${tarefa.indicador}`; }

export function Preenchimento() {
  const [competencias, setCompetencias] = useState<CompetenciaColeta[]>([]);
  const [competenciaId, setCompetenciaId] = useState<number | null>(null);
  const [plano, setPlano] = useState<PlanoTarefas | null>(null);
  const [selecionada, setSelecionada] = useState('');
  const [edicoes, setEdicoes] = useState<Record<string, Edicao>>({});
  const [alterados, setAlterados] = useState<string[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');

  useEffect(() => {
    let ativo = true;
    buscarCompetencias().then(lista => { if (!ativo) return; setCompetencias(lista);
      setCompetenciaId(lista.find(c => c.estado === 'ABERTA')?.id ?? lista[0]?.id ?? null);
    }).catch(e => { if (ativo) setErro(mensagemErro(e)); }).finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);
  async function atualizar(id: number) { setPlano(await buscarTarefas(id)); }
  useEffect(() => {
    let ativo = true;
    setPlano(null); setErro(''); setMensagem(''); setSelecionada('');
    if (competenciaId === null) return;
    setCarregando(true);
    buscarTarefas(competenciaId).then(p => { if (ativo) setPlano(p); })
      .catch(e => { if (ativo) setErro(mensagemErro(e)); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [competenciaId]);

  const agrupados = useMemo(() => {
    const grupos = new Map<string, { id: string; nome: string; escopos: EscopoTarefa[] }>();
    for (const e of plano?.escopos ?? []) {
      const chaveDistrito = String(e.tipo === 'DISTRITO' ? e.id : (e.distrito ?? 'sem-distrito'));
      if (!grupos.has(chaveDistrito)) grupos.set(chaveDistrito, {
        id: chaveDistrito, nome: e.tipo === 'DISTRITO' ? e.nome : (e.distrito_nome ?? 'Distrito não informado'), escopos: [],
      });
      grupos.get(chaveDistrito)!.escopos.push(e);
    }
    return [...grupos.values()].sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
  }, [plano]);
  const todas = useMemo(() => (plano?.escopos ?? []).flatMap(escopo =>
    escopo.tarefas.map(tarefa => ({ escopo, tarefa, chave: chave(escopo, tarefa) }))), [plano]);
  const atual = todas.find(t => t.chave === selecionada) ?? todas[0] ?? null;
  const itemAssinatura = atual?.chave ?? '';
  useEffect(() => {
    if (!atual) { setEdicoes({}); setAlterados([]); return; }
    const novos: Record<string, Edicao> = {};
    for (const item of atual.tarefa.itens) {
      const dados: Record<string, string> = {};
      for (const campo of item.campos) dados[campo.chave] = String(item.dados?.[campo.chave] ?? '');
      novos[item.codigo] = { dados, fonte: item.fonte ?? '', observacoes: '' };
    }
    setEdicoes(novos); setAlterados([]);
  // A escolha e o plano vindo do banco redefinem o formulário; edições locais não são persistidas.
  }, [itemAssinatura, plano]);

  const competencia = competencias.find(c => c.id === competenciaId);
  const bloqueada = competencia?.estado !== 'ABERTA';
  const podeSalvar = (item: ItemTarefa) => item.tipo === 'PREENCHIMENTO' &&
    !['HOMOLOGADO', 'ENVIADO', 'ATRIBUIDO_A_OUTRO'].includes(item.situacao) && !bloqueada;
  function atualizarEdicao(codigo: string, fn: (old: Edicao) => Edicao) {
    setEdicoes(ant => ({ ...ant, [codigo]: fn(ant[codigo] ?? { dados: {}, fonte: '', observacoes: '' }) }));
    setAlterados(ant => ant.includes(codigo) ? ant : [...ant, codigo]);
  }
  async function salvar() {
    if (!atual || competenciaId === null || !alterados.length) return;
    setErro(''); setMensagem(''); setSalvando(true);
    try {
      const itens: ItemPreenchido[] = alterados.map(codigo => {
        const definicao = atual.tarefa.itens.find(i => i.codigo === codigo)!;
        const entrada = edicoes[codigo];
        if (!entrada.fonte.trim()) throw new Error(`${codigo}: informe a fonte dos dados.`);
        const dados: Record<string, number> = {};
        for (const campo of definicao.campos) {
          const bruto = entrada.dados[campo.chave]?.trim();
          if (!bruto || !Number.isFinite(Number(bruto)) || Number(bruto) < 0)
            throw new Error(`${codigo}: informe ${campo.rotulo.toLowerCase()} com um número válido.`);
          if (campo.chave === 'denominador' && Number(bruto) === 0)
            throw new Error(`${codigo}: o denominador deve ser maior que zero.`);
          if (campo.chave === 'nota' && Number(bruto) > 100)
            throw new Error(`${codigo}: a nota deve ser de 0 a 100.`);
          dados[campo.chave] = Number(bruto);
        }
        return { codigo, dados, fonte: entrada.fonte.trim(), observacoes: entrada.observacoes };
      });
      await salvarTarefa({ competencia: competenciaId, unidade: atual.tarefa.unidade,
        distrito: atual.tarefa.distrito, indicador: atual.tarefa.indicador }, itens);
      await atualizar(competenciaId);
      setMensagem(`${itens.length} subindicador(es) salvo(s) como rascunho.`);
    } catch(e) { setErro(mensagemErro(e)); }
    finally { setSalvando(false); }
  }
  async function enviar() {
    if (!atual || competenciaId === null) return;
    if (alterados.length) { setErro('Salve suas alterações antes de enviar.'); return; }
    setErro(''); setMensagem(''); setSalvando(true);
    try {
      const result = await enviarTarefa({ competencia: competenciaId, unidade: atual.tarefa.unidade,
        distrito: atual.tarefa.distrito, indicador: atual.tarefa.indicador });
      await atualizar(competenciaId);
      setMensagem(`${result.enviados} lançamento(s) enviado(s) para homologação.`);
    } catch(e) { setErro(mensagemErro(e)); }
    finally { setSalvando(false); }
  }

  return <div>
    <div className="page-heading"><div><div className="eyebrow">COLETA CAM 1.2</div>
      <h1>Coleta por unidade</h1><p>Navegue por período, distrito e unidade. Os indicadores atribuídos aparecem automaticamente.</p></div>
      <label className="field compact-field">Período de avaliação
        <select aria-label="Período de avaliação" value={competenciaId ?? ''} onChange={e => setCompetenciaId(Number(e.target.value))}>
          {competencias.map(c => <option key={c.id} value={c.id}>{mesCompetencia(c.mes)} · {c.estado === 'ABERTA' ? 'Aberto' : 'Encerrado'}</option>)}
        </select></label>
    </div>
    {erro && <div className="alert error" role="alert">{erro}</div>}
    {mensagem && <div className="alert success" role="status">{mensagem}</div>}
    {carregando && <div className="panel">Carregando dados reais da Coleta...</div>}
    {!carregando && !competencias.length && <div className="empty-state">Nenhum período cadastrado. O Configurador deve abrir um período de avaliação.</div>}
    {!carregando && plano && !todas.length && <div className="empty-state">Não há tarefas de preenchimento neste período. Confira as atribuições e, para distritos, se existem gestores com indicadores próprios aplicáveis.</div>}
    {!carregando && plano && !!todas.length && <div className="status-overview" aria-label="Resumo das suas tarefas">
      <span className="summary-total"><strong>{todas.length}</strong> tarefas do período</span>
      {(['HOMOLOGADA','ENVIADA','EM_ANDAMENTO','DEVOLVIDA','NAO_INICIADA'] as const).map(estado =>
        <span key={estado} className={`status-count status-${corSituacao(estado)}`}>
          <EstadoTarefa estado={estado}/><strong>{todas.filter(t => t.tarefa.situacao === estado).length}</strong>
        </span>)}
    </div>}
    {!carregando && plano && !!todas.length && <div className="workbench">
      <aside className="workbench-menu" aria-label="Unidades e indicadores">
        <div className="work-period-title">{competencia ? mesCompetencia(competencia.mes) : 'Período selecionado'}</div>
        {agrupados.map(grupo => <details className="work-district" key={grupo.id} open>
          <summary>Distrito · {grupo.nome} <small>{grupo.escopos.length} local(is)</small></summary>
          {grupo.escopos.map(escopo => <details key={`${escopo.tipo}-${escopo.id}`} className="work-scope" open>
            <summary><strong>{escopo.nome}</strong><small>{escopo.tipo === 'UNIDADE' ? `${escopo.categoria_codigo} · Unidade` : 'Dados distritais'}</small>
              <small>{escopo.responsaveis?.length ? `Avaliado(s): ${escopo.responsaveis.map(r=>`${r.nome} (${r.categoria} — ${r.categoria_nome || 'categoria distrital'})`).join(', ')}` : 'Responsável avaliado a definir'}</small></summary>
            {!escopo.tarefas.length && escopo.aviso && <p className="notice-inline">{escopo.aviso}</p>}
            {escopo.tarefas.map(tarefa => <button type="button" key={tarefa.indicador}
              className={`task-nav state-${corSituacao(tarefa.situacao)}${atual?.chave === chave(escopo, tarefa) ? ' selected' : ''}`}
              onClick={() => { if (alterados.length && !window.confirm('Descartar campos não salvos?')) return;
                setSelecionada(chave(escopo, tarefa)); setErro(''); setMensagem(''); }}>
              <span className="task-title">{tarefa.codigo}. {tarefa.nome}</span>
              <span className="task-meta">{tarefa.campos_preenchidos}/{tarefa.campos_total} itens preenchidos</span><EstadoTarefa estado={tarefa.situacao}/>
            </button>)}
          </details>)}
        </details>)}
      </aside>
      {atual && <section className="workbench-detail">
        <div className="task-heading"><div><div className="eyebrow">{atual.escopo.nome} · {atual.escopo.tipo === 'DISTRITO' ? 'Registro distrital compartilhado' : atual.tarefa.categoria_codigo}</div>
          <h2>{atual.tarefa.codigo}. {atual.tarefa.nome}</h2>
          <p className="responsavel-lancamento">{atual.escopo.responsaveis?.length ?
            `Responsável avaliado: ${atual.escopo.responsaveis.map(r=>`${r.nome} (${r.categoria} — ${r.categoria_nome || 'categoria distrital'})`).join(', ')}` :
            'Responsável avaliado: a definir pelo Configurador'}</p>
          <p>Preenchidos {atual.tarefa.campos_preenchidos} de {atual.tarefa.campos_total} itens disponíveis.</p></div>
          <EstadoTarefa estado={atual.tarefa.situacao}/>
        </div>
        <div className="progress-track"><div style={{ width: `${atual.tarefa.campos_total ? 100 * atual.tarefa.campos_preenchidos/atual.tarefa.campos_total : 0}%` }}/></div>
        {bloqueada && <div className="alert muted">Período encerrado: os lançamentos estão em modo de consulta.</div>}
        {atual.tarefa.avisos_calculo.map((a, i) => <div className="alert muted" key={i}>{a}</div>)}
        {atual.tarefa.itens.map(item => <article className="item-form" key={item.codigo}>
          <div className="item-header"><div><div className="eyebrow">{item.codigo}</div><h3>{item.nome}</h3></div>
            <EstadoTarefa estado={item.situacao}/></div>
          {item.aviso && <p className="item-helper">{item.aviso}</p>}
          {item.tipo === 'PREENCHIMENTO' ? <>
            {item.motivo_devolucao && <div className="alert error">Devolvido: {item.motivo_devolucao}</div>}
            <div className="input-grid">
              {item.campos.map(campo => <label className="field" key={campo.chave}>{campo.rotulo}
                <input type="number" step="any" min="0" aria-label={`${item.nome} — ${campo.rotulo}`}
                  value={edicoes[item.codigo]?.dados[campo.chave] ?? ''}
                  disabled={!podeSalvar(item) || salvando}
                  onChange={e => atualizarEdicao(item.codigo, old => ({ ...old,
                    dados: { ...old.dados, [campo.chave]: e.target.value } }))}/>
                <small>{campo.unidade}</small>
              </label>)}
              <label className="field">Fonte dos dados *
                <input type="text" maxLength={255} value={edicoes[item.codigo]?.fonte ?? ''}
                  disabled={!podeSalvar(item) || salvando}
                  placeholder={item.fonte_sugerida || 'Informe o sistema ou relatório de origem'}
                  onChange={e => atualizarEdicao(item.codigo, old => ({ ...old, fonte: e.target.value }))}/>
              </label>
            </div>
            {item.situacao === 'DEVOLVIDO' && <p className="item-helper">Corrija o valor e salve novamente para reenviar.</p>}
          </> : <div className="notice-inline">{item.tipo === 'INDISPONIVEL'
            ? 'Regra ainda não definida. Este item não contará como zero nem bloqueará os demais.'
            : 'Resultado derivado automaticamente. Não precisa de preenchimento nesta etapa.'}</div>}
        </article>)}
        <div className="task-actions">
          <span className="item-helper">A Coleta salva dados; as notas serão calculadas na Apuração.</span>
          <button className="btn" type="button" disabled={salvando || !alterados.length || bloqueada} onClick={() => void salvar()}>
            {salvando ? 'Salvando...' : `Salvar rascunho${alterados.length ? ` (${alterados.length})` : ''}`}</button>
          <button className="btn btn-primary" type="button" disabled={salvando || bloqueada || alterados.length > 0 || !atual.tarefa.campos_total ||
            atual.tarefa.campos_preenchidos !== atual.tarefa.campos_total || !['EM_ANDAMENTO', 'DEVOLVIDA'].includes(atual.tarefa.situacao)}
            onClick={() => void enviar()}>Enviar para homologação</button>
        </div>
      </section>}
    </div>}
  </div>;
}
