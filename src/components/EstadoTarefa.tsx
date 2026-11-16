const nomes: Record<string, string> = {
  NAO_INICIADA: 'Não iniciada', EM_ANDAMENTO: 'Em andamento', ENVIADA: 'Enviada',
  HOMOLOGADA: 'Homologada', DEVOLVIDA: 'Devolvida', INDISPONIVEL: 'Indisponível',
  PENDENTE: 'Pendente', RASCUNHO: 'Rascunho', ENVIADO: 'Enviado',
  HOMOLOGADO: 'Homologado', DEVOLVIDO: 'Devolvido', ATRIBUIDO_A_OUTRO: 'Outro responsável',
  ABERTA: 'Aberto', FECHADA: 'Encerrado',
};
export function textoSituacao(estado: string) {
  return nomes[estado] ?? estado.replaceAll('_', ' ').toLowerCase();
}
export function corSituacao(estado: string) {
  if (estado === 'HOMOLOGADA' || estado === 'HOMOLOGADO') return 'completed';
  if (estado === 'ENVIADA' || estado === 'ENVIADO') return 'submitted';
  if (estado === 'EM_ANDAMENTO' || estado === 'RASCUNHO') return 'progress';
  if (estado === 'DEVOLVIDA' || estado === 'DEVOLVIDO') return 'returned';
  if (estado === 'INDISPONIVEL' || estado === 'ATRIBUIDO_A_OUTRO' || estado === 'FECHADA') return 'unavailable';
  if (estado === 'ABERTA') return 'completed';
  return 'pending';
}
export function EstadoTarefa({ estado }: { estado: string }) {
  return <span className={`status-pill status-${corSituacao(estado)}`}>
    <span className="status-dot" aria-hidden="true"/>{textoSituacao(estado)}
  </span>;
}
