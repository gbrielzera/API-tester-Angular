import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { METHODS } from '../../core/models';
import { createHeaderGroup } from '../../core/request-form';
import { TesterStore } from '../../core/tester.store';
import { AssertionsEditor } from '../assertions-editor/assertions-editor';

@Component({
  selector: 'app-request-editor',
  imports: [ReactiveFormsModule, AssertionsEditor],
  templateUrl: './request-editor.html',
  styleUrl: './request-editor.css',
})
export class RequestEditor {
  protected readonly store = inject(TesterStore);
  protected readonly form = this.store.form;
  protected readonly methods = METHODS;
  protected readonly tab = signal<'assertions' | 'headers' | 'body'>('assertions');

  protected addHeader() {
    this.form.controls.headers.push(createHeaderGroup());
  }

  protected removeHeader(index: number) {
    this.form.controls.headers.removeAt(index);
  }
}
