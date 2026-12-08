import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService, workspace } from './auth.service';

@Component({
  selector: 'app-workspace',
  imports: [RouterLink, MatButtonModule],
  template:
    '@if (auth.user(); as user) { <h1>{{ user.role === "EMPLOYEE" ? "Employee" : "Owner" }} workspace</h1><p>Welcome, {{ user.username }}.</p> } @else { <h1>Session ended</h1><a mat-button routerLink="/login">Sign in again</a> }',
})
export class Workspace {
  protected readonly auth = inject(AuthService);
}

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink, MatButtonModule],
  template:
    '<h1>Access forbidden</h1><p>Your role does not have access to this workspace.</p><a mat-button [routerLink]="destination">Return to your workspace</a>',
})
export class Forbidden {
  private readonly auth = inject(AuthService);
  protected get destination(): string {
    const user = this.auth.user();
    return user ? workspace(user.role) : '/login';
  }
}

@Component({
  selector: 'app-session-error',
  imports: [RouterLink, MatButtonModule],
  template:
    '<h1>Session check unsuccessful</h1><p>{{ message }}</p><p>This does not confirm that you are signed out.</p><a mat-button [routerLink]="retry">Retry session check</a>',
})
export class SessionError {
  private readonly route = inject(ActivatedRoute);
  protected get message(): string {
    return this.route.snapshot.queryParamMap.get('reason') === 'denied'
      ? 'The server denied the session check. Please retry or contact the developer.'
      : 'The session service is unavailable. Check the connection and retry.';
  }

  protected get retry(): string {
    const target = this.route.snapshot.queryParamMap.get('retry');
    return target && ['/employee', '/owner', '/login'].includes(target) ? target : '/login';
  }
}
