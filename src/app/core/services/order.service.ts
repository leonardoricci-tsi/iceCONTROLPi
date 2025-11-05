import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../api.service';
import { Order, OrderStatus, PaymentMethod } from '../models';

export interface ListOrdersParams {
  status?: OrderStatus;
  customerId?: string;
  from?: string;
  to?: string;
}

export interface OrderItemPayload {
  productId: string;
  qty: number;
  price?: number;
}

export interface CreateOrderDto {
  customerId: string;
  items: OrderItemPayload[];
  paymentMethod: PaymentMethod;
  number?: number;
  status?: OrderStatus;
  dueDate?: string;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly api = inject(ApiService);

  list(params?: ListOrdersParams): Observable<Order[]> {
    const mappedParams: Record<string, string> = {};

    if (params?.status) {
      mappedParams['status'] = params.status;
    }
    if (params?.customerId) {
      mappedParams['customerId'] = params.customerId;
    }
    if (params?.from) {
      mappedParams['from'] = params.from;
    }
    if (params?.to) {
      mappedParams['to'] = params.to;
    }

    const httpParams = Object.keys(mappedParams).length ? mappedParams : undefined;

    return this.api.get<Order[]>('orders', { params: httpParams });
  }

  create(payload: CreateOrderDto): Observable<Order> {
    return this.api.post<Order>('orders', payload);
  }

  findOne(id: string): Observable<Order> {
    return this.api.get<Order>(`orders/${id}`);
  }
}
