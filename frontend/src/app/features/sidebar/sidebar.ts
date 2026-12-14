import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { TesterStore } from '../../core/tester.store';

@Component({
  selector: 'app-sidebar',
  imports: [DatePipe],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  protected readonly store = inject(TesterStore);
  protected readonly tab = signal<'saved' | 'history'>('saved');
  /** Excluir pede um segundo clique: guarda o que aguarda confirmação. */
  protected readonly confirming = signal<number | 'history' | null>(null);

  protected remove(id: number) {
    if (this.confirming() !== id) {
      this.confirming.set(id);
      return;
    }
    this.confirming.set(null);
    this.store.remove(id);
  }

  protected clearHistory() {
    if (this.confirming() !== 'history') {
      this.confirming.set('history');
      return;
    }
    this.confirming.set(null);
    this.store.clearHistory();
  }
}
