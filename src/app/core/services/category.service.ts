import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../api.service';
import { ProductCategory } from '../models';

export interface CreateCategoryDto {
  name: string;
}

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly api = inject(ApiService);

  list(): Observable<ProductCategory[]> {
    return this.api.get<ProductCategory[]>('product-categories');
  }

  create(payload: CreateCategoryDto): Observable<ProductCategory> {
    return this.api.post<ProductCategory>('product-categories', payload);
  }

  remove(id: string): Observable<{ deleted: boolean }> {
    return this.api.delete<{ deleted: boolean }>(`product-categories/${id}`);
  }
}

