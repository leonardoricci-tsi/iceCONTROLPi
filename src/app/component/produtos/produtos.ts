import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ProductService } from '../../core/services/product.service';
import { CategoryService } from '../../core/services/category.service';
import { Product, ProductCategory } from '../../core/models';
import { ProductImageStore } from '../../core/services/product-image.store';

@Component({
  selector: 'app-produtos',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './produtos.html',
  styleUrl: './produtos.css',
})
export class Produtos {
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly fallbackImage = 'https://i.imgur.com/kG5wHhN.png';

  protected readonly products = signal<Product[]>([]);
  protected readonly categories = signal<ProductCategory[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly onlyActive = signal(true);
  protected readonly selectedCategoryId = signal<string | null>(null);

  protected readonly searchControl = this.fb.nonNullable.control('');

  protected readonly trackById = (_: number, item: Product) => item.id;
  protected readonly productImage = (product: Product) =>
    product.imageUrl || ProductImageStore.get(product.id) || this.fallbackImage;

  constructor() {
    this.observeSearch();
    this.loadCategories();
    this.loadProducts();
  }

  protected setOnlyActive(value: boolean): void {
    if (this.onlyActive() === value) {
      return;
    }
    this.onlyActive.set(value);
    this.loadProducts();
  }

  protected filterByCategory(categoryId: string | null): void {
    if (this.selectedCategoryId() === categoryId) {
      return;
    }
    this.selectedCategoryId.set(categoryId);
    this.loadProducts();
  }

  protected loadProducts(): void {
    this.loading.set(true);
    this.error.set(null);

    const search = this.searchControl.value.trim() || undefined;
    const onlyActive = this.onlyActive();
    const categoryId = this.selectedCategoryId() || undefined;

    this.productService
      .list({ search, onlyActive, categoryId })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: (data) => this.products.set(data),
        error: (err) => {
          console.error('Failed to load products', err);
          this.error.set('Não foi possível carregar os produtos.');
        },
      });
  }

  protected loadCategories(): void {
    this.categoryService
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => this.categories.set(data),
        error: (err) => console.error('Failed to load categories', err),
      });
  }

  private observeSearch(): void {
    this.searchControl.valueChanges
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => this.loadProducts());
  }
}
