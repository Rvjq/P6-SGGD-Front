import { api } from './api';

export type EstadoTarefa = 'NAO_INICIADA' | 'EM_ANDAMENTO' | 'ENVIADA' | 'HOMOLOGADA' | 'DEVOLVIDA' | 'INDISPONIVEL';
export interface TotaisTarefas {
  TOTAL: number;
  NAO_INICIADA: number;
  EM_ANDAMENTO: number;
  ENVIADA: number;
  HOMOLOGADA: number;
  DEVOLVIDA: number;
  INDISPONIVEL: number;
}
export interface ResumoOperacional {
  competencia: number;
  mes: string;
  estado: 'ABERTA' | 'FECHADA';
  perfil: 'CONFIGURADOR' | 'REGISTRADOR' | 'HOMOLOGADOR' | 'CONSULTADOR';
  escopos: number;
  atribuicoes: number;
  operadores: number;
  tarefas: TotaisTarefas | null;
  aviso: string;
}
export const buscarResumo = (competencia: number) =>
  api<ResumoOperacional>(`/api/coleta/resumo/?competencia=${competencia}`);
