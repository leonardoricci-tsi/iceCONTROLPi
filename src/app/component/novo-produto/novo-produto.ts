import { CommonModule } from '@angular/common';
import { Component, DestroyRef, ElementRef, ViewChild, inject, signal, computed } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CategoryService } from '../../core/services/category.service';
import { ProductService } from '../../core/services/product.service';
import { ProductImageStore } from '../../core/services/product-image.store';
import { ProductCategory } from '../../core/models';

@Component({
  selector: 'app-novo-produto',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './novo-produto.html',
  styleUrls: ['./novo-produto.css'],
})
export class NovoProduto {
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly categoryService = inject(CategoryService);
  private readonly productService = inject(ProductService);
  private readonly router = inject(Router);
  @ViewChild('imageInput') private imageInput?: ElementRef<HTMLInputElement>;

  protected readonly categories = signal<ProductCategory[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);
  protected readonly imageFile = signal<File | null>(null);
  protected readonly imagePreview = signal<string | null>(null);
  protected readonly hasImage = computed(() => !!this.imageFile());

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    sku: [''],
    price: [0, [Validators.required, Validators.min(0)]],
    cost: [0, [Validators.required, Validators.min(0)]],
    unit: [''],
    categoryId: ['', Validators.required],
    minStock: [0, [Validators.min(0)]],
    currentQty: [0, [Validators.min(0)]],
    isActive: [true],
  });

  constructor() {
    this.loadCategories();
  }

  protected submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = this.form.getRawValue();
    const imageDataUrl = this.imagePreview();
    this.saving.set(true);
    this.error.set(null);
    this.success.set(null);

    this.productService
      .create({
        name: payload.name.trim(),
        sku: payload.sku?.trim() || undefined,
        price: Number(payload.price),
        cost: Number(payload.cost),
        unit: payload.unit?.trim() || undefined,
        categoryId: payload.categoryId,
        minStock: Number(payload.minStock ?? 0),
        currentQty: Number(payload.currentQty ?? 0),
        isActive: payload.isActive,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false))
      )
      .subscribe({
        next: (created) => {
          this.success.set('Produto cadastrado com sucesso!');
          if (created?.id && imageDataUrl) {
            ProductImageStore.set(created.id, imageDataUrl);
          }
          this.form.reset({
            name: '',
            sku: '',
            price: 0,
            cost: 0,
            unit: '',
            categoryId: '',
            minStock: 0,
            currentQty: 0,
            isActive: true,
          });
          this.clearImage();
          setTimeout(() => this.router.navigate(['/produtos']), 800);
        },
        error: (err) => {
          console.error('Failed to create product', err);
          const message = err?.error?.message ?? 'Não foi possível cadastrar o produto.';
          this.error.set(Array.isArray(message) ? message.join(' ') : message);
        },
      });
  }

  protected onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];

    if (!file) {
      this.clearImage();
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.error.set('Selecione um arquivo de imagem válido.');
      this.clearImage();
      return;
    }

    this.imageFile.set(file);
    this.success.set(null);

    const reader = new FileReader();
    reader.onload = () => this.imagePreview.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  protected clearImage(): void {
    this.imageFile.set(null);
    this.imagePreview.set(null);
    const input = this.imageInput?.nativeElement;
    if (input) {
      input.value = '';
    }
  }

  private loadCategories(): void {
    this.loading.set(true);
    this.categoryService
      .list()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: (data) => this.categories.set(data),
        error: (err) => {
          console.error('Failed to load categories', err);
          this.error.set('Não foi possível carregar as categorias.');
        },
      });
  }
}
