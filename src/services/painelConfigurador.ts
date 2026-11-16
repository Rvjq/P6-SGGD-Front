import { api } from './api';
import type { TotaisTarefas } from './resumo';
export interface RegistradorProgresso { id: number; nome: string; email: string; escopos: number; tarefas: TotaisTarefas; percentual_entregue: number }
export interface PainelConfiguradorDados {
  competencia: number|null; mes: string|null; normativa: { id:number; codigo:string; titulo:string }|null;
  contagens: { usuarios:number; unidades:number; distritos:number; avaliados:number; atribuicoes:number; registradores:number; escopos:number };
  tarefas: TotaisTarefas; registradores: RegistradorProgresso[]; observacao: string;
}
export const buscarPainelConfigurador = (competencia?: number|null) => api<PainelConfiguradorDados>(`/api/coleta/painel-configurador/${competencia ? `?competencia=${competencia}` : ''}`);
