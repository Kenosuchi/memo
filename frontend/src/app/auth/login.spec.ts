import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService, Role } from './auth.service';
import { Login } from './login';

describe('sign-in form', () => {
  let fixture: ComponentFixture<Login>;
  const busy = signal(false);
  const feedback = signal('');
  const user = signal<{ username: string; role: Role } | null>(null);
  const login = vi.fn();

  beforeEach(async () => {
    busy.set(false);
    feedback.set('');
    user.set(null);
    login.mockReset();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { busy, user, login, feedback } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
  });

  function fill(name: string, value: string) {
    const input: HTMLInputElement = fixture.nativeElement.querySelector(
      `[formControlName="${name}"]`,
    );
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }
  function submit() {
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
  }

  it.each(['username', 'password'])(
    'shows only the touched %s error until corrected',
    async (name) => {
      const input: HTMLInputElement = fixture.nativeElement.querySelector(
        `[formControlName="${name}"]`,
      );
      expect(fixture.nativeElement.querySelector('mat-error')).toBeNull();
      input.focus();
      input.blur();
      await fixture.whenStable();
      const errors = fixture.nativeElement.querySelectorAll('mat-error');
      expect(errors).toHaveLength(1);
      expect(input.getAttribute('aria-describedby')).toContain(errors[0].id);
      fill(name, 'corrected');
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('mat-error')).toBeNull();
      expect(login).not.toHaveBeenCalled();
    },
  );

  it('focuses the missing password on partial submission', async () => {
    fill('username', 'employee');
    submit();
    await fixture.whenStable();
    expect(document.activeElement).toBe(
      fixture.nativeElement.querySelector('input[type="password"]'),
    );
    expect(fixture.nativeElement.textContent).toContain('Password is required.');
    expect(fixture.nativeElement.textContent).not.toContain('Username is required.');
    expect(login).not.toHaveBeenCalled();
  });

  it('requires both fields and never sends an invalid form', async () => {
    submit();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Username is required.');
    expect(document.activeElement).toBe(fixture.nativeElement.querySelector('input'));
    expect(fixture.nativeElement.textContent).toContain('Password is required.');
    expect(login).not.toHaveBeenCalled();
  });

  it('disables submission while in flight, including a second submit event', async () => {
    fill('username', 'employee');
    fill('password', 'literal password');
    let complete!: (value: boolean) => void;
    login.mockImplementation(() => {
      busy.set(true);
      return new Promise<boolean>((resolve) => (complete = resolve));
    });
    submit();
    submit();
    expect(login).toHaveBeenCalledExactlyOnceWith('employee', 'literal password');
    expect(fixture.nativeElement.querySelector('button').disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('button').textContent).toContain('Signing in…');
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain(
      'Signing in…',
    );
    expect(fixture.nativeElement.querySelector('form').getAttribute('aria-busy')).toBe('true');
    expect(fixture.nativeElement.querySelector('mat-progress-bar')).not.toBeNull();
    complete(false);
    busy.set(false);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('input[type="password"]').value).toBe('');
    expect(fixture.nativeElement.querySelector('button').disabled).toBe(false);
    expect(fixture.nativeElement.querySelector('mat-progress-bar')).toBeNull();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toBe('');
  });

  it.each(['EMPLOYEE', 'OWNER'] as Role[])(
    'lands a successful %s in its workspace',
    async (role) => {
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      fill('username', 'supplied');
      fill('password', 'password');
      login.mockImplementation(async () => {
        user.set({ username: 'canonical', role });
        return true;
      });
      submit();
      await fixture.whenStable();
      expect(navigate).toHaveBeenCalledWith(role === 'EMPLOYEE' ? '/employee' : '/owner');
    },
  );

  it('stays on the form after rejected sign-in', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');
    fill('username', 'employee');
    fill('password', 'password');
    login.mockResolvedValue(false);
    submit();
    await fixture.whenStable();
    const [username, password] = fixture.nativeElement.querySelectorAll('input');
    expect(username.value).toBe('employee');
    expect(password.value).toBe('');
    expect(document.activeElement).toBe(password);
    expect(fixture.nativeElement.querySelector('mat-error')).toBeNull();
    fill('password', 'retry');
    submit();
    await fixture.whenStable();
    expect(login).toHaveBeenLastCalledWith('employee', 'retry');
    expect(navigate).not.toHaveBeenCalled();
  });
});
