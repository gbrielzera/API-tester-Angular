/** Requisições prontas que usam a API de demonstração do backend. */
import { Assertion, RequestDefinition } from './models';

export interface Example {
  title: string;
  description: string;
  request: RequestDefinition;
}

const BASE = 'http://127.0.0.1:3000/api/demo';

const status = (code: number): Assertion => ({ type: 'status', target: '', expected: String(code) });
const equals = (target: string, expected: string): Assertion => ({ type: 'jsonEquals', target, expected });

const request = (
  path: string,
  assertions: Assertion[],
  extra: Partial<RequestDefinition> = {},
): RequestDefinition => ({
  method: 'GET',
  url: BASE + path,
  headers: [],
  body: '',
  assertions,
  ...extra,
});

export const EXAMPLES: Example[] = [
  {
    title: 'Listar usuários',
    description: 'Confere status, header e um campo da lista.',
    request: request('/usuarios', [
      status(200),
      { type: 'header', target: 'content-type', expected: 'json' },
      equals('0.nome', 'Ana Souza'),
    ]),
  },
  {
    title: 'Buscar um usuário',
    description: 'Lê um campo dentro de outro.',
    request: request('/usuarios/2', [status(200), equals('endereco.cidade', 'Curitiba')]),
  },
  {
    title: 'Criar usuário',
    description: 'Envia um body JSON.',
    request: request('/usuarios', [status(201), equals('nome', 'Davi Rocha')], {
      method: 'POST',
      body: '{\n  "nome": "Davi Rocha",\n  "email": "davi@exemplo.com"\n}',
    }),
  },
  {
    title: 'Atualizar usuário',
    description: 'Altera um dado com PUT.',
    request: request('/usuarios/1', [status(200), equals('nome', 'Ana Maria')], {
      method: 'PUT',
      body: '{\n  "nome": "Ana Maria"\n}',
    }),
  },
  {
    title: 'Excluir usuário',
    description: 'Espera uma resposta sem conteúdo.',
    request: request('/usuarios/3', [status(204)], { method: 'DELETE' }),
  },
  {
    title: 'Rota com token',
    description: 'Usa o header Authorization.',
    request: request('/privado', [status(200)], {
      headers: [{ key: 'Authorization', value: 'Bearer token-de-exemplo' }],
    }),
  },
  {
    title: 'Usuário que não existe',
    description: 'O erro 404 é o esperado.',
    request: request('/usuarios/999', [status(404)]),
  },
  {
    title: 'Resposta lenta',
    description: 'Falha de propósito no limite de tempo.',
    request: request('/lento', [status(200), { type: 'time', target: '', expected: '1000' }]),
  },
];
