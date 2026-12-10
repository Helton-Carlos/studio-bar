import {
  API_BASE_URL,
  REQUEST_TIMEOUT_MS,
} from '@/constants/api';
import type {
  ApiClientConfig,
  ApiRequestOptions,
  HttpMethod,
} from '@/types/api';

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

export class NetworkError extends Error {
  constructor() {
    super('Network request failed');
    this.name = 'NetworkError';
  }
}

async function readDetail(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    return typeof body.detail === 'string' ? body.detail : 'Invalid request';
  } catch {
    return response.statusText || 'Request failed';
  }
}

class ApiService {
  private config: ApiClientConfig = {
    getToken: () => null,
    onUnauthorized: () => undefined,
  };

  configure(config: ApiClientConfig) {
    this.config = config;
  }

  get<T>(path: string, options: ApiRequestOptions = {}) {
    return this.request<T>('GET', path, options);
  }

  post<T>(path: string, options: ApiRequestOptions = {}) {
    return this.request<T>('POST', path, options);
  }

  put<T>(path: string, options: ApiRequestOptions = {}) {
    return this.request<T>('PUT', path, options);
  }

  delete(path: string, options: ApiRequestOptions = {}) {
    return this.request<void>('DELETE', path, options);
  }

  private buildBody(
    options: ApiRequestOptions,
    headers: Headers,
  ): BodyInit | undefined {
    if (options.json !== undefined) {
      headers.set('Content-Type', 'application/json');
      return JSON.stringify(options.json);
    }
    if (options.form) {
      return new URLSearchParams(options.form);
    }
    if (options.blob) {
      headers.set('Content-Type', options.contentType ?? options.blob.type);
      return options.blob;
    }
    return undefined;
  }

  private async request<T>(
    method: HttpMethod,
    path: string,
    options: ApiRequestOptions,
  ): Promise<T> {
    const headers = new Headers();
    const token = options.auth === false ? null : this.config.getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const body = this.buildBody(options, headers);

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers,
        body,
        signal: AbortSignal.timeout(options.timeoutMs ?? REQUEST_TIMEOUT_MS),
      });
    } catch {
      throw new NetworkError();
    }

    if (!response.ok) {
      if (response.status === 401 && token) this.config.onUnauthorized();
      throw new ApiError(response.status, await readDetail(response));
    }

    if (response.status === 204) return undefined as T;
    if (options.responseType === 'blob') return (await response.blob()) as T;
    return (await response.json()) as T;
  }
}

export const apiService = new ApiService();
