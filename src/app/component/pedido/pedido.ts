import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ProductService } from '../../core/services/product.service';
import { Product } from '../../core/models';

@Component({
  selector: 'app-pedido',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './pedido.html',
  styleUrls: ['./pedido.css']
})
export class Pedido {
  // controla abrir/fechar a sidebar
  public sidebarOpen = false;

  private readonly productService = inject(ProductService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly products = signal<Product[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly cartCount = signal(0);
  protected readonly quantities = signal<Record<string, number>>({});
  protected readonly searchControl = this.fb.nonNullable.control('');
  protected readonly trackById = (_: number, product: Product) => product.id;

  constructor(private router: Router) {
    this.observeSearch();
    this.loadProducts();
  }

  public toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  public closeSidebar(): void {
    this.sidebarOpen = false;
  }

  goTo(path: string) {
    this.router.navigateByUrl(path).then(() => {
      this.sidebarOpen = false;
    });
  }

  isActive(path: string): boolean {
    try {
      return this.router.url === path || this.router.url.startsWith(path + '/');
    } catch {
      return false;
    }
  }

  protected quantityFor(productId: string): number {
    return this.quantities()[productId] ?? 1;
  }

  protected increment(productId: string): void {
    const current = this.quantityFor(productId);
    this.quantities.update((prev) => ({ ...prev, [productId]: current + 1 }));
  }

  protected decrement(productId: string): void {
    const current = this.quantityFor(productId);
    const next = Math.max(1, current - 1);
    this.quantities.update((prev) => ({ ...prev, [productId]: next }));
  }

  protected addToCart(productId: string): void {
    const qty = this.quantityFor(productId);
    this.cartCount.update((prev) => prev + qty);
  }

  private loadProducts(searchTerm?: string): void {
    this.loading.set(true);
    this.error.set(null);

    this.productService
      .list({ search: searchTerm, onlyActive: true })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: (data) => {
          this.products.set(data);
          const currentQuantities = this.quantities();
          const updatedQuantities: Record<string, number> = {};
          for (const product of data) {
            updatedQuantities[product.id] = currentQuantities[product.id] ?? 1;
          }
          this.quantities.set(updatedQuantities);
        },
        error: (err) => {
          console.error('Failed to load products', err);
          this.error.set('Não foi possível carregar os produtos.');
        },
      });
  }

  private observeSearch(): void {
    this.searchControl.valueChanges
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((term) => this.loadProducts(term.trim() || undefined));
  }
}
