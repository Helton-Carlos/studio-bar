import type { AuthMode } from '@/types/api';
import { ApiError, NetworkError } from '@services/ApiService';

const STATUS_MESSAGES: Record<number, string> = {
  401: 'Email ou senha incorretos.',
  403: 'O cadastro de novas contas está desativado neste servidor.',
  404: 'Item não encontrado no servidor.',
  409: 'Conflito com dados que já existem no servidor.',
  413: 'Um áudio excede o tamanho máximo permitido.',
  415: 'O servidor não aceita o formato de áudio gravado.',
  422: 'Os dados enviados não são válidos.',
};

export function describeAuthError(error: unknown, mode: AuthMode): string {
  if (error instanceof ApiError && mode === 'register') {
    if (error.status === 409) return 'Este email já está cadastrado.';
    if (error.status === 422) {
      return 'Informe um email válido e uma senha com pelo menos 8 caracteres.';
    }
  }
  return describeApiError(error);
}

export function describeApiError(error: unknown): string {
  if (error instanceof NetworkError) {
    return 'Não foi possível conectar ao servidor. Confira sua conexão.';
  }
  if (error instanceof ApiError) {
    if (error.status >= 500) return 'O servidor está indisponível no momento.';
    return STATUS_MESSAGES[error.status] ?? `Erro ${error.status} no servidor.`;
  }
  return 'Ocorreu um erro inesperado.';
}
