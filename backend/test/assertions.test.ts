import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runAssertions, type ResponseSnapshot } from '../src/services/assertions.ts';
import type { Assertion } from '../src/validation.ts';

const response: ResponseSnapshot = {
  status: 200,
  timeMs: 120,
  headers: [{ key: 'content-type', value: 'application/json; charset=utf-8' }],
  body: JSON.stringify({ user: { name: 'Ana', active: true }, items: [{ id: 7 }] }),
};

const check = (type: Assertion['type'], target = '', expected = '', snapshot = response) =>
  runAssertions([{ type, target, expected }], snapshot)[0]!;

describe('runAssertions', () => {
  it('compara status e tempo', () => {
    assert.equal(check('status', '', '200').passed, true);
    assert.equal(check('status', '', '201').passed, false);
    assert.equal(check('time', '', '500').passed, true);
    assert.equal(check('time', '', '100').passed, false);
  });

  it('lê campos aninhados e posições de array', () => {
    assert.equal(check('jsonEquals', 'user.name', 'Ana').passed, true);
    assert.equal(check('jsonEquals', 'user.active', 'true').passed, true);
    assert.equal(check('jsonEquals', 'items.0.id', '7').passed, true);
    assert.equal(check('jsonEquals', 'items[0].id', '7').passed, true);
    assert.equal(check('jsonExists', 'user.email').actual, 'campo ausente');
  });

  it('não enxerga propriedades do protótipo', () => {
    assert.equal(check('jsonExists', 'user.constructor').passed, false);
  });

  it('falha com clareza quando a resposta não é JSON', () => {
    const result = check('jsonExists', 'a', '', { ...response, body: '<html>' });
    assert.equal(result.passed, false);
    assert.equal(result.actual, 'resposta não é JSON');
  });

  it('busca header sem diferenciar maiúsculas', () => {
    assert.equal(check('header', 'Content-Type', 'JSON').passed, true);
    assert.equal(check('header', 'x-nada').actual, 'header ausente');
  });

  it('reprova tudo quando não houve resposta', () => {
    const [result] = runAssertions([{ type: 'status', target: '', expected: '200' }], null);
    assert.deepEqual([result!.passed, result!.actual], [false, 'sem resposta']);
  });
});
