import { CommonModule } from '@angular/common';
import { Component, DestroyRef, Input, inject, signal } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterModule } from '@angular/router';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CustomerService } from '../../core/services/customer.service';
import { ProductService } from '../../core/services/product.service';
import { OrderService } from '../../core/services/order.service';
import { Customer, PaymentMethod, Product } from '../../core/models';

type OrderItemGroup = FormGroup<{
  productId: FormControl<string>;
  qty: FormControl<number>;
  price: FormControl<number>;
  discount: FormControl<number>;
}>;

type InstallmentGroup = FormGroup<{
  days: FormControl<number>;
  date: FormControl<string>;
  amount: FormControl<number>;
  method: FormControl<PaymentMethod>;
  note: FormControl<string>;
}>;

@Component({
  selector: 'app-novo-pedido',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './novo-pedido.html',
  styleUrl: './novo-pedido.css',
})
export class NovoPedido {
  @Input() onOpenMenu?: () => void;

  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly customerService = inject(CustomerService);
  private readonly productService = inject(ProductService);
  private readonly orderService = inject(OrderService);

  protected readonly customers = signal<Customer[]>([]);
  protected readonly products = signal<Product[]>([]);
  protected readonly selectedCustomer = signal<Customer | null>(null);
  protected readonly loading = signal(false);
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);
  protected readonly orderTotal = signal(0);

  private activeLoads = 0;

  protected readonly paymentMethods: PaymentMethod[] = [
    'PIX',
    'CASH',
    'CREDIT_CARD',
    'DEBIT_CARD',
    'BANK_SLIP',
  ];

  protected readonly paymentLabels: Record<PaymentMethod, string> = {
    PIX: 'PIX',
    CASH: 'Dinheiro',
    CREDIT_CARD: 'Cartão de crédito',
    DEBIT_CARD: 'Cartão de débito',
    BANK_SLIP: 'Boleto',
  };

  protected readonly orderForm = this.fb.nonNullable.group({
    customerId: ['', Validators.required],
    dueDate: [''],
    paymentMethod: ['PIX' as PaymentMethod, Validators.required],
    paymentCondition: [''],
    items: this.fb.array<OrderItemGroup>([this.createItemForm()], {
      validators: Validators.required,
    }),
    installments: this.fb.array<InstallmentGroup>([]),
  });

  constructor() {
    this.observeCustomer();
    this.observeItems();
    this.loadCustomers();
    this.loadProducts();
  }

  protected get itemsArray(): FormArray<OrderItemGroup> {
    return this.orderForm.controls.items;
  }

  protected get itemsControls(): OrderItemGroup[] {
    return this.itemsArray.controls;
  }

  protected get installmentsArray(): FormArray<InstallmentGroup> {
    return this.orderForm.controls.installments;
  }

  protected get installmentsControls(): InstallmentGroup[] {
    return this.installmentsArray.controls;
  }

  protected addItem(product?: Product): void {
    this.itemsArray.push(this.createItemForm(product));
    this.updateTotals();
  }

  protected removeItem(index: number): void {
    if (this.itemsArray.length <= 1) {
      return;
    }
    this.itemsArray.removeAt(index);
    this.updateTotals();
  }

  protected incrementQty(index: number): void {
    const control = this.itemsArray.at(index).controls.qty;
    control.setValue(control.value + 1);
    this.updateTotals();
  }

  protected decrementQty(index: number): void {
    const control = this.itemsArray.at(index).controls.qty;
    control.setValue(Math.max(1, control.value - 1));
    this.updateTotals();
  }

  protected onProductChange(index: number): void {
    const control = this.itemsArray.at(index);
    const product = this.products().find((p) => p.id === control.controls.productId.value);
    if (product) {
      control.controls.price.setValue(product.price);
      control.controls.discount.setValue(0);
    }
    this.updateTotals();
  }

  protected onDiscountChange(index: number): void {
    const control = this.itemsArray.at(index);
    const product = this.products().find((p) => p.id === control.controls.productId.value);
    if (!product) {
      return;
    }
    const discountValue = Math.max(0, Math.min(100, control.controls.discount.value ?? 0));
    control.controls.discount.setValue(discountValue, { emitEvent: false });
    const discounted =
      product.price * (1 - (control.controls.discount.value ?? 0) / 100);
    control.controls.price.setValue(Number(discounted.toFixed(2)));
    this.updateTotals();
  }

  protected lineTotal(item: OrderItemGroup): number {
    return (item.controls.qty.value ?? 0) * (item.controls.price.value ?? 0);
  }

  protected generateInstallments(): void {
    const condition = this.orderForm.controls.paymentCondition.value.trim();
    const match = /(\d+)/.exec(condition);
    const portions = Math.max(1, match ? Number(match[1]) : 1);

    const total = this.orderTotal();
    const baseAmount = portions > 0 ? total / portions : total;

    const installments = Array.from({ length: portions }, (_, idx) =>
      this.createInstallmentForm({
        days: 15 * (idx + 1),
        date: this.addDaysISO(new Date(), 15 * (idx + 1)),
        amount: Number((baseAmount).toFixed(2)),
      }),
    );

    while (this.installmentsArray.length > 0) {
      this.installmentsArray.removeAt(0);
    }
    installments.forEach((form) => this.installmentsArray.push(form));
  }

  protected addInstallment(): void {
    this.installmentsArray.push(
      this.createInstallmentForm({
        days: 30,
        date: this.addDaysISO(new Date(), 30),
        amount: 0,
      }),
    );
  }

  protected removeInstallment(index: number): void {
    this.installmentsArray.removeAt(index);
  }

  protected productFor(item: OrderItemGroup): Product | undefined {
    const productId = item.controls.productId.value;
    if (!productId) {
      return undefined;
    }
    return this.products().find((p) => p.id === productId);
  }

  protected submitOrder(): void {
    if (this.orderForm.invalid || this.submitting()) {
      this.orderForm.markAllAsTouched();
      return;
    }

    const { customerId, dueDate, paymentMethod } = this.orderForm.getRawValue();
    const itemsPayload = this.itemsControls
      .map((group) => ({
        productId: group.controls.productId.value,
        qty: group.controls.qty.value,
        price: group.controls.price.value,
      }))
      .filter((item) => !!item.productId && item.qty > 0);

    if (itemsPayload.length === 0) {
      this.error.set('Inclua pelo menos um item válido.');
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    this.success.set(null);

    this.orderService
      .create({
        customerId,
        paymentMethod,
        dueDate: dueDate || undefined,
        items: itemsPayload,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false))
      )
      .subscribe({
        next: (order) => {
          this.success.set(`Pedido ${order.number} criado com sucesso!`);
          this.resetForm();
        },
        error: (err) => {
          console.error('Failed to create order', err);
          const message = err?.error?.message ?? 'Não foi possível criar o pedido.';
          this.error.set(Array.isArray(message) ? message.join(' ') : message);
        },
      });
  }

  private createItemForm(product?: Product): OrderItemGroup {
    return this.fb.nonNullable.group({
      productId: [product?.id ?? '', Validators.required],
      qty: [1, [Validators.required, Validators.min(1)]],
      price: [product?.price ?? 0, [Validators.required, Validators.min(0)]],
      discount: [0, [Validators.min(0), Validators.max(100)]],
    });
  }

  private createInstallmentForm(
    partial?: Partial<{ days: number; date: string; amount: number; method: PaymentMethod; note: string }>,
  ): InstallmentGroup {
        return this.fb.nonNullable.group({
      days: [partial?.days ?? 30, [Validators.required, Validators.min(0)]],
      date: [partial?.date ?? this.addDaysISO(new Date(), 30), Validators.required],
      amount: [partial?.amount ?? 0, [Validators.required, Validators.min(0)]],
      method: [partial?.method ?? 'PIX', Validators.required],
      note: [partial?.note ?? ''],
    });
  }

  private observeCustomer(): void {
    this.orderForm.controls.customerId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((customerId) => {
        const customer = this.customers().find((c) => c.id === customerId) ?? null;
        this.selectedCustomer.set(customer);
      });
  }

  private observeItems(): void {
    this.itemsArray.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.updateTotals());
  }

  private updateTotals(): void {
    const total = this.itemsControls.reduce((acc, group) => {
      const qty = group.controls.qty.value;
      const price = group.controls.price.value;
      return acc + qty * price;
    }, 0);

    this.orderTotal.set(total);
  }

  private addDaysISO(date: Date, days: number): string {
    const newDate = new Date(date);
    newDate.setDate(newDate.getDate() + days);
    return newDate.toISOString().slice(0, 10);
  }

  private resetForm(): void {
    this.orderForm.reset({
      customerId: '',
      dueDate: '',
      paymentMethod: 'PIX',
    });

    while (this.itemsArray.length > 0) {
      this.itemsArray.removeAt(0);
    }
    this.itemsArray.push(this.createItemForm());
    this.selectedCustomer.set(null);
    this.updateTotals();
  }

  private loadCustomers(): void {
    this.beginLoad();
    this.customerService
      .list()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.endLoad())
      )
      .subscribe({
        next: (data) => this.customers.set(data),
        error: (err) => {
          console.error('Failed to load customers', err);
          this.error.set('Não foi possível carregar os clientes.');
        },
      });
  }

  private loadProducts(): void {
    this.beginLoad();
    this.productService
      .list({ onlyActive: true })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.endLoad())
      )
      .subscribe({
        next: (data) => {
          this.products.set(data);
          const first = data[0];
          if (first) {
            const firstItem = this.itemsArray.at(0);
            if (firstItem.controls.productId.value === '') {
              firstItem.controls.productId.setValue(first.id);
              firstItem.controls.price.setValue(first.price);
              firstItem.controls.discount.setValue(0);
              this.updateTotals();
            }
          }
        },
        error: (err) => {
          console.error('Failed to load products', err);
          this.error.set('Não foi possível carregar os produtos.');
        },
      });
  }

  private beginLoad(): void {
    this.activeLoads += 1;
    this.loading.set(true);
  }

  private endLoad(): void {
    this.activeLoads = Math.max(0, this.activeLoads - 1);
    if (this.activeLoads === 0) {
      this.loading.set(false);
    }
  }
}
