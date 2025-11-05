import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterModule, Router } from '@angular/router';
import { FormBuilder, Validators, ReactiveFormsModule, FormGroup } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { UserService } from '../../core/services/user.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [RouterModule, ReactiveFormsModule, CommonModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class Login {
  form: FormGroup;

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  private readonly destroyRef = inject(DestroyRef);
  private readonly userService = inject(UserService);

  constructor(private fb: FormBuilder, private router: Router) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      senha: ['', [Validators.required, Validators.minLength(3)]],
      lembrar: [false],
    });
  }

  onSubmit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }

    const { email, senha, lembrar } = this.form.getRawValue();
    this.loading.set(true);
    this.error.set(null);

    this.userService
      .list()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: (users) => {
          const user = users.find((u) => u.email.toLowerCase() === String(email).toLowerCase());
          if (!user) {
            this.error.set('Usuário não encontrado.');
            return;
          }

          if (!senha) {
            this.error.set('Informe a senha.');
            return;
          }

          // API ainda não expõe autenticação; guardamos usuário básico para sessão
          const storage = lembrar ? localStorage : sessionStorage;
          storage.setItem('icecontrol:user', JSON.stringify(user));

          this.router.navigate(['/pedido']);
        },
        error: (err) => {
          console.error('Failed to authenticate user', err);
          this.error.set('Não foi possível validar o usuário. Tente novamente mais tarde.');
        },
      });
  }
}
