import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { buscarPainelCadastro, criarAvaliado } from '../services/catalogo';
import type { PainelCadastro } from '../services/catalogo';
const erroMsg=(e:unknown)=>e instanceof Error?e.message:'Não foi possível concluir a operação.';
export function ConfiguracaoAvaliados(){
  const [dados,setDados]=useState<PainelCadastro|null>(null); const [codigo,setCodigo]=useState('');const [nome,setNome]=useState('');
  const [busca,setBusca]=useState('');const [erro,setErro]=useState('');const [mensagem,setMensagem]=useState('');const [ocupado,setOcupado]=useState(false);
  async function atualizar(){setDados(await buscarPainelCadastro());}
  useEffect(()=>{atualizar().catch(e=>setErro(erroMsg(e)));},[]);
  async function criar(e:FormEvent){e.preventDefault();setOcupado(true);setErro('');setMensagem('');
    try{await criarAvaliado({codigo:codigo.trim(),nome:nome.trim()});setCodigo('');setNome('');await atualizar();setMensagem('Pessoa avaliada cadastrada. Defina suas responsabilidades na próxima tela.');}
    catch(e){setErro(erroMsg(e));}finally{setOcupado(false);}}
  const avaliados=(dados?.avaliados??[]).filter(a=>`${a.nome} ${a.codigo}`.toLowerCase().includes(busca.toLowerCase()));
  return <div><div className="page-heading"><div><div className="eyebrow">CADASTRO · AVALIAÇÃO</div><h1>Pessoas avaliadas</h1>
    <p>Cadastre gestores, supervisores e coordenadores. Eles não precisam possuir conta no SGGD.</p></div></div>
    {erro&&<div className="alert error" role="alert">{erro}</div>}{mensagem&&<div className="alert success" role="status">{mensagem}</div>}
    <section className="panel"><div className="panel-heading"><div><h2>Cadastrar pessoa avaliada</h2><p>O identificador deve ser único na base.</p></div></div>
      <form className="form-inline" onSubmit={e=>void criar(e)}><label className="field">Identificador<input required value={codigo} onChange={e=>setCodigo(e.target.value)} maxLength={40} placeholder="Código interno"/></label>
        <label className="field">Nome completo<input required value={nome} onChange={e=>setNome(e.target.value)} maxLength={180} placeholder="Nome da pessoa"/></label>
        <button className="btn btn-primary" type="submit" disabled={ocupado||!codigo.trim()||!nome.trim()}>Cadastrar avaliado</button></form>
    </section>
    <section className="panel"><div className="panel-heading"><div><h2>Cadastros existentes ({avaliados.length})</h2><p>Depois de cadastrar uma pessoa, defina sua unidade ou distrito de responsabilidade.</p></div>
      <Link className="btn btn-sm" to="/configuracao/responsabilidades">Responsabilidades →</Link></div>
      <label className="field">Pesquisar<input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Nome ou identificador" /></label>
      <div className="table-scroll"><table className="data-table"><thead><tr><th>Identificador</th><th>Nome</th><th>Situação</th></tr></thead><tbody>
        {avaliados.map(a=><tr key={a.id}><td>{a.codigo}</td><td><strong>{a.nome}</strong></td><td>{a.ativa?'Ativa':'Inativa'}</td></tr>)}
        {!avaliados.length&&<tr><td colSpan={3}>Nenhuma pessoa avaliada cadastrada.</td></tr>}
      </tbody></table></div>
    </section>
  </div>;
}
