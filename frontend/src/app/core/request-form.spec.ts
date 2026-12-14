import { createAssertionGroup, createRequestForm, fillForm, toDefinition } from './request-form';

describe('formulário de requisição', () => {
  it('exige uma URL http ou https', () => {
    const { url } = createRequestForm().controls;

    for (const value of ['', 'exemplo.com', 'ftp://x']) {
      url.setValue(value);
      expect(url.valid).toBe(false);
    }

    url.setValue('https://exemplo.com');
    expect(url.valid).toBe(true);
  });

  it('valida o JSON do body só quando o método o envia', () => {
    const form = createRequestForm();
    form.patchValue({ url: 'http://localhost', body: '{quebrado' });
    expect(form.valid).toBe(true);

    form.controls.method.setValue('POST');
    expect(form.hasError('jsonBody')).toBe(true);
  });

  it('exige os campos de cada tipo de asserção', () => {
    expect(createAssertionGroup({ type: 'status', target: '', expected: 'ok' }).valid).toBe(false);
    expect(createAssertionGroup({ type: 'jsonExists', target: '', expected: '' }).valid).toBe(false);
    expect(createAssertionGroup({ type: 'jsonExists', target: 'id', expected: '' }).valid).toBe(true);
  });

  it('carrega uma requisição e descarta headers sem nome', () => {
    const form = createRequestForm();
    fillForm(form, {
      method: 'PUT',
      url: ' http://localhost ',
      headers: [
        { key: 'a', value: '1' },
        { key: '', value: 'x' },
      ],
      body: '',
      assertions: [{ type: 'status', target: '', expected: '204' }],
    });

    const definition = toDefinition(form);
    expect(definition.url).toBe('http://localhost');
    expect(definition.headers).toEqual([{ key: 'a', value: '1' }]);
    expect(definition.assertions.length).toBe(1);
  });
});
