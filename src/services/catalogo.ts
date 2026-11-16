import { api } from './api';

export interface Responsavel { id: number; pessoa_id: number; pessoa: string; categoria: string; categoria_nome?: string; inicio: string; fim: string | null }
export interface UnidadePainel { id: number; codigo: string; nome: string; ativa: boolean; tipo: string; tipo_id: number; categoria: string; distrito_id: number; distrito: string; responsaveis: Responsavel[] }
export interface DistritoPainel { id: number; codigo: string; nome: string; ativo: boolean; total_unidades: number; responsaveis: Responsavel[] }
export interface Avaliado { id: number; codigo: string; nome: string; ativa: boolean; usuario?: number | null }
export interface CategoriaPainel { id: number; codigo: string; nome: string; escopo: 'UNIDADE'|'DISTRITO' }
export interface TipoUnidadePainel { id: number; codigo: string; nome: string; categoria_id: number }
export interface PainelCadastro { mes: string; distritos: DistritoPainel[]; unidades: UnidadePainel[]; avaliados: Avaliado[]; categorias: CategoriaPainel[]; tipos_unidade: TipoUnidadePainel[] }
export interface ResponsabilidadeCadastro { id: number; pessoa: number; categoria: number; unidade: number | null; distrito: number | null; data_inicio: string; data_fim: string | null; referencia_designacao: string }
export interface UsuarioConsulta { id: number; nome: string; nome_proprio: string; sobrenome: string; cargo: string; email: string; ativo: boolean; papeis: string[]; administravel: boolean; tipo_conta: string }
export interface VersaoConsulta { id: number; codigo: string; titulo: string; referencia_documental: string; vigencia_inicio: string|null; vigencia_fim: string|null }
export interface IndicadorConsulta { id: number; codigo: string; nome: string; descricao: string; pai_id: number|null; ordem: number }
export interface RegraConsulta { id: number; indicador_id: number; categoria: string; categoria_id: number; metodo: string; meta: string|null; unidade: string; formula: string; fonte: string; observacoes: string; status: string }
export interface PesoConsulta { indicador_id: number; categoria: string; peso: string }
export interface NormativaDetalhe { id: number; codigo: string; titulo: string; referencia_documental: string; observacoes: string; indicadores: IndicadorConsulta[]; regras: RegraConsulta[]; pesos: PesoConsulta[] }

export const buscarPainelCadastro = (mes?: string) => api<PainelCadastro>(`/api/cadastro/painel/${mes ? `?mes=${encodeURIComponent(mes)}` : ''}`);
export const buscarUsuarios = () => api<UsuarioConsulta[]>('/api/auth/usuarios/');
export const buscarVersoesNormativas = () => api<VersaoConsulta[]>('/api/normativa/versoes/');
export const buscarNormativa = (id: number) => api<NormativaDetalhe>(`/api/normativa/versoes/${id}/`);
export const buscarResponsabilidades = () => api<ResponsabilidadeCadastro[]>('/api/cadastro/responsabilidades/');
export const criarAvaliado = (dados: { codigo: string; nome: string }) => api<Avaliado>('/api/cadastro/avaliados/', {method:'POST', body:JSON.stringify(dados)});
export const criarResponsabilidade = (dados: { pessoa: number; categoria: number; unidade?: number; distrito?: number; data_inicio: string; data_fim?: string|null; referencia_designacao?: string }) =>
  api<ResponsabilidadeCadastro>('/api/cadastro/responsabilidades/', {method:'POST', body:JSON.stringify(dados)});
