import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer, request as httpRequest, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.ts';
import { openDatabase } from '../src/db.ts';
import { runRequest } from '../src/services/http-runner.ts';
import { requestSchema } from '../src/validation.ts';

const urlOf = (server: Server) => `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

/** API falsa que faz o papel da API testada. */
const target = createServer((req, res) => {
  if (req.url === '/slow') return; // nunca responde
  if (req.url === '/big') return void res.end('x'.repeat(5000));

  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ method: req.method, type: req.headers['content-type'] ?? null, body }));
  });
});

let api: Server;

before(async () => {
  target.listen(0, '127.0.0.1');
  await once(target, 'listening');
  api = createApp(openDatabase(':memory:')).listen(0, '127.0.0.1');
  await once(api, 'listening');
});

after(() => {
  target.closeAllConnections();
  target.close();
  api.close();
});

const call = async (method: string, path: string, body?: unknown) => {
  const response = await fetch(urlOf(api) + path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: response.status, data: response.status === 204 ? null : ((await response.json()) as any) };
};

describe('runRequest', () => {
  const definition = (path: string) => requestSchema.parse({ method: 'GET', url: urlOf(target) + path });

  it('informa o tempo esgotado', async () => {
    const result = await runRequest(definition('/slow'), { timeoutMs: 100 });
    assert.equal(result.status, null);
    assert.match(result.error!, /Tempo esgotado/);
  });

  it('corta respostas grandes', async () => {
    const result = await runRequest(definition('/big'), { maxBytes: 100 });
    assert.equal(result.truncated, true);
    assert.equal(result.body.length, 100);
  });

  it('informa conexão recusada', async () => {
    const closed = createServer().listen(0, '127.0.0.1');
    await once(closed, 'listening');
    const url = urlOf(closed);
    closed.close();
    await once(closed, 'close');

    const result = await runRequest(requestSchema.parse({ method: 'GET', url }));
    assert.match(result.error!, /Conexão recusada/);
  });
});

describe('POST /api/execute', () => {
  it('envia o body, avalia as asserções e grava o histórico', async () => {
    const { status, data } = await call('POST', '/api/execute', {
      method: 'POST',
      url: urlOf(target),
      body: '{"a":1}',
      assertions: [
        { type: 'status', expected: '200' },
        { type: 'jsonEquals', target: 'type', expected: 'application/json' },
        { type: 'jsonEquals', target: 'method', expected: 'GET' },
      ],
    });

    assert.equal(status, 200);
    assert.deepEqual(data.assertions.map((a: any) => a.passed), [true, true, false]);

    const [entry] = (await call('GET', '/api/history')).data;
    assert.deepEqual([entry.status, entry.passed, entry.total], [200, 2, 3]);
  });

  it('recusa entrada inválida', async () => {
    const invalid = await call('POST', '/api/execute', { method: 'GET', url: 'file:///etc/passwd' });
    assert.equal(invalid.status, 400);
    assert.equal(invalid.data.field, 'url');

    assert.equal((await call('POST', '/api/execute', '{quebrado')).status, 400);
  });
});

describe('/api/requests', () => {
  const request = { name: 'Lista', method: 'GET', url: 'http://localhost/x' };

  it('cria, atualiza, lista e exclui', async () => {
    const created = await call('POST', '/api/requests', request);
    assert.equal(created.status, 201);

    const path = `/api/requests/${created.data.id}`;
    const updated = await call('PUT', path, { ...request, name: 'Outra' });
    assert.equal(updated.data.name, 'Outra');
    assert.equal((await call('GET', '/api/requests')).data.length, 1);

    assert.equal((await call('DELETE', path)).status, 204);
    assert.equal((await call('DELETE', path)).status, 404);
    assert.equal((await call('PUT', path, request)).status, 404);
  });
});

describe('/api/demo', () => {
  it('responde o que os exemplos da tela esperam', async () => {
    assert.equal((await call('GET', '/api/demo/usuarios')).data[0].nome, 'Ana Souza');
    assert.equal((await call('GET', '/api/demo/usuarios/999')).status, 404);
    assert.equal((await call('POST', '/api/demo/usuarios', { nome: 'Davi' })).status, 201);
    assert.equal((await call('POST', '/api/demo/usuarios', {})).status, 400);
    assert.equal((await call('PUT', '/api/demo/usuarios/2', { nome: 'Bia' })).data.nome, 'Bia');
    assert.equal((await call('DELETE', '/api/demo/usuarios/3')).status, 204);
    assert.equal((await call('GET', '/api/demo/privado')).status, 401);
  });
});

describe('proteção de host', () => {
  it('recusa Host que não seja local', async () => {
    const req = httpRequest(urlOf(api) + '/api/history', { headers: { host: 'exemplo.com' } });
    req.end();
    const [response] = await once(req, 'response');
    response.resume();
    assert.equal(response.statusCode, 403);
  });
});
