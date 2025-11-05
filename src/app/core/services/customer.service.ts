import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../api.service';
import { Customer } from '../models';

export interface CreateCustomerDto {
  name: string;
  document: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  zipcode?: string;
}

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private readonly api = inject(ApiService);

  list(search?: string): Observable<Customer[]> {
    const params = search ? { search } : undefined;
    return this.api.get<Customer[]>('customers', { params });
  }

  create(payload: CreateCustomerDto): Observable<Customer> {
    return this.api.post<Customer>('customers', payload);
  }
}

