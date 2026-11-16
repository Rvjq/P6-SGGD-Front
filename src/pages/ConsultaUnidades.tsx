import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { buscarPainelCadastro } from '../services/catalogo';
import type { PainelCadastro } from '../services/catalogo';
const erroMsg=(e:unknown)=>e instanceof Error?e.message:'Erro ao carregar unidades.';
export function ConsultaUnidades(){
  const [dados,setDados]=useState<PainelCadastro|null>(null);
  const [busca,setBusca]=useState(''); const [distrito,setDistrito]=useState('');
  const [mes,setMes]=useState(new Date().toISOString().slice(0,7));
  const [selecionado,setSelecionado]=useState<number|null>(null); const [erro,setErro]=useState('');
  useEffect(()=>{let vivo=true;buscarPainelCadastro(mes).then(d=>{if(vivo){setDados(d);setErro('');}}).catch(e=>{if(vivo)setErro(erroMsg(e));});return()=>{vivo=false;};},[mes]);
  const lista=useMemo(()=>(dados?.unidades??[]).filter(u=>(!distrito||String(u.distrito_id)===distrito) &&
    `${u.nome} ${u.codigo} ${u.tipo}`.toLocaleLowerCase().includes(busca.toLocaleLowerCase())),[dados,busca,distrito]);
  const item=dados?.unidades.find(u=>u.id===selecionado);
  return <div><div className="page-heading"><div><div className="eyebrow">CADASTRO · ESTRUTURA</div><h1>Unidades de saúde</h1>
    <p>Consulte as unidades cadastradas, seus distritos e os responsáveis avaliados na competência.</p></div></div>
    {erro&&<div className="alert error" role="alert">{erro}</div>}
    <section className="panel"><div className="form-inline">
      <label className="field">Pesquisar unidade<input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Nome, código ou tipo"/></label>
      <label className="field">Distrito<select value={distrito} onChange={e=>setDistrito(e.target.value)}><option value="">Todos os distritos</option>{dados?.distritos.map(d=><option key={d.id} value={d.id}>{d.nome}</option>)}</select></label>
      <label className="field">Referência dos responsáveis<input type="month" value={mes} onChange={e=>setMes(e.target.value)}/></label>
    </div></section>
    <div className="consulta-grid"><section className="panel"><div className="panel-heading"><div><h2>Unidades ({lista.length})</h2><p>Selecione uma linha para consultar seus detalhes.</p></div></div>
      <div className="consulta-list">{lista.map(u=><button className={`consulta-row${selecionado===u.id?' selected':''}`} key={u.id} type="button" onClick={()=>setSelecionado(u.id)}>
        <strong>{u.nome}</strong><span>{u.codigo} · {u.tipo} · {u.distrito}</span><small>{u.responsaveis.length?u.responsaveis.map(r=>r.pessoa).join(', '):'Responsável a definir pelo Configurador'}</small>
      </button>)}{!lista.length&&<p className="text-muted">Nenhuma unidade encontrada.</p>}</div>
    </section><section className="panel"><div className="panel-heading"><div><h2>Detalhes da unidade</h2></div></div>
      {item ? <div className="detail-stack"><h3>{item.nome}</h3><p><strong>Código:</strong> {item.codigo}</p><p><strong>Tipo:</strong> {item.tipo}</p>
        <p><strong>Categoria CAM:</strong> {item.categoria}</p><p><strong>Distrito:</strong> {item.distrito}</p>
        <p><strong>Situação:</strong> {item.ativa?'Ativa':'Inativa'}</p><h3>Responsáveis avaliados</h3>
        {item.responsaveis.map(r=><div className="responsavel-inline" key={r.id}><strong>{r.pessoa}</strong><small>{r.categoria} — {r.categoria_nome || 'Avaliação por tipo de unidade'} · {r.inicio} a {r.fim??'sem término'}</small></div>)}
        {!item.responsaveis.length&&<div className="alert muted">Responsável avaliado a definir pelo Configurador.</div>}
        <Link to="/configuracao/responsabilidades" className="text-link">Gerenciar responsabilidades →</Link>
      </div>:<p className="text-muted">Selecione uma unidade na lista.</p>}
    </section></div>
  </div>;
}
