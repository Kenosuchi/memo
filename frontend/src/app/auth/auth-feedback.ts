import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-auth-feedback',
  imports: [MatButtonModule],
  styles: `
    button:focus-visible {
      outline: 2px solid var(--mat-sys-primary);
      outline-offset: 3px;
    }
  `,
  template: `
    @if (auth.feedback(); as message) {
      <div class="mb-4 rounded border border-amber-600 p-3 wrap-anywhere">
        <p role="alert" class="mt-0 mb-2">{{ message }}</p>
        <button mat-button type="button" (click)="auth.restore()" [disabled]="auth.busy()">
          Check session
        </button>
      </div>
    }
  `,
})
export class AuthFeedback {
  protected readonly auth = inject(AuthService);
}
