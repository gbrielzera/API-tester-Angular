import { Component, inject } from '@angular/core';
import { EXAMPLES } from '../../core/examples';
import { TesterStore } from '../../core/tester.store';

@Component({
  selector: 'app-examples',
  templateUrl: './examples.html',
  styleUrl: './examples.css',
})
export class Examples {
  protected readonly store = inject(TesterStore);
  protected readonly examples = EXAMPLES;
}
