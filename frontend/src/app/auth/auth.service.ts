import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export type Role = 'EMPLOYEE' | 'OWNER';
export interface StaffSession {
  username: string;
  role: Role;
}

export function workspace(role: Role): string {
  return role === 'EMPLOYEE' ? '/employee' : '/owner';
}

export function sessionErrorMessage(error: unknown): string {
  return error instanceof HttpErrorResponse && error.status === 403
    ? 'The server denied the session check. Please try again or contact the developer.'
    : 'Unable to check your session. Check the connection and try again.';
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly identity = signal<StaffSession | null>(null);
  private readonly restored = signal(false);
  private readonly pending = signal(false);
  private readonly notice = signal('');
  private sessionRequest?: Promise<StaffSession | null>;
  private sessionGeneration = 0;

  readonly user = this.identity.asReadonly();
  readonly busy = this.pending.asReadonly();
  readonly feedback = this.notice.asReadonly();
  readonly status = computed(() =>
    !this.restored() ? 'unknown' : this.identity() ? 'authenticated' : 'anonymous',
  );

  checkSession(): Promise<StaffSession | null> {
    // Shell restoration and route guards can share the same in-flight check.
    if (!this.sessionRequest) {
      const request = this.readSession(this.sessionGeneration).finally(() => {
        if (this.sessionRequest === request) this.sessionRequest = undefined;
      });
      this.sessionRequest = request;
    }
    return this.sessionRequest;
  }

  private invalidateSessionCheck(): void {
    // Responses from before an authentication transition cannot replace its result.
    this.sessionGeneration++;
    this.sessionRequest = undefined;
  }

  private async readSession(generation: number): Promise<StaffSession | null> {
    try {
      const user = await firstValueFrom(this.http.get<StaffSession>('/api/auth/session'));
      if (generation !== this.sessionGeneration) return this.user();
      if (
        !user ||
        typeof user.username !== 'string' ||
        !['EMPLOYEE', 'OWNER'].includes(user.role)
      ) {
        throw new Error('Unexpected session response');
      }
      this.identity.set(user);
      this.restored.set(true);
      return user;
    } catch (error) {
      if (generation !== this.sessionGeneration) return this.user();
      if (error instanceof HttpErrorResponse && error.status === 401) {
        this.identity.set(null);
        this.restored.set(true);
        return null;
      }
      throw error;
    }
  }

  private csrf(): Promise<null> {
    return firstValueFrom(this.http.get<null>('/api/auth/csrf'));
  }

  async login(username: string, password: string): Promise<boolean> {
    if (this.pending()) return false;
    this.pending.set(true);
    this.notice.set('');
    let stage: 'csrf' | 'login' | 'session' = 'csrf';
    try {
      await this.csrf();
      stage = 'login';
      await firstValueFrom(
        this.http.post(
          '/api/auth/login',
          new HttpParams().set('username', username).set('password', password),
        ),
      );
      this.invalidateSessionCheck();
      stage = 'csrf';
      // A successful login can already have created a session even if token refresh fails.
      try {
        await this.csrf();
        stage = 'session';
      } finally {
        await this.checkSession();
      }
      if (!this.user()) throw new Error('Session was not established');
      return true;
    } catch (error) {
      this.notice.set(
        stage === 'login' && error instanceof HttpErrorResponse && error.status === 401
          ? 'Username or password was not accepted.'
          : error instanceof HttpErrorResponse && error.status === 403
            ? stage === 'session'
              ? sessionErrorMessage(error)
              : 'The security token was rejected. Please try signing in again.'
            : 'Sign-in could not be completed. Check the connection and try again. A session may already be active.',
      );
      return false;
    } finally {
      this.pending.set(false);
    }
  }

  async logout(): Promise<boolean> {
    if (this.pending()) return false;
    this.pending.set(true);
    this.notice.set('');
    try {
      try {
        await this.csrf();
        await firstValueFrom(this.http.post('/api/auth/logout', null));
        this.invalidateSessionCheck();
        this.identity.set(null);
        this.restored.set(true);
      } catch {
        // A lost response does not tell us whether the server invalidated the session.
        this.invalidateSessionCheck();
        try {
          const user = await this.checkSession();
          if (user) {
            this.notice.set('Sign-out failed. Your session is still active. Please try again.');
            return false;
          }
        } catch {
          this.notice.set(
            'Unable to confirm sign-out. Your session may still be active. Check the connection and try again.',
          );
          return false;
        }
      }
      try {
        await this.csrf();
      } catch {
        this.notice.set(
          'You are signed out, but the security token could not be refreshed. Please retry before signing in.',
        );
      }
      return true;
    } finally {
      this.pending.set(false);
    }
  }

  async restore(): Promise<void> {
    try {
      await this.checkSession();
      this.notice.set('');
    } catch (error) {
      this.notice.set(sessionErrorMessage(error));
    }
  }
}
