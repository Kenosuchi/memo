import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { isActive, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthFeedback } from './auth/auth-feedback';
import { AuthService, workspace } from './auth/auth.service';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-root',
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    MatToolbarModule,
    MatButtonModule,
    AuthFeedback,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly workspace = workspace;
  private readonly router = inject(Router);
  protected readonly onLoginPage = isActive('/login', this.router, { paths: 'exact' });
  protected readonly databaseStatus = signal<'Checking' | 'Ready' | 'Unavailable'>('Checking');

  constructor() {
    void this.auth.restore();
    inject(HttpClient)
      .get<{ status: string }>('/api/status')
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (response) =>
          this.databaseStatus.set(response?.status === 'ready' ? 'Ready' : 'Unavailable'),
        error: () => this.databaseStatus.set('Unavailable'),
      });
  }

  protected async logout(): Promise<void> {
    if (await this.auth.logout()) await this.router.navigateByUrl('/login');
  }
}
