import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { AuthService, Role } from './auth.service';
import { loginGuard, roleGuard } from './auth.guards';

describe('session navigation', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  function guardResult(guard: CanActivateFn, path = '/employee') {
    return TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url: path } as RouterStateSnapshot),
    ) as Promise<boolean | UrlTree>;
  }
  function url(result: boolean | UrlTree) {
    return result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : result;
  }

  it.each(['EMPLOYEE', 'OWNER'] as Role[])(
    'allows its own %s role and denies the other role',
    async (role) => {
      const allowed = guardResult(roleGuard(role));
      http.expectOne('/api/auth/session').flush({ username: 'staff', role });
      expect(await allowed).toBe(true);
      const denied = guardResult(roleGuard(role === 'EMPLOYEE' ? 'OWNER' : 'EMPLOYEE'));
      http.expectOne('/api/auth/session').flush({ username: 'staff', role });
      expect(url(await denied)).toBe('/forbidden');
    },
  );

  it('redirects an expired protected session to login and permits an anonymous login page', async () => {
    const protectedResult = guardResult(roleGuard('EMPLOYEE'));
    http.expectOne('/api/auth/session').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(url(await protectedResult)).toBe('/login');
    const login = guardResult(loginGuard, '/login');
    http.expectOne('/api/auth/session').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(await login).toBe(true);
  });

  it.each(['EMPLOYEE', 'OWNER'] as Role[])(
    'redirects authenticated %s away from login',
    async (role) => {
      const result = guardResult(loginGuard);
      http.expectOne('/api/auth/session').flush({ username: 'staff', role });
      expect(url(await result)).toBe(role === 'EMPLOYEE' ? '/employee' : '/owner');
    },
  );

  it.each([loginGuard, roleGuard('OWNER')])(
    'distinguishes permission and service failures from expiry',
    async (guard) => {
      for (const status of [403, 503]) {
        const result = guardResult(guard, '/owner');
        http.expectOne('/api/auth/session').flush(null, { status, statusText: 'Failure' });
        const destination = url(await result) as string;
        expect(destination).toContain('/session-error?');
        expect(destination).toContain(status === 403 ? 'reason=denied' : 'reason=unavailable');
      }
    },
  );

  it('restores a session on a direct workspace visit and renders wrong-role forbidden content', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/employee');
    (await vi.waitFor(() => http.expectOne('/api/auth/session'))).flush({
      username: 'employee',
      role: 'EMPLOYEE',
    });
    await navigation;
    expect(harness.routeNativeElement?.textContent).toContain('Employee workspace');
    expect(harness.routeNativeElement?.textContent).toContain('employee');
    const wrongRole = harness.navigateByUrl('/owner');
    (await vi.waitFor(() => http.expectOne('/api/auth/session'))).flush({
      username: 'employee',
      role: 'EMPLOYEE',
    });
    await wrongRole;
    expect(harness.routeNativeElement?.textContent).toContain('Access forbidden');
    expect(harness.routeNativeElement?.querySelector('a')?.getAttribute('href')).toBe('/employee');
  });

  it('routes an anonymous direct visit to the sign-in form', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/owner');
    (await vi.waitFor(() => http.expectOne('/api/auth/session'))).flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
    (await vi.waitFor(() => http.expectOne('/api/auth/session'))).flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
    await navigation;
    expect(TestBed.inject(Router).url).toBe('/login');
    expect(harness.routeNativeElement?.textContent).toContain('Staff sign-in');
  });

  it('renders owner identity and removes workspace content after confirmed expiry', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/owner');
    (await vi.waitFor(() => http.expectOne('/api/auth/session'))).flush({
      username: 'owner',
      role: 'OWNER',
    });
    await navigation;
    expect(harness.routeNativeElement?.textContent).toContain('Owner workspace');
    const pending = TestBed.inject(AuthService).restore();
    http.expectOne('/api/auth/session').flush(null, { status: 401, statusText: 'Unauthorized' });
    await pending;
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Session ended');
    expect(harness.routeNativeElement?.textContent).not.toContain('Owner workspace');
  });

  it('renders retry feedback for service and permission errors and restricts retry destinations', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/session-error?reason=denied&retry=/owner');
    expect(harness.routeNativeElement?.textContent).toContain('server denied');
    expect(harness.routeNativeElement?.querySelector('a')?.getAttribute('href')).toBe('/owner');
    await harness.navigateByUrl('/');
    await harness.navigateByUrl('/session-error?retry=https://example.com');
    expect(harness.routeNativeElement?.textContent).toContain('unavailable');
    expect(harness.routeNativeElement?.querySelector('a')?.getAttribute('href')).toBe('/login');
    await harness.navigateByUrl('/forbidden');
    expect(harness.routeNativeElement?.querySelector('a')?.getAttribute('href')).toBe('/login');
  });

  it('retains the confirmed identity when a protected navigation cannot reach the server', async () => {
    const auth = TestBed.inject(AuthService);
    const initial = auth.checkSession();
    http.expectOne('/api/auth/session').flush({ username: 'owner', role: 'OWNER' });
    await initial;
    const result = guardResult(roleGuard('OWNER'), '/owner');
    http.expectOne('/api/auth/session').error(new ProgressEvent('error'));
    expect(url(await result)).toContain('reason=unavailable');
    expect(auth.user()?.role).toBe('OWNER');
  });
});
