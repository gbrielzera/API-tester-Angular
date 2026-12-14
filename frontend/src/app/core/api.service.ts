import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { ExecutionResult, HistoryEntry, RequestDefinition, SavedRequest } from './models';

/** Único lugar do frontend que conhece as rotas do backend. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  execute(request: RequestDefinition) {
    return this.http.post<ExecutionResult>('/api/execute', request);
  }

  listSaved() {
    return this.http.get<SavedRequest[]>('/api/requests');
  }

  create(request: RequestDefinition & { name: string }) {
    return this.http.post<SavedRequest>('/api/requests', request);
  }

  update(id: number, request: RequestDefinition & { name: string }) {
    return this.http.put<SavedRequest>(`/api/requests/${id}`, request);
  }

  remove(id: number) {
    return this.http.delete<void>(`/api/requests/${id}`);
  }

  listHistory() {
    return this.http.get<HistoryEntry[]>('/api/history');
  }

  clearHistory() {
    return this.http.delete<void>('/api/history');
  }
}
