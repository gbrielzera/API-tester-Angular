import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TesterStore } from './tester.store';

describe('TesterStore', () => {
  let store: TesterStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(TesterStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('não envia um formulário inválido', () => {
    store.send();

    http.expectNone('/api/execute');
    expect(store.submitted()).toBe(true);
  });

  it('envia, guarda o resultado e atualiza o histórico', () => {
    store.form.controls.url.setValue('http://localhost/x');
    store.send();
    expect(store.sending()).toBe(true);

    http.expectOne('/api/execute').flush({ status: 200, assertions: [] });
    http.expectOne('/api/history').flush([]);

    expect(store.sending()).toBe(false);
    expect(store.result()?.status).toBe(200);
  });

  it('cancela a resposta pendente ao abrir outra requisição', () => {
    store.form.controls.url.setValue('http://localhost/x');
    store.send();
    const pending = http.expectOne('/api/execute');

    store.startNew();

    expect(pending.cancelled).toBe(true);
    expect(store.sending()).toBe(false);
  });

  it('cria na primeira vez e depois atualiza', () => {
    store.form.patchValue({ name: 'Teste', url: 'http://localhost' });
    store.save();
    const create = http.expectOne('/api/requests');
    expect(create.request.method).toBe('POST');
    create.flush({ id: 5 });
    http.expectOne('/api/requests').flush([]);

    store.save();
    const update = http.expectOne('/api/requests/5');
    expect(update.request.method).toBe('PUT');
    update.flush({ id: 5 });
    http.expectOne('/api/requests').flush([]);
  });

  it('orienta o usuário quando o backend não responde', () => {
    store.clearHistory();
    http.expectOne('/api/history').error(new ProgressEvent('error'));

    expect(store.error()).toContain('npm run dev');
  });
});
