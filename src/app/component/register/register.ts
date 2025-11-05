import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UserService } from '../../core/services/user.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirm: ['', [Validators.required]],
    terms: [false, [Validators.requiredTrue]],
  });

  constructor(private readonly router: Router) {}

  protected register(): void {
    if (this.form.invalid || this.loading()) {
      this.form.markAllAsTouched();
      return;
    }

    const { name, email, password, confirm } = this.form.getRawValue();

    if (password !== confirm) {
      this.error.set('As senhas informadas não coincidem.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);

    this.userService
      .create({ name, email, password })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: () => {
          this.success.set('Cadastro realizado com sucesso!');
          this.form.reset();
          this.form.controls.terms.setValue(false);
          setTimeout(() => this.router.navigate(['/login']), 800);
        },
        error: (err) => {
          console.error('Failed to register user', err);
          const message = err?.error?.message ?? 'Não foi possível concluir o cadastro.';
          this.error.set(Array.isArray(message) ? message.join(' ') : message);
        },
      });
  }
}
