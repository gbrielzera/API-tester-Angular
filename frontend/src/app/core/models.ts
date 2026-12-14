/** Formatos trocados com o backend. */

export const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export type Method = (typeof METHODS)[number];

export const ASSERTION_TYPES = [
  { value: 'status', label: 'Status é igual a' },
  { value: 'time', label: 'Tempo menor que (ms)' },
  { value: 'jsonExists', label: 'Campo JSON existe' },
  { value: 'jsonEquals', label: 'Campo JSON é igual a' },
  { value: 'header', label: 'Header contém' },
] as const;
export type AssertionType = (typeof ASSERTION_TYPES)[number]['value'];

export interface Header {
  key: string;
  value: string;
}

export interface Assertion {
  type: AssertionType;
  /** Campo JSON ou nome do header, conforme o tipo. */
  target: string;
  expected: string;
}

export interface AssertionResult extends Assertion {
  passed: boolean;
  actual: string;
}

export interface RequestDefinition {
  method: Method;
  url: string;
  headers: Header[];
  body: string;
  assertions: Assertion[];
}

export interface SavedRequest extends RequestDefinition {
  id: number;
  name: string;
}

export interface HistoryEntry {
  id: number;
  request: RequestDefinition;
  status: number | null;
  passed: number;
  total: number;
  createdAt: string;
}

export interface ExecutionResult {
  status: number | null;
  statusText: string;
  timeMs: number;
  sizeBytes: number;
  headers: Header[];
  body: string;
  truncated: boolean;
  error: string | null;
  assertions: AssertionResult[];
}
