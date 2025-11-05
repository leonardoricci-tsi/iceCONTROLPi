import { Component, DestroyRef, computed, inject, signal, LOCALE_ID } from '@angular/core';
import { CommonModule, DatePipe, NgClass, registerLocaleData } from '@angular/common';
import { RouterModule } from '@angular/router';
import ptBr from '@angular/common/locales/pt';
registerLocaleData(ptBr); // registra dados do locale uma única vez
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { OrderService } from '../../core/services/order.service';
import { Order, OrderStatus, PaymentMethod } from '../../core/models';

@Component({
  selector: 'app-venda',
  imports: [CommonModule, DatePipe, NgClass, RouterModule],
  templateUrl: './venda.html',
  styleUrls: ['./venda.css'],
  providers: [
    { provide: LOCALE_ID, useValue: 'pt-BR' }   // <-- força pt-BR neste componente
  ]
})
export class Venda {
// controle do menu hambúrguer (mobile)
  menuOpen = signal(false);
  private readonly orderService = inject(OrderService);
  private readonly destroyRef = inject(DestroyRef);

  // campos de filtro (busca e período)
  filtroTexto = signal('');
  filtroPeriodo = signal<'todos' | '17-27'>('todos');

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  // lista de pedidos vindos da API
  protected readonly pedidos = signal<Order[]>([]);

  // detalhes do pedido selecionado
  protected readonly selectedOrderId = signal<string | null>(null);
  protected readonly selectedOrder = signal<Order | null>(null);
  protected readonly detailLoading = signal(false);
  protected readonly detailError = signal<string | null>(null);

  constructor() {
    this.loadOrders();
  }

  // lista filtrada (busca simples)
  pedidosFiltrados = computed(() => {
    const q = this.filtroTexto().toLowerCase().trim();
    return this.pedidos().filter(p =>
      !q || p.customer?.name?.toLowerCase().includes(q) || String(p.number).includes(q)
    );
  });

 // ===== Handlers p/ evitar arrow e type assertion no template =====
  toggleMenu(): void {
    this.menuOpen.update(prev => !prev);
  }
  onSearch(ev: Event): void {
    const value = (ev.target as HTMLInputElement).value ?? '';
    this.filtroTexto.set(value);
  }
  setPeriodo(p: 'todos' | '17-27'): void {
    this.filtroPeriodo.set(p);
  }

  // classes e labels de status
  chipClass(s: OrderStatus) {
    return {
      badge: true,
      'badge-open':    s === 'OPEN',
      'badge-draft':   s === 'DRAFT',
      'badge-done':    s === 'PAID',
      'badge-cancel':  s === 'CANCELLED',
    };
  }
  statusLabel(s: OrderStatus) {
    switch (s) {
      case 'OPEN':       return 'Em aberto';
      case 'DRAFT':      return 'Rascunho';
      case 'PAID':       return 'Pago';
      case 'CANCELLED':  return 'Cancelado';
    }
  }

  paymentMethodLabel(method?: PaymentMethod | null) {
    switch (method) {
      case 'CASH': return 'Dinheiro';
      case 'CREDIT_CARD': return 'Cartão de crédito';
      case 'DEBIT_CARD': return 'Cartão de débito';
      case 'PIX': return 'PIX';
      case 'BANK_SLIP': return 'Boleto';
      default: return 'Não informado';
    }
  }

  private loadOrders(): void {
    this.loading.set(true);
    this.error.set(null);

    this.orderService
      .list()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: (orders) => {
          this.pedidos.set(orders);
          const currentId = this.selectedOrderId();
          if (currentId) {
            const match = orders.find((order) => order.id === currentId);
            if (match) {
              const existingItems = this.selectedOrder()?.items;
              this.selectedOrder.set(existingItems?.length ? { ...match, items: existingItems } : match);
            }
          }
        },
        error: (err) => {
          console.error('Failed to load orders', err);
          this.error.set('Não foi possível carregar os pedidos.');
        },
      });
  }

  protected viewDetails(order: Order): void {
    if (!order?.id) {
      return;
    }

    this.selectedOrderId.set(order.id);
    this.selectedOrder.set(order);
    this.detailError.set(null);

    const hasItems = Array.isArray(order.items) && order.items.length > 0;
    if (!hasItems) {
      this.detailLoading.set(true);
      this.orderService
        .findOne(order.id)
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => this.detailLoading.set(false))
        )
        .subscribe({
          next: (detail) => this.selectedOrder.set(detail),
          error: (err) => {
            console.error('Failed to load order detail', err);
            this.detailError.set('Não foi possível carregar os detalhes da venda.');
          },
        });
    } else {
      this.detailLoading.set(false);
    }
  }

  protected closeDetails(): void {
    this.selectedOrderId.set(null);
    this.selectedOrder.set(null);
    this.detailError.set(null);
    this.detailLoading.set(false);
  }
}
