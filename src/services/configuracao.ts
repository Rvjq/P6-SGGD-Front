import { api } from './api';
import type { UsuarioConsulta } from './catalogo';
import type { CompetenciaColeta } from './coleta';
export interface Versao { id: number; codigo: string; titulo: string }
export interface UnidadeConfig { id: number; codigo: string; nome: string; distrito: number; categoria: string }
export interface DistritoConfig { id: number; codigo: string; nome: string }
export interface RegistradorConfig { id: number; email: string; first_name: string; last_name: string }
export interface OpcoesConfiguracao { versoes: Versao[]; unidades: UnidadeConfig[]; distritos: DistritoConfig[];
  registradores: RegistradorConfig[] }
export interface Autorizacao { id: number; usuario: number; unidade: number | null; distrito: number | null }
export interface Operador { id: number; nome: string; nome_proprio: string; sobrenome: string; cargo: string; email: string; ativo: boolean; papeis: string[] }
interface Paginado<T> { results: T[] }
const lista = <T,>(dados: T[] | Paginado<T>): T[] => Array.isArray(dados) ? dados : dados.results;
export const buscarOpcoesConfiguracao = () => api<OpcoesConfiguracao>('/api/coleta/configuracao/');
export async function listarAutorizacoes() { return lista(await api<Autorizacao[] | Paginado<Autorizacao>>('/api/coleta/autorizacoes/')); }
export const criarAutorizacao = (dados: { usuario: number; unidade?: number; distrito?: number }) =>
  api<Autorizacao>('/api/coleta/autorizacoes/', { method: 'POST', body: JSON.stringify(dados) });
export const excluirAutorizacao = (id: number) => api<void>(`/api/coleta/autorizacoes/${id}/`, { method: 'DELETE' });
export const criarCompetencia = (mes: string, versao: number) =>
  api<CompetenciaColeta>('/api/coleta/competencias/', { method: 'POST', body: JSON.stringify({ mes, versao }) });
export const fecharCompetencia = (id: number) =>
  api<CompetenciaColeta>(`/api/coleta/competencias/${id}/`, { method: 'PATCH', body: JSON.stringify({ estado: 'FECHADA' }) });
export const listarOperadores = () => api<Operador[]>('/api/auth/operadores/');
export const criarOperador = (dados: { nome: string; sobrenome?: string; cargo?: string; email: string; senha: string; papel: string }) =>
  api<Operador>('/api/auth/operadores/', { method: 'POST', body: JSON.stringify(dados) });
export const alterarPapel = (id: number, papel: string) =>
  api<Operador>(`/api/auth/operadores/${id}/`, { method: 'PATCH', body: JSON.stringify({ papel }) });

export const listarUsuariosSistema = () => api<UsuarioConsulta[]>('/api/auth/usuarios/');
