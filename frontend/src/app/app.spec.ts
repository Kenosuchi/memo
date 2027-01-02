import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { AuthService } from './auth/auth.service';

describe('application shell', () => {
  let fixture: ComponentFixture<App>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(App);
    http.expectOne('/api/auth/session').flush(null, { status: 401, statusText: 'Unauthorized' });
  });

  afterEach(() => http.verify());

  it('renders home, handles an unknown route and returns home', async () => {
    http.expectOne({ method: 'GET', url: '/api/status' }).flush({ status: 'ready' });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/');
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Welcome');
    await router.navigateByUrl('/missing');
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Page not found');
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('main a');
    link.click();
    await fixture.whenStable();
    expect(router.url).toBe('/');
    expect(fixture.nativeElement.textContent).toContain('Welcome');
  });

  it('shows checking while the request is pending and ready after a successful response', async () => {
    const request = http.expectOne({ method: 'GET', url: '/api/status' });
    await fixture.whenStable();
    const status: HTMLElement = fixture.nativeElement.querySelector('[role="status"]');
    expect(status.textContent).toContain('Checking');

    request.flush({ status: 'ready' });
    await fixture.whenStable();
    expect(status.textContent).toContain('Ready');
  });

  it('shows unavailable when the API responds with HTTP 503', async () => {
    http
      .expectOne({ method: 'GET', url: '/api/status' })
      .flush({ status: 'unavailable' }, { status: 503, statusText: 'Service Unavailable' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain(
      'Unavailable',
    );
  });

  async function signedIn() {
    http.expectOne('/api/status').flush({ status: 'ready' });
    await fixture.whenStable();
    const restore = TestBed.inject(AuthService).restore();
    http.expectOne('/api/auth/session').flush({ username: 'staff', role: 'OWNER' });
    await restore;
    await fixture.whenStable();
    const button = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((candidate) => candidate.textContent?.includes('Sign out'))!;
    expect(fixture.nativeElement.querySelector('a[href="/owner"]')).not.toBeNull();
    return button;
  }

  it('confirms sign-out before changing navigation and routes to sign-in', async () => {
    const button = await signedIn();
    button.click();
    http.expectOne('/api/auth/csrf').flush(null);
    const post = await vi.waitFor(() => http.expectOne('/api/auth/logout'));
    await fixture.whenStable();
    expect(button.disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('staff');
    post.flush(null);
    (await vi.waitFor(() => http.expectOne('/api/auth/csrf'))).flush(null);
    (await vi.waitFor(() => http.expectOne('/api/auth/session'))).flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/login');
    expect(fixture.nativeElement.textContent).toContain('Staff sign-in');
    expect(fixture.nativeElement.textContent).not.toContain('Sign out');
  });

  it('surfaces uncertain sign-out and clears identity only after a retry confirms expiry', async () => {
    const button = await signedIn();
    button.click();
    http.expectOne('/api/auth/csrf').error(new ProgressEvent('error'));
    (await vi.waitFor(() => http.expectOne('/api/auth/session'))).error(new ProgressEvent('error'));
    await vi.waitFor(() => expect(TestBed.inject(AuthService).busy()).toBe(false));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'may still be active',
    );
    expect(fixture.nativeElement.textContent).toContain('staff');
    const check: HTMLButtonElement = fixture.nativeElement.querySelector(
      'app-auth-feedback button',
    );
    check.click();
    http.expectOne('/api/auth/session').flush(null, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).not.toContain('Sign out');
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });

  it.each([401, 503])('shows visible sign-in feedback for HTTP %s', async (status) => {
    http.expectOne('/api/status').flush({ status: 'ready' });
    await fixture.whenStable();
    const navigation = TestBed.inject(Router).navigateByUrl('/login');
    (await vi.waitFor(() => http.expectOne('/api/auth/session'))).flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
    await navigation;
    await fixture.whenStable();
    for (const name of ['username', 'password']) {
      const input: HTMLInputElement = fixture.nativeElement.querySelector(
        `[formControlName="${name}"]`,
      );
      input.value = 'test-value';
      input.dispatchEvent(new Event('input'));
    }
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    http.expectOne('/api/auth/csrf').flush(null);
    (await vi.waitFor(() => http.expectOne('/api/auth/login'))).flush('private server detail', {
      status,
      statusText: 'Failure',
    });
    await vi.waitFor(() => expect(TestBed.inject(AuthService).busy()).toBe(false));
    await fixture.whenStable();
    const alerts = fixture.nativeElement.querySelectorAll('[role="alert"]');
    expect(alerts).toHaveLength(1);
    expect(alerts[0].closest('app-login')).not.toBeNull();
    expect(alerts[0].textContent).not.toContain('private server detail');
    expect(alerts[0].textContent).toContain(
      status === 401 ? 'not accepted' : 'Check the connection',
    );
    expect(TestBed.inject(Router).url).toBe('/login');
    fixture.nativeElement.querySelector('app-login app-auth-feedback button').click();
    http.expectOne('/api/auth/session').flush(null, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });
});
