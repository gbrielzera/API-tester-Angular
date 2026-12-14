import { Component, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { ASSERTION_TYPES } from '../../core/models';
import { createAssertionGroup } from '../../core/request-form';
import { TesterStore } from '../../core/tester.store';

@Component({
  selector: 'app-assertions-editor',
  imports: [ReactiveFormsModule],
  templateUrl: './assertions-editor.html',
})
export class AssertionsEditor {
  protected readonly store = inject(TesterStore);
  protected readonly types = ASSERTION_TYPES;
  protected readonly assertions = this.store.form.controls.assertions;

  protected add() {
    this.assertions.push(createAssertionGroup());
  }

  protected remove(index: number) {
    this.assertions.removeAt(index);
  }

  /** Ao trocar o tipo, o valor anterior deixa de fazer sentido. */
  protected clearValues(index: number) {
    this.assertions.at(index).patchValue({ target: '', expected: '' });
  }
}
