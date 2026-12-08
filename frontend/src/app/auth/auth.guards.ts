import { inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, Role, workspace } from './auth.service';

export const loginGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  try {
    const user = await auth.checkSession();
    return user ? router.parseUrl(workspace(user.role)) : true;
  } catch (error) {
    return router.createUrlTree(['/session-error'], {
      queryParams: {
        retry: '/login',
        reason:
          error instanceof HttpErrorResponse && error.status === 403 ? 'denied' : 'unavailable',
      },
    });
  }
};

export function roleGuard(role: Role): CanActivateFn {
  return async (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    try {
      const user = await auth.checkSession();
      if (!user) return router.parseUrl('/login');
      return user.role === role ? true : router.parseUrl('/forbidden');
    } catch (error) {
      return router.createUrlTree(['/session-error'], {
        queryParams: {
          retry: state.url,
          reason:
            error instanceof HttpErrorResponse && error.status === 403 ? 'denied' : 'unavailable',
        },
      });
    }
  };
}
