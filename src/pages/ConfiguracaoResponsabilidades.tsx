import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { buscarPainelCadastro, buscarResponsabilidades, criarResponsabilidade } from '../services/catalogo';
import type { PainelCadastro, ResponsabilidadeCadastro } from '../services/catalogo';
const erroMsg=(e:unknown)=>e instanceof Error?e.message:'Não foi possível concluir a operação.';
export function ConfiguracaoResponsabilidades(){
  const [dados,setDados]=useState<PainelCadastro|null>(null); const [responsabilidades,setResponsabilidades]=useState<ResponsabilidadeCadastro[]>([]);
  const [pessoa,setPessoa]=useState(''); const [categoria,setCategoria]=useState(''); const [local,setLocal]=useState('');
  const [inicio,setInicio]=useState(''); const [fim,setFim]=useState(''); const [referencia,setReferencia]=useState('');
  const [erro,setErro]=useState('');const [mensagem,setMensagem]=useState('');const [ocupado,setOcupado]=useState(false);
  async function atualizar(){const [p,r]=await Promise.all([buscarPainelCadastro(),buscarResponsabilidades()]);setDados(p);setResponsabilidades(r);}
  useEffect(()=>{atualizar().catch(e=>setErro(erroMsg(e)));},[]);
  const cat=dados?.categorias.find(c=>String(c.id)===categoria);
  const destinos=cat?.escopo==='UNIDADE'?(dados?.unidades.filter(u=>u.categoria===cat.codigo)??[]):cat?.escopo==='DISTRITO'?(dados?.distritos??[]):[];
  async function criar(e:FormEvent){e.preventDefault();if(!cat||!pessoa||!local||!inicio)return;
    setOcupado(true);setErro('');setMensagem('');try{await criarResponsabilidade({pessoa:Number(pessoa),categoria:Number(categoria),
      ...(cat.escopo==='UNIDADE'?{unidade:Number(local)}:{distrito:Number(local)}),data_inicio:inicio,
      data_fim:fim||null,referencia_designacao:referencia.trim()});await atualizar();setMensagem('Responsabilidade vinculada com sucesso.');setLocal('');setFim('');setReferencia('');}
    catch(e){setErro(erroMsg(e));}finally{setOcupado(false);}}
  const nomePessoa=(id:number)=>dados?.avaliados.find(a=>a.id===id)?.nome??`Pessoa ${id}`;
  const nomeDestino=(r:ResponsabilidadeCadastro)=>r.unidade!=null?dados?.unidades.find(u=>u.id===r.unidade)?.nome??`Unidade ${r.unidade}`:
    dados?.distritos.find(d=>d.id===r.distrito)?.nome??`Distrito ${r.distrito}`;
  const codigoCategoria=(id:number)=>dados?.categorias.find(c=>c.id===id)?.codigo??`Categoria ${id}`;
  return <div><div className="page-heading"><div><div className="eyebrow">CADASTRO · AVALIAÇÃO</div><h1>Responsabilidades</h1>
    <p>Vincule pessoas avaliadas às unidades ou aos distritos, com datas de início e término.</p></div></div>
    {erro&&<div className="alert error" role="alert">{erro}</div>}{mensagem&&<div className="alert success" role="status">{mensagem}</div>}
    <section className="panel"><div className="panel-heading"><div><h2>Nova responsabilidade</h2>
      <p>A categoria define se a responsabilidade é em unidade ou distrito. O vínculo será exibido automaticamente na Coleta.</p></div></div>
      <form className="form-inline" onSubmit={e=>void criar(e)}>
        <label className="field">Pessoa avaliada<select required value={pessoa} onChange={e=>setPessoa(e.target.value)}><option value="">Selecione</option>
          {dados?.avaliados.filter(a=>a.ativa).map(a=><option value={a.id} key={a.id}>{a.nome} · {a.codigo}</option>)}</select></label>
        <label className="field">Categoria<select required value={categoria} onChange={e=>{setCategoria(e.target.value);setLocal('');}}><option value="">Selecione</option>
          {dados?.categorias.map(c=><option value={c.id} key={c.id}>{c.codigo} · {c.nome}</option>)}</select></label>
        <label className="field">{cat?.escopo==='DISTRITO'?'Distrito':'Unidade'}<select required value={local} onChange={e=>setLocal(e.target.value)}><option value="">Selecione</option>
          {destinos.map(d=><option value={d.id} key={d.id}>{d.nome}</option>)}</select></label>
        <label className="field">Início da designação<input required type="date" value={inicio} onChange={e=>setInicio(e.target.value)}/></label>
        <label className="field">Fim (opcional)<input type="date" value={fim} min={inicio||undefined} onChange={e=>setFim(e.target.value)}/></label>
        <label className="field">Referência do ato (opcional)<input value={referencia} onChange={e=>setReferencia(e.target.value)} maxLength={120}/></label>
        <button className="btn btn-primary" disabled={ocupado||!pessoa||!categoria||!local||!inicio}>Vincular responsável</button>
      </form>{!dados?.avaliados.length&&<p className="notice-inline">Cadastre primeiro a pessoa na tela <Link to="/configuracao/avaliados">Pessoas avaliadas</Link>.</p>}
    </section>
    <section className="panel"><div className="panel-heading"><div><h2>Designações cadastradas ({responsabilidades.length})</h2><p>Alterações históricas são preservadas; a Coleta consulta a vigência.</p></div></div>
      <div className="table-scroll"><table className="data-table"><thead><tr><th>Pessoa</th><th>Categoria</th><th>Unidade / distrito</th><th>Início</th><th>Fim</th></tr></thead><tbody>
        {responsabilidades.map(r=><tr key={r.id}><td><strong>{nomePessoa(r.pessoa)}</strong></td><td>{codigoCategoria(r.categoria)}</td>
          <td>{nomeDestino(r)}</td><td>{r.data_inicio}</td><td>{r.data_fim??'Em aberto'}</td></tr>)}
        {!responsabilidades.length&&<tr><td colSpan={5}>Nenhuma responsabilidade definida.</td></tr>}
      </tbody></table></div>
    </section>
  </div>;
}
