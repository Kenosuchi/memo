import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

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
});
