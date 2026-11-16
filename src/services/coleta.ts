import { api } from './api';
export interface CompetenciaColeta { id: number; mes: string; versao: number; estado: 'ABERTA' | 'FECHADA' }
interface Paginado<T> { results: T[] }
export async function buscarCompetencias(): Promise<CompetenciaColeta[]> {
  const dados = await api<CompetenciaColeta[] | Paginado<CompetenciaColeta>>('/api/coleta/competencias/');
  return Array.isArray(dados) ? dados : dados.results;
}
export function mesCompetencia(mes: string): string {
  const [ano, numeroMes] = mes.split('-'); return `${numeroMes}/${ano}`;
}
