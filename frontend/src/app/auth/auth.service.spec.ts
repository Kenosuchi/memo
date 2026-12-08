import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService, Role, sessionErrorMessage, workspace } from './auth.service';

describe('staff session protocol (mock HTTP)', () => {
  let auth: AuthService;
  let http: HttpTestingController;
  const employee = { username: 'employee', role: 'EMPLOYEE' as Role };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    http.verify();
    document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/';
  });

  async function restore() {
    const pending = auth.checkSession();
    http.expectOne('/api/auth/session').flush(employee);
    await pending;
  }

  async function loginPost() {
    const request = http.expectOne('/api/auth/csrf');
    expect(request.request.method).toBe('GET');
    http.expectNone('/api/auth/login');
    document.cookie = 'XSRF-TOKEN=test-token; path=/';
    request.flush(null);
    await Promise.resolve();
    const post = http.expectOne('/api/auth/login');
    expect(post.request.method).toBe('POST');
    expect(post.request.detectContentTypeHeader()).toBe(
      'application/x-www-form-urlencoded;charset=UTF-8',
    );
    expect(post.request.headers.get('X-XSRF-TOKEN')).toBe('test-token');
    return post;
  }

  async function logoutPost() {
    http.expectOne('/api/auth/csrf').flush(null);
    await Promise.resolve();
    return http.expectOne('/api/auth/logout');
  }

  it('starts unknown, coalesces restoration and accepts identity only from the server', async () => {
    expect(auth.status()).toBe('unknown');
    const first = auth.checkSession();
    expect(auth.checkSession()).toBe(first);
    http.expectOne('/api/auth/session').flush(employee);
    expect(await first).toEqual(employee);
    expect(auth.user()).toEqual(employee);
    expect(auth.status()).toBe('authenticated');
    expect(workspace(employee.role)).toBe('/employee');
    expect(workspace('OWNER')).toBe('/owner');
  });

  it('only a session 401 clears an existing identity', async () => {
    await restore();
    const pending = auth.checkSession();
    http.expectOne('/api/auth/session').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(await pending).toBeNull();
    expect(auth.user()).toBeNull();
    expect(auth.status()).toBe('anonymous');
  });

  it.each([0, 403, 503])('retains confirmed identity on session error %s', async (status) => {
    await restore();
    const pending = auth.restore();
    const request = http.expectOne('/api/auth/session');
    if (status === 0) request.error(new ProgressEvent('error'));
    else request.flush(null, { status, statusText: 'Failure' });
    await pending;
    expect(auth.user()).toEqual(employee);
    expect(auth.feedback()).toContain(status === 403 ? 'denied' : 'Unable to check');
    const retry = auth.restore();
    http.expectOne('/api/auth/session').flush(employee);
    await retry;
    expect(auth.feedback()).toBe('');
  });

  it('rejects malformed identities without authenticating', async () => {
    const pending = auth.restore();
    http.expectOne('/api/auth/session').flush({ username: 'other', role: 'ADMIN' });
    await pending;
    expect(auth.status()).toBe('unknown');
    expect(auth.feedback()).toContain('Unable to check');
    expect(sessionErrorMessage(new Error())).toContain('Unable to check');
  });

  it.each(['EMPLOYEE', 'OWNER'] as Role[])(
    'signs in as %s in CSRF/login/CSRF/session order',
    async (role) => {
      const pending = auth.login(' supplied ', 'p&+ =word');
      expect(auth.busy()).toBe(true);
      expect(await auth.login('duplicate', 'ignored')).toBe(false);
      expect(await auth.logout()).toBe(false);
      const post = await loginPost();
      expect(post.request.body.get('username')).toBe(' supplied ');
      expect(post.request.body.get('password')).toBe('p&+ =word');
      post.flush(null);
      await Promise.resolve();
      http.expectNone('/api/auth/session');
      http.expectOne('/api/auth/csrf').flush(null);
      await Promise.resolve();
      http.expectOne('/api/auth/session').flush({ username: 'canonical', role });
      expect(await pending).toBe(true);
      expect(auth.user()).toEqual({ username: 'canonical', role });
      expect(auth.busy()).toBe(false);
    },
  );

  it.each([401, 403, 503, 0])('reports login rejection or service failure %s', async (status) => {
    const pending = auth.login('employee', 'password');
    const post = await loginPost();
    if (status === 0) post.error(new ProgressEvent('error'));
    else post.flush(null, { status, statusText: 'Failure' });
    expect(await pending).toBe(false);
    expect(auth.feedback()).toContain(
      status === 401 ? 'not accepted' : status === 403 ? 'security token' : 'connection',
    );
    expect(auth.busy()).toBe(false);
  });

  it('does not send credentials if CSRF bootstrap fails', async () => {
    const pending = auth.login('employee', 'password');
    http.expectOne('/api/auth/csrf').error(new ProgressEvent('error'));
    expect(await pending).toBe(false);
    http.expectNone('/api/auth/login');
  });

  it('checks established identity even if post-login CSRF refresh fails', async () => {
    const pending = auth.login('employee', 'password');
    (await loginPost()).flush(null);
    await Promise.resolve();
    http.expectOne('/api/auth/csrf').error(new ProgressEvent('error'));
    await Promise.resolve();
    http.expectOne('/api/auth/session').flush(employee);
    expect(await pending).toBe(false);
    expect(auth.user()).toEqual(employee);
    expect(auth.feedback()).toContain('could not be completed');
  });

  it('does not claim success if the new session is already expired', async () => {
    const pending = auth.login('employee', 'password');
    (await loginPost()).flush(null);
    await Promise.resolve();
    http.expectOne('/api/auth/csrf').flush(null);
    await Promise.resolve();
    http.expectOne('/api/auth/session').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(await pending).toBe(false);
    expect(auth.status()).toBe('anonymous');
  });

  it('reports a denied post-login session check as a permission error', async () => {
    const pending = auth.login('employee', 'password');
    (await loginPost()).flush(null);
    await Promise.resolve();
    http.expectOne('/api/auth/csrf').flush(null);
    await Promise.resolve();
    http.expectOne('/api/auth/session').flush(null, { status: 403, statusText: 'Forbidden' });
    expect(await pending).toBe(false);
    expect(auth.feedback()).toContain('denied the session check');
  });

  it('clears identity only after logout 204, then refreshes CSRF', async () => {
    await restore();
    const pending = auth.logout();
    const post = await logoutPost();
    expect(auth.user()).toEqual(employee);
    expect(post.request.method).toBe('POST');
    post.flush(null);
    await Promise.resolve();
    expect(auth.status()).toBe('anonymous');
    http.expectOne('/api/auth/csrf').flush(null);
    expect(await pending).toBe(true);
    expect(auth.busy()).toBe(false);
  });

  it.each(['active', 'expired', 'unavailable'])(
    'reconciles a lost logout response: %s',
    async (outcome) => {
      await restore();
      const pending = auth.logout();
      (await logoutPost()).error(new ProgressEvent('error'));
      await Promise.resolve();
      expect(auth.user()).toEqual(employee);
      const check = http.expectOne('/api/auth/session');
      if (outcome === 'active') check.flush(employee);
      else check.flush(null, { status: outcome === 'expired' ? 401 : 503, statusText: 'Failure' });
      if (outcome === 'expired') {
        // readSession and the shared promise settle before logout resumes.
        await vi
          .waitFor(() => http.expectOne('/api/auth/csrf'))
          .then((request) => request.flush(null));
      }
      expect(await pending).toBe(outcome === 'expired');
      expect(auth.user()).toEqual(outcome === 'expired' ? null : employee);
      if (outcome !== 'expired')
        expect(auth.feedback()).toContain(
          outcome === 'active' ? 'still active' : 'may still be active',
        );
    },
  );

  it('retains sign-out confirmation when token refresh fails', async () => {
    await restore();
    const pending = auth.logout();
    (await logoutPost()).flush(null);
    await Promise.resolve();
    http.expectOne('/api/auth/csrf').error(new ProgressEvent('error'));
    expect(await pending).toBe(true);
    expect(auth.user()).toBeNull();
    expect(auth.feedback()).toContain('You are signed out');
  });

  it('ignores a late authenticated response from before confirmed logout', async () => {
    await restore();
    const oldCheck = auth.checkSession();
    const oldResponse = http.expectOne('/api/auth/session');
    const pending = auth.logout();
    (await logoutPost()).flush(null);
    await Promise.resolve();
    http.expectOne('/api/auth/csrf').flush(null);
    expect(await pending).toBe(true);
    oldResponse.flush(employee);
    expect(await oldCheck).toBeNull();
    expect(auth.status()).toBe('anonymous');
  });

  it('ignores an old anonymous response after login and preserves a newer in-flight check', async () => {
    const oldCheck = auth.checkSession();
    const oldResponse = http.expectOne('/api/auth/session');
    const pending = auth.login('employee', 'password');
    (await loginPost()).flush(null);
    await Promise.resolve();
    http.expectOne('/api/auth/csrf').flush(null);
    await Promise.resolve();
    const newResponse = http.expectOne('/api/auth/session');
    const newCheck = auth.checkSession();
    oldResponse.flush(null, { status: 401, statusText: 'Unauthorized' });
    await oldCheck;
    expect(auth.checkSession()).toBe(newCheck);
    newResponse.flush(employee);
    expect(await pending).toBe(true);
    expect(auth.user()).toEqual(employee);
  });
});
