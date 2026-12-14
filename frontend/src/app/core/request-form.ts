/** Montagem, validação e leitura do formulário de requisição. */
import { AbstractControl, FormArray, FormControl, FormGroup, ValidationErrors } from '@angular/forms';
import { Assertion, AssertionType, Header, Method, RequestDefinition } from './models';

const text = (value = '') => new FormControl(value, { nonNullable: true });

function httpUrl(control: AbstractControl<string>): ValidationErrors | null {
  const url = URL.parse(control.value.trim());
  const isHttp = url?.protocol === 'http:' || url?.protocol === 'https:';
  return isHttp ? null : { httpUrl: true };
}

/** O body só é validado quando o método realmente o envia. */
function jsonBody(form: AbstractControl): ValidationErrors | null {
  const { method, body } = form.value;
  if (method === 'GET' || !body?.trim()) return null;

  try {
    JSON.parse(body);
    return null;
  } catch {
    return { jsonBody: true };
  }
}

function completeAssertion(group: AbstractControl): ValidationErrors | null {
  const { type, target, expected } = group.value as Assertion;

  if (type === 'status' || type === 'time') {
    return /^\d+$/.test(expected.trim()) ? null : { message: 'Informe um número inteiro.' };
  }
  if (target.trim()) return null;
  return { message: type === 'header' ? 'Informe o nome do header.' : 'Informe o campo, ex.: user.id.' };
}

export function createHeaderGroup(header: Header = { key: '', value: '' }) {
  return new FormGroup({ key: text(header.key), value: text(header.value) });
}

export function createAssertionGroup(
  assertion: Assertion = { type: 'status', target: '', expected: '200' },
) {
  return new FormGroup(
    {
      type: new FormControl<AssertionType>(assertion.type, { nonNullable: true }),
      target: text(assertion.target),
      expected: text(assertion.expected),
    },
    { validators: completeAssertion },
  );
}

export function createRequestForm() {
  return new FormGroup(
    {
      name: text(),
      method: new FormControl<Method>('GET', { nonNullable: true }),
      url: new FormControl('', { nonNullable: true, validators: httpUrl }),
      headers: new FormArray<ReturnType<typeof createHeaderGroup>>([]),
      body: text(),
      assertions: new FormArray<ReturnType<typeof createAssertionGroup>>([]),
    },
    { validators: jsonBody },
  );
}

export type RequestForm = ReturnType<typeof createRequestForm>;

export function toDefinition(form: RequestForm): RequestDefinition {
  const { method, url, headers, body, assertions } = form.getRawValue();

  return {
    method,
    url: url.trim(),
    headers: headers.filter((header) => header.key.trim()),
    body,
    assertions,
  };
}

export function fillForm(form: RequestForm, request: RequestDefinition, name = '') {
  const { headers, assertions } = form.controls;

  headers.clear();
  request.headers.forEach((header) => headers.push(createHeaderGroup(header)));
  assertions.clear();
  request.assertions.forEach((assertion) => assertions.push(createAssertionGroup(assertion)));

  form.patchValue({ name, method: request.method, url: request.url, body: request.body });
}
