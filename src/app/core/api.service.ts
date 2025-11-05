import { HttpClient, HttpContext, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

interface RequestOptions {
  headers?: HttpHeaders | Record<string, string | string[]>;
  params?:
    | HttpParams
    | Record<string, string | number | boolean | readonly (string | number | boolean)[]>;
  observe?: 'body';
  reportProgress?: boolean;
  withCredentials?: boolean;
  responseType?: 'json';
  context?: HttpContext;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/$/, '');

  get<T>(path: string, options?: RequestOptions) {
    return this.http.get<T>(this.buildUrl(path), options ?? {});
  }

  post<T>(path: string, body: unknown, options?: RequestOptions) {
    return this.http.post<T>(this.buildUrl(path), body, options ?? {});
  }

  patch<T>(path: string, body: unknown, options?: RequestOptions) {
    return this.http.patch<T>(this.buildUrl(path), body, options ?? {});
  }

  delete<T>(path: string, options?: RequestOptions) {
    return this.http.delete<T>(this.buildUrl(path), options ?? {});
  }

  private buildUrl(path: string) {
    const normalizedPath = path.replace(/^\//, '');
    return `${this.baseUrl}/${normalizedPath}`;
  }
}
