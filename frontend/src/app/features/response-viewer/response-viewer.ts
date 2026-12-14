import { Component, computed, inject, signal } from '@angular/core';
import { AssertionResult } from '../../core/models';
import { TesterStore } from '../../core/tester.store';

@Component({
  selector: 'app-response-viewer',
  templateUrl: './response-viewer.html',
  styleUrl: './response-viewer.css',
})
export class ResponseViewer {
  protected readonly store = inject(TesterStore);
  protected readonly tab = signal<'body' | 'headers'>('body');

  protected readonly passed = computed(
    () => this.store.result()?.assertions.filter((assertion) => assertion.passed).length ?? 0,
  );

  /** Body indentado quando for JSON; como veio, caso contrário. */
  protected readonly body = computed(() => {
    const raw = this.store.result()?.body ?? '';
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return raw;
    }
  });

  protected readonly size = computed(() => {
    const bytes = this.store.result()?.sizeBytes ?? 0;
    return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
  });

  /** Frase que explica o que a asserção verificou. */
  protected describe({ type, target, expected }: AssertionResult): string {
    switch (type) {
      case 'status':
        return `Status é igual a ${expected}`;
      case 'time':
        return `Tempo menor que ${expected} ms`;
      case 'jsonExists':
        return `Campo ${target} existe`;
      case 'jsonEquals':
        return `Campo ${target} é igual a ${expected}`;
      case 'header':
        return `Header ${target} contém ${expected}`;
    }
  }
}
