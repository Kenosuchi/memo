import { Routes } from '@angular/router';
import { Home } from './home';
import { NotFound } from './not-found';
import { loginGuard, roleGuard } from './auth/auth.guards';
import { Login } from './auth/login';
import { Forbidden, SessionError, Workspace } from './auth/auth-views';

export const routes: Routes = [
  { path: '', component: Home, pathMatch: 'full' },
  { path: 'login', component: Login, canActivate: [loginGuard] },
  { path: 'employee', component: Workspace, canActivate: [roleGuard('EMPLOYEE')] },
  { path: 'owner', component: Workspace, canActivate: [roleGuard('OWNER')] },
  { path: 'forbidden', component: Forbidden },
  { path: 'session-error', component: SessionError },
  { path: '**', component: NotFound },
];
