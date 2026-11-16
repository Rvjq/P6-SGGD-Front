import { useEffect, useMemo, useState } from 'react';
import { buscarNormativa, buscarVersoesNormativas } from '../services/catalogo';
import type { NormativaDetalhe, VersaoConsulta } from '../services/catalogo';
const erroMsg=(e:unknown)=>e instanceof Error?e.message:'Não foi possível carregar a normativa.';
export function ConsultaNormativa(){
  const [versoes,setVersoes]=useState<VersaoConsulta[]>([]); const [id,setId]=useState<number|null>(null);
  const [dados,setDados]=useState<NormativaDetalhe|null>(null); const [categoria,setCategoria]=useState('');
  const [busca,setBusca]=useState(''); const [selecionado,setSelecionado]=useState<number|null>(null); const [erro,setErro]=useState('');
  useEffect(()=>{let vivo=true;buscarVersoesNormativas().then(v=>{if(vivo){setVersoes(v);setId(v.find(x=>x.codigo==='CAM 1.2')?.id??v[0]?.id??null);}}).catch(e=>{if(vivo)setErro(erroMsg(e));});return()=>{vivo=false;};},[]);
  useEffect(()=>{if(!id){setDados(null);return;}let vivo=true;buscarNormativa(id).then(d=>{if(vivo){setDados(d);setErro('');setSelecionado(null);}})
    .catch(e=>{if(vivo)setErro(erroMsg(e));});return()=>{vivo=false;};},[id]);
  const categorias=useMemo(()=>Array.from(new Set(dados?.regras.map(r=>r.categoria)??[])).sort(),[dados]);
  const indicadores=useMemo(()=>{
    const ids=categoria?new Set(dados?.regras.filter(r=>r.categoria===categoria).map(r=>r.indicador_id)):null;
    return (dados?.indicadores??[]).filter(i=>`${i.codigo} ${i.nome}`.toLocaleLowerCase().includes(busca.toLocaleLowerCase()) && (!ids||ids.has(i.id)));
  },[dados,categoria,busca]);
  const indicador=dados?.indicadores.find(i=>i.id===selecionado);
  const regras=dados?.regras.filter(r=>r.indicador_id===selecionado && (!categoria||r.categoria===categoria))??[];
  const pesos=dados?.pesos.filter(p=>p.indicador_id===selecionado && (!categoria||p.categoria===categoria))??[];
  return <div><div className="page-heading"><div><div className="eyebrow">NORMATIVA · CONSULTA</div><h1>Indicadores e regras</h1>
    <p>Consulte o catálogo CAM, os pesos e o estado de implementação de cada regra. Esta tela não altera a normativa.</p></div></div>
    {erro&&<div className="alert error" role="alert">{erro}</div>}
    <section className="panel"><div className="form-inline"><label className="field">Versão<select value={id??''} onChange={e=>setId(Number(e.target.value))}>
      {versoes.map(v=><option value={v.id} key={v.id}>{v.codigo} · {v.titulo}</option>)}</select></label>
      <label className="field">Categoria de avaliação<select value={categoria} onChange={e=>setCategoria(e.target.value)}><option value="">Todas as categorias</option>{categorias.map(c=><option key={c}>{c}</option>)}</select></label>
      <label className="field">Buscar indicador<input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Código ou descrição" /></label></div></section>
    {dados&&<div className="consulta-grid"><section className="panel"><div className="panel-heading"><div><h2>Indicadores ({indicadores.length})</h2>
      <p>{dados.codigo} · {dados.indicadores.length} registros no catálogo</p></div></div>
      <div className="consulta-list">{indicadores.map(i=><button className={`consulta-row${selecionado===i.id?' selected':''}`} key={i.id} type="button" onClick={()=>setSelecionado(i.id)}>
        <strong>{i.codigo} — {i.nome}</strong><small>{i.pai_id?'Subindicador / item':'Indicador principal'}</small></button>)}
        {!indicadores.length&&<p className="text-muted">Nenhum indicador encontrado.</p>}</div>
    </section><section className="panel"><div className="panel-heading"><div><h2>Regra e peso</h2></div></div>
      {indicador?<div className="detail-stack"><h3>{indicador.codigo} — {indicador.nome}</h3>
        {indicador.descricao&&<p>{indicador.descricao}</p>}
        {pesos.length>0&&<><h3>Pesos por categoria</h3><div className="regra-grid">{pesos.map(p=><div key={p.categoria}><strong>{p.categoria}</strong><span>{p.peso}%</span></div>)}</div></>}
        <h3>Regras ({regras.length})</h3>{regras.map(r=><div className="norma-regra" key={r.id}>
          <div className="norma-regra-title"><strong>{r.categoria} · {r.metodo.replaceAll('_',' ')}</strong>
          <span className={`norma-status${r.status==='REVISAR'?' review':''}`}>{r.status==='REVISAR'?'Revisão pendente':r.status}</span></div>
          {r.fonte&&<p><strong>Fonte:</strong> {r.fonte}</p>}{r.formula&&<p><strong>Fórmula:</strong> {r.formula}</p>}
          {r.meta&&<p><strong>Meta:</strong> {r.meta} {r.unidade}</p>}{r.observacoes&&<p>{r.observacoes}</p>}
          {r.status==='REVISAR'&&<p className="notice-inline">Regra pendente de validação. O SGGD não calcula nota para este item.</p>}
        </div>)}{!regras.length&&<p className="text-muted">Nenhuma regra cadastrada para o filtro selecionado.</p>}
      </div>:<p className="text-muted">Selecione um indicador para consultar regras e pesos.</p>}
    </section></div>}
  </div>;
}
