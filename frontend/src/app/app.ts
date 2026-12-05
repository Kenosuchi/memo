import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, MatToolbarModule, MatButtonModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly databaseStatus = signal<'Checking' | 'Ready' | 'Unavailable'>('Checking');

  constructor() {
    inject(HttpClient)
      .get<{ status: string }>('/api/status')
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (response) =>
          this.databaseStatus.set(response?.status === 'ready' ? 'Ready' : 'Unavailable'),
        error: () => this.databaseStatus.set('Unavailable'),
      });
  }
}
