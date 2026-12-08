import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h2>Sign in</h2>
    <form (ngSubmit)="submit()">
      <input [(ngModel)]="tenantSlug" name="tenant" placeholder="Tenant slug" required />
      <input [(ngModel)]="email" name="email" type="email" placeholder="Email" required />
      <input [(ngModel)]="password" name="password" type="password" placeholder="Password" required />
      <button type="submit">Sign in</button>
      @if (error) { <p class="error">{{ error }}</p> }
    </form>
  `,
  styles: [`form { display: grid; gap: 10px; max-width: 320px; } .error { color: #b91c1c; }`],
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  tenantSlug = '';
  email = '';
  password = '';
  error = '';

  submit(): void {
    this.error = '';
    this.auth.login(this.tenantSlug, this.email, this.password).subscribe({
      next: ({ user }) => this.router.navigate([user.role === 'admin' ? '/admin' : '/shop']),
      error: () => (this.error = 'Invalid credentials'),
    });
  }
}
