import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, Role } from './auth.service';

export const authGuard: CanActivateFn = () => {
  return inject(AuthService).user() ? true : inject(Router).createUrlTree(['/login']);
};

export const roleGuard = (role: Role): CanActivateFn => () => {
  const user = inject(AuthService).user();
  return user?.role === role ? true : inject(Router).createUrlTree(['/login']);
};
