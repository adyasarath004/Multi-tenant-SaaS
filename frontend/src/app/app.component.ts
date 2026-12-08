import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    @if (auth.user(); as user) {
      <nav>
        <strong>{{ user.email }}</strong> ({{ user.role }})
        <button (click)="auth.logout()">Log out</button>
      </nav>
    }
    <main><router-outlet /></main>
  `,
  styles: [`
    nav { display: flex; gap: 12px; align-items: center; padding: 12px 16px; background: #1f2937; color: #fff; }
    nav button { margin-left: auto; }
    main { max-width: 900px; margin: 24px auto; padding: 0 16px; font-family: system-ui, sans-serif; }
  `],
})
export class AppComponent {
  auth = inject(AuthService);
}
