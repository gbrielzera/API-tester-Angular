import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Subscription, map } from 'rxjs';
import { ApiService } from './api.service';
import { ExecutionResult, HistoryEntry, RequestDefinition, SavedRequest } from './models';
import { createRequestForm, fillForm, toDefinition } from './request-form';

const EMPTY: RequestDefinition = { method: 'GET', url: '', headers: [], body: '', assertions: [] };

/** Demonstração que funciona sem internet: testa o próprio backend. */
const EXAMPLE: RequestDefinition = {
  ...EMPTY,
  url: 'http://127.0.0.1:3000/api/history',
  assertions: [
    { type: 'status', target: '', expected: '200' },
    { type: 'header', target: 'content-type', expected: 'json' },
    { type: 'time', target: '', expected: '1000' },
  ],
};

/** Estado da tela e as ações do usuário. */
@Injectable({ providedIn: 'root' })
export class TesterStore {
  private readonly api = inject(ApiService);
  private pendingSend?: Subscription;

  readonly form = createRequestForm();
  /** Os templates leem este signal para se atualizarem quando o formulário muda. */
  readonly formValue = toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())), {
    initialValue: this.form.getRawValue(),
  });

  readonly saved = signal<SavedRequest[]>([]);
  readonly history = signal<HistoryEntry[]>([]);
  readonly currentId = signal<number | null>(null);
  readonly result = signal<ExecutionResult | null>(null);
  readonly sending = signal(false);
  /** Liga as mensagens de validação depois da primeira tentativa. */
  readonly submitted = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  loadLists() {
    this.loadSaved();
    this.loadHistory();
  }

  send() {
    if (this.sending() || !this.validate()) return;

    this.sending.set(true);
    this.result.set(null);
    this.pendingSend = this.api.execute(toDefinition(this.form)).subscribe({
      next: (result) => {
        this.result.set(result);
        this.sending.set(false);
        this.loadHistory();
      },
      error: (error) => {
        this.sending.set(false);
        this.showError(error);
      },
    });
  }

  save() {
    if (!this.validate()) return;

    const name = this.form.controls.name.value.trim();
    if (!name) {
      this.error.set('Dê um nome à requisição para salvar.');
      return;
    }

    const request = { ...toDefinition(this.form), name };
    const id = this.currentId();
    const call = id === null ? this.api.create(request) : this.api.update(id, request);

    call.subscribe({
      next: (saved) => {
        this.currentId.set(saved.id);
        this.notice.set('Requisição salva');
        this.loadSaved();
      },
      error: (error) => this.showError(error),
    });
  }

  open(saved: SavedRequest) {
    this.show(saved, saved.name, saved.id);
  }

  openFromHistory(entry: HistoryEntry) {
    this.show(entry.request);
  }

  startNew() {
    this.show(EMPTY);
  }

  openExample() {
    this.show(EXAMPLE, 'Exemplo');
  }

  remove(id: number) {
    this.api.remove(id).subscribe({
      next: () => {
        if (this.currentId() === id) this.currentId.set(null);
        this.loadSaved();
      },
      error: (error) => this.showError(error),
    });
  }

  clearHistory() {
    this.api.clearHistory().subscribe({
      next: () => this.history.set([]),
      error: (error) => this.showError(error),
    });
  }

  private show(request: RequestDefinition, name = '', id: number | null = null) {
    // Uma resposta atrasada não pode aparecer sob outra requisição.
    this.pendingSend?.unsubscribe();
    this.sending.set(false);
    this.submitted.set(false);
    this.result.set(null);
    this.error.set(null);
    this.notice.set(null);
    this.currentId.set(id);
    fillForm(this.form, request, name);
  }

  private validate(): boolean {
    this.submitted.set(true);
    this.error.set(null);
    this.notice.set(null);
    return this.form.valid;
  }

  private loadSaved() {
    this.api.listSaved().subscribe({
      next: (saved) => this.saved.set(saved),
      error: (error) => this.showError(error),
    });
  }

  private loadHistory() {
    this.api.listHistory().subscribe({
      next: (history) => this.history.set(history),
      error: (error) => this.showError(error),
    });
  }

  private showError(error: HttpErrorResponse) {
    this.error.set(
      error.error?.error ?? 'Sem resposta do backend. Confira se o "npm run dev" está rodando.',
    );
  }
}
