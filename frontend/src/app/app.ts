import { Component, inject } from '@angular/core';
import { TesterStore } from './core/tester.store';
import { RequestEditor } from './features/request-editor/request-editor';
import { ResponseViewer } from './features/response-viewer/response-viewer';
import { Sidebar } from './features/sidebar/sidebar';

@Component({
  selector: 'app-root',
  imports: [Sidebar, RequestEditor, ResponseViewer],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  constructor() {
    inject(TesterStore).loadLists();
  }
}
