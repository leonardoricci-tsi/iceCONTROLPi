import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../api.service';
import { Product } from '../models';

export interface ListProductsParams {
  search?: string;
  categoryId?: string;
  supplierId?: string;
  onlyActive?: boolean;
}

export interface CreateProductDto {
  name: string;
  sku?: string | null;
  price: number;
  cost: number;
  unit?: string | null;
  categoryId: string;
  supplierId?: string | null;
  minStock?: number;
  currentQty?: number;
  isActive?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly api = inject(ApiService);

  list(params?: ListProductsParams): Observable<Product[]> {
    const mappedParams: Record<string, string | number | boolean> = {};

    if (params?.search) {
      mappedParams['search'] = params.search;
    }
    if (params?.categoryId) {
      mappedParams['categoryId'] = params.categoryId;
    }
    if (params?.supplierId) {
      mappedParams['supplierId'] = params.supplierId;
    }
    if (typeof params?.onlyActive === 'boolean') {
      mappedParams['onlyActive'] = params.onlyActive;
    }

    const httpParams = Object.keys(mappedParams).length ? mappedParams : undefined;

    return this.api.get<Product[]>('products', { params: httpParams });
  }

  create(payload: CreateProductDto): Observable<Product> {
    return this.api.post<Product>('products', payload);
  }
}
