import type { UsuarioAutenticado } from '../services/auth';
export interface ItemNavegacao { to: string; label: string; permissao?: string; grupo?: string }
export const ITENS_NAVEGACAO: ItemNavegacao[] = [
  { to: '/dashboard', label: 'Visão geral', grupo: 'Principal' },
  { to: '/configuracao/periodos', label: 'Períodos', permissao: 'acesso.gerenciar_competencia', grupo: 'Configuração' },
  { to: '/configuracao/atribuicoes', label: 'Atribuições', permissao: 'acesso.gerenciar_competencia', grupo: 'Configuração' },
  { to: '/configuracao/usuarios', label: 'Usuários', permissao: 'acesso.gerenciar_competencia', grupo: 'Configuração' },
  { to: '/configuracao/unidades', label: 'Unidades', permissao: 'acesso.gerenciar_competencia', grupo: 'Cadastros' },
  { to: '/configuracao/distritos', label: 'Distritos', permissao: 'acesso.gerenciar_competencia', grupo: 'Cadastros' },
  { to: '/configuracao/avaliados', label: 'Pessoas avaliadas', permissao: 'acesso.gerenciar_competencia', grupo: 'Cadastros' },
  { to: '/configuracao/responsabilidades', label: 'Responsabilidades', permissao: 'acesso.gerenciar_competencia', grupo: 'Cadastros' },
  { to: '/configuracao/normativa', label: 'Normativa', permissao: 'acesso.gerenciar_competencia', grupo: 'Cadastros' },
  { to: '/preenchimento', label: 'Coleta', permissao: 'acesso.registrar_resultado', grupo: 'Operação' },
  { to: '/validacao', label: 'Homologação', permissao: 'acesso.homologar_resultado', grupo: 'Operação' },
];
export function temPermissao(usuario: UsuarioAutenticado | null, permissao?: string) {
  return !!usuario && (!permissao || usuario.permissoes.includes(permissao));
}
