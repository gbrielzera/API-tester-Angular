import type { RequestDefinition } from '../validation.ts';

export interface RunnerOptions {
  timeoutMs?: number;
  maxBytes?: number;
}

export interface RunnerResponse {
  status: number | null;
  statusText: string;
  timeMs: number;
  sizeBytes: number;
  headers: { key: string; value: string }[];
  body: string;
  truncated: boolean;
  error: string | null;
}

async function readLimited(response: Response, maxBytes: number) {
  const chunks: Uint8Array[] = [];
  let size = 0;
  let truncated = false;

  for await (const chunk of response.body ?? []) {
    const room = maxBytes - size;
    if (chunk.length > room) {
      chunks.push(chunk.subarray(0, room));
      size = maxBytes;
      truncated = true;
      break; // sair do loop cancela o restante do download
    }
    chunks.push(chunk);
    size += chunk.length;
  }

  return { body: Buffer.concat(chunks).toString('utf8'), sizeBytes: size, truncated };
}

function describeError(error: unknown, timeoutMs: number): string {
  if (!(error instanceof Error)) return 'Falha desconhecida ao chamar a API';
  if (error.name === 'TimeoutError') return `Tempo esgotado após ${timeoutMs} ms`;

  const cause = error.cause as { code?: string; message?: string } | undefined;
  if (cause?.message === 'bad port') return 'Porta bloqueada pelo Node por segurança';

  switch (cause?.code) {
    case 'ECONNREFUSED':
      return 'Conexão recusada: não há servidor escutando nesse endereço';
    case 'ENOTFOUND':
      return 'Domínio não encontrado';
    case 'ECONNRESET':
      return 'A conexão foi encerrada pelo servidor';
    default:
      return cause?.message || error.message;
  }
}

export async function runRequest(
  request: RequestDefinition,
  { timeoutMs = 15_000, maxBytes = 2 * 1024 * 1024 }: RunnerOptions = {},
): Promise<RunnerResponse> {
  const startedAt = performance.now();
  const elapsed = () => Math.round(performance.now() - startedAt);

  try {
    const headers = new Headers();
    for (const { key, value } of request.headers) headers.append(key, value);

    const body = request.method !== 'GET' && request.body ? request.body : undefined;
    if (body && !headers.has('content-type')) headers.set('content-type', 'application/json');

    const response = await fetch(request.url, {
      method: request.method,
      headers,
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
    const content = await readLimited(response, maxBytes);

    return {
      status: response.status,
      statusText: response.statusText,
      timeMs: elapsed(),
      headers: [...response.headers].map(([key, value]) => ({ key, value })),
      ...content,
      error: null,
    };
  } catch (error) {
    return {
      status: null,
      statusText: '',
      timeMs: elapsed(),
      sizeBytes: 0,
      headers: [],
      body: '',
      truncated: false,
      error: describeError(error, timeoutMs),
    };
  }
}
