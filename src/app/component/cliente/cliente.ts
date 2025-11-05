import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CustomerService } from '../../core/services/customer.service';
import { Customer } from '../../core/models';

@Component({
  selector: 'app-cliente',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './cliente.html',
  styleUrl: './cliente.css',
})
export class Cliente {
  private readonly customersService = inject(CustomerService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly customers = signal<Customer[]>([]);
  protected readonly loading = signal(false);
  protected readonly creating = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly showCreate = signal(false);

  protected readonly searchControl = this.fb.nonNullable.control('');

  protected readonly createForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    document: ['', [Validators.required, Validators.minLength(11)]],
    email: ['', [Validators.email]],
    phone: [''],
    address: [''],
    city: [''],
    state: ['', [Validators.minLength(2), Validators.maxLength(2)]],
    zipcode: [''],
  });

  protected readonly canCreate = computed(() => this.createForm.valid && !this.creating());
  protected readonly trackById = (_: number, item: Customer) => item.id;

  constructor() {
    this.observeSearch();
    this.loadCustomers();
  }

  protected toggleCreateForm(): void {
    this.showCreate.update((prev) => !prev);
    if (!this.showCreate()) {
      this.createForm.reset();
    }
  }

  protected loadCustomers(searchTerm?: string): void {
    this.loading.set(true);
    this.error.set(null);

    this.customersService
      .list(searchTerm)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: (data) => this.customers.set(data),
        error: (err) => {
          console.error('Failed to load customers', err);
          this.error.set('Não foi possível carregar os clientes.');
        },
      });
  }

  protected createCustomer(): void {
    if (this.createForm.invalid || this.creating()) {
      this.createForm.markAllAsTouched();
      return;
    }

    this.creating.set(true);
    const payload = this.createForm.getRawValue();

    this.customersService
      .create(payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.creating.set(false))
      )
      .subscribe({
        next: (customer) => {
          this.customers.update((prev) => [customer, ...prev]);
          this.createForm.reset();
          this.showCreate.set(false);
        },
        error: (err) => {
          console.error('Failed to create customer', err);
          this.error.set('Não foi possível criar o cliente. Verifique os dados informados.');
        },
      });
  }

  private observeSearch(): void {
    this.searchControl.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((term) => this.loadCustomers(term.trim() || undefined));
  }
}
