import { api } from './api';
export type SituacaoItem = 'PENDENTE' | 'RASCUNHO' | 'ENVIADO' | 'HOMOLOGADO' | 'DEVOLVIDO' | 'INDISPONIVEL' | 'ATRIBUIDO_A_OUTRO';
export interface DefinicaoCampo { chave: string; rotulo: string; tipo: string; unidade: string; obrigatorio: boolean }
export interface ItemTarefa { indicador: number; codigo: string; nome: string; tipo: 'PREENCHIMENTO' | 'AUTOMATICO' | 'INDISPONIVEL';
  campos: DefinicaoCampo[]; fonte_sugerida: string; unidade_medida: string; aviso: string;
  registro_id: number | null; situacao: SituacaoItem; dados: Record<string, unknown> | null;
  fonte: string; motivo_devolucao: string }
export interface Tarefa { indicador: number; codigo: string; nome: string; peso: string; categoria: number;
  categoria_codigo: string; unidade: number | null; distrito: number | null;
  situacao: string; campos_total: number; campos_preenchidos: number;
  avisos_calculo: string[]; itens: ItemTarefa[] }
export interface EscopoTarefa { tipo: 'UNIDADE' | 'DISTRITO'; id: number; nome: string; codigo: string;
  distrito?: number; distrito_nome?: string; categoria: number; categoria_codigo: string;
  responsaveis?: {id:number;nome:string;categoria:string;categoria_nome?:string}[];
  estado_configuracao?: 'CONFIGURADO' | 'SEM_RESPONSAVEL' | 'SEM_I5_APLICAVEL'; aviso?: string;
  tarefas: Tarefa[] }
export interface PlanoTarefas { competencia: number; escopos: EscopoTarefa[] }
export interface ItemPreenchido { codigo: string; dados: Record<string, number>; fonte: string; observacoes?: string }
export type ReferenciaTarefa = { competencia: number; unidade: number | null; distrito: number | null; indicador: number };
export const buscarTarefas = (id: number) => api<PlanoTarefas>(`/api/coleta/tarefas/?competencia=${id}`);
export const salvarTarefa = (referencia: ReferenciaTarefa, itens: ItemPreenchido[]) =>
  api<{ salvos: { codigo: string; registro_id: number }[] }>('/api/coleta/tarefas/salvar/',
    { method: 'POST', body: JSON.stringify({ ...referencia, itens }) });
export const enviarTarefa = (referencia: ReferenciaTarefa) =>
  api<{ enviados: number }>('/api/coleta/tarefas/enviar/', { method: 'POST', body: JSON.stringify(referencia) });
export interface RegistroRevisao { id: number; codigo: string; nome: string; dados: Record<string, unknown>;
  fonte: string; observacoes: string; situacao: string; registrado_por: number }
export type SituacaoRevisao = 'ENVIADO' | 'HOMOLOGADO' | 'DEVOLVIDO';
export interface GrupoRevisao { competencia: number; unidade: number | null; distrito: number | null;
  distrito_grupo: number; distrito_nome: string; escopo_nome: string;
  categoria: string; indicador: number; indicador_codigo: string; indicador_nome: string;
  situacao: SituacaoRevisao; registrador: string; registrador_email: string;
  revisado_por: string | null; enviado_em: string | null; decidido_em: string | null;
  motivo_devolucao: string;
  responsaveis: {id:number;nome:string;categoria:string;categoria_nome?:string}[];
  itens: RegistroRevisao[] }
export const buscarRevisoes = (id: number, situacao: SituacaoRevisao | 'TODOS' = 'ENVIADO') =>
  api<GrupoRevisao[]>(`/api/coleta/tarefas/revisao/?competencia=${id}&situacao=${situacao}`);
export const decidirRevisao = (ids: number[], decisao: 'HOMOLOGAR' | 'DEVOLVER', motivo = '') =>
  api<{ alterados: number; situacao: string }>('/api/coleta/tarefas/decidir/',
    { method: 'POST', body: JSON.stringify({ ids, decisao, motivo }) });
