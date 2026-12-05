import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('application navigation', () => {
  it('renders home, handles an unknown route and returns home', async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
    const fixture = TestBed.createComponent(App);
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
});
