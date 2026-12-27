import { Component, DestroyRef, ElementRef, inject, viewChild } from '@angular/core';
import { AuthFeedback } from './auth-feedback';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router } from '@angular/router';
import { AuthService, workspace } from './auth.service';

@Component({
  selector: 'app-login',
  imports: [
    AuthFeedback,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
  ],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly usernameInput =
    viewChild.required<ElementRef<HTMLInputElement>>('usernameInput');
  private readonly passwordInput =
    viewChild.required<ElementRef<HTMLInputElement>>('passwordInput');
  protected readonly form = new FormGroup({
    username: new FormControl('', { nonNullable: true, validators: Validators.required }),
    password: new FormControl('', { nonNullable: true, validators: Validators.required }),
  });

  protected async submit(): Promise<void> {
    if (this.auth.busy()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const firstInvalid = this.form.controls.username.invalid
        ? this.usernameInput
        : this.passwordInput;
      firstInvalid().nativeElement.focus();
      return;
    }
    const { username, password } = this.form.getRawValue();
    const success = await this.auth.login(username, password);
    this.form.controls.password.reset();
    const user = this.auth.user();
    if (!success && !this.destroyRef.destroyed) this.passwordInput().nativeElement.focus();
    if (success && user) await this.router.navigateByUrl(workspace(user.role));
  }
}
