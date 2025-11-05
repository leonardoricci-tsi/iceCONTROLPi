import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CategoryService } from '../../core/services/category.service';
import { ProductCategory } from '../../core/models';

@Component({
  selector: 'app-categoria',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './categoria.html',
  styleUrl: './categoria.css',
})
export class Categoria {
  private readonly categoryService = inject(CategoryService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly categories = signal<ProductCategory[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly feedback = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly deleting = signal<Record<string, boolean>>({});

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
  });

  protected readonly canSubmit = computed(
    () => this.form.controls.name.value.trim().length >= 2 && !this.saving()
  );

  protected readonly trackById = (_: number, item: ProductCategory) => item.id;

  constructor() {
    this.fetchCategories();
  }

  protected fetchCategories(): void {
    this.loading.set(true);
    this.error.set(null);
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

  protected submit(): void {
    if (!this.canSubmit()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.feedback.set(null);

    const payload = {
      name: this.form.controls.name.value.trim(),
    };

    this.categoryService
      .create(payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false))
      )
      .subscribe({
        next: (created) => {
          this.form.reset({ name: '' });
          this.form.markAsPristine();
          this.categories.update((prev) => [...prev, created]);
          this.feedback.set('Categoria criada com sucesso!');
        },
        error: (err) => {
          console.error('Failed to create category', err);
          const message = err?.error?.message ?? 'Não foi possível criar a categoria.';
          this.error.set(Array.isArray(message) ? message.join(' ') : message);
        },
      });
  }

  protected remove(id: string): void {
    if (!id) {
      return;
    }

    if (typeof window !== 'undefined' && !confirm('Deseja excluir esta categoria?')) {
      return;
    }

    this.error.set(null);
    this.deleting.update((prev) => ({ ...prev, [id]: true }));

    this.categoryService
      .remove(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.deleting.update((prev) => {
          const { [id]: _, ...rest } = prev;
          return rest;
        }))
      )
      .subscribe({
        next: () => {
          this.categories.update((prev) => prev.filter((cat) => cat.id !== id));
          this.feedback.set('Categoria excluída com sucesso.');
        },
        error: (err) => {
          console.error('Failed to delete category', err);
          const message = err?.error?.message ?? 'Não foi possível excluir a categoria.';
          this.error.set(Array.isArray(message) ? message.join(' ') : message);
        },
      });
  }
}
