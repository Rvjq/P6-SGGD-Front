import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { buscarPainelCadastro } from '../services/catalogo';
import type { PainelCadastro } from '../services/catalogo';
const erroMsg=(e:unknown)=>e instanceof Error?e.message:'Erro ao consultar distritos.';
export function ConsultaDistritos(){
  const [dados,setDados]=useState<PainelCadastro|null>(null);
  const [mes,setMes]=useState(new Date().toISOString().slice(0,7));
  const [selecionado,setSelecionado]=useState<number|null>(null); const [busca,setBusca]=useState(''); const [erro,setErro]=useState('');
  useEffect(()=>{let vivo=true;buscarPainelCadastro(mes).then(d=>{if(vivo){setDados(d);setErro('');}}).catch(e=>{if(vivo)setErro(erroMsg(e));});return()=>{vivo=false;};},[mes]);
  const lista=useMemo(()=>(dados?.distritos??[]).filter(d=>`${d.nome} ${d.codigo}`.toLowerCase().includes(busca.toLowerCase())),[dados,busca]);
  const item=dados?.distritos.find(d=>d.id===selecionado);
  const unidades=dados?.unidades.filter(u=>u.distrito_id===selecionado)??[];
  return <div><div className="page-heading"><div><div className="eyebrow">CADASTRO · ESTRUTURA</div><h1>Distritos sanitários</h1>
      <p>Consulte cada distrito, suas unidades e as pessoas com responsabilidade distrital.</p></div></div>
    {erro&&<div className="alert error" role="alert">{erro}</div>}
    <section className="panel"><div className="form-inline"><label className="field">Pesquisar distrito<input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Código ou nome"/></label>
      <label className="field">Referência dos responsáveis<input type="month" value={mes} onChange={e=>setMes(e.target.value)}/></label></div></section>
    <div className="consulta-grid"><section className="panel"><div className="panel-heading"><div><h2>Distritos ({lista.length})</h2></div></div>
      <div className="consulta-list">{lista.map(d=><button key={d.id} type="button" className={`consulta-row${selecionado===d.id?' selected':''}`} onClick={()=>setSelecionado(d.id)}>
        <strong>{d.codigo} — {d.nome}</strong><span>{d.total_unidades} unidade(s) cadastrada(s)</span>
        <small>{d.responsaveis.length?d.responsaveis.map(r=>`${r.pessoa} (${r.categoria})`).join(', '):'Responsável a definir pelo Configurador'}</small></button>)}
        {!lista.length&&<p className="text-muted">Nenhum distrito encontrado.</p>}</div>
    </section><section className="panel"><div className="panel-heading"><div><h2>Detalhes do distrito</h2></div></div>
      {item?<div className="detail-stack"><h3>{item.nome}</h3><p><strong>Código:</strong> {item.codigo}</p><p><strong>Situação:</strong> {item.ativo?'Ativo':'Inativo'}</p>
        <h3>Responsáveis avaliados no distrito</h3>{item.responsaveis.map(r=><div className="responsavel-inline" key={r.id}><strong>{r.pessoa}</strong><small>{r.categoria} — {r.categoria_nome || 'Categoria distrital'} · {r.inicio} a {r.fim??'sem término'}</small></div>)}
        {!item.responsaveis.length&&<p className="notice-inline">Responsável avaliado a definir pelo Configurador.</p>}
        <h3>Unidades vinculadas ({unidades.length})</h3><div className="consulta-sublist">{unidades.map(u=><div key={u.id} className="responsavel-inline"><strong>{u.nome}</strong>
          <small>{u.tipo} · {u.categoria}</small></div>)}{!unidades.length&&<p className="text-muted">Ainda não há unidades cadastradas neste distrito.</p>}</div>
        <Link to="/configuracao/responsabilidades" className="text-link">Gerenciar responsáveis →</Link>
      </div>:<p className="text-muted">Selecione um distrito na lista.</p>}
    </section></div>
  </div>;
}
