import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { environment } from '../../environments/environment';

interface Product { id: number; name: string; description: string | null; price_cents: number; }
interface Approval { id: number; status: 'pending' | 'approved' | 'rejected'; qty: number; user_email: string; product_name: string; }

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h2>Products</h2>
    <form (ngSubmit)="createProduct()">
      <input [(ngModel)]="form.name" name="name" placeholder="Name" required />
      <input [(ngModel)]="form.price" name="price" type="number" min="0" step="0.01" placeholder="Price" required />
      <input [(ngModel)]="form.description" name="description" placeholder="Description" />
      <button type="submit">Add product</button>
    </form>

    @for (p of products(); track p.id) {
      <div class="row">
        <span>{{ p.name }}: ${{ (p.price_cents / 100).toFixed(2) }}</span>
        <button (click)="deleteProduct(p.id)">Delete</button>
      </div>
    } @empty { <p>No products yet.</p> }

    <h2>Asset approvals</h2>
    @for (a of approvals(); track a.id) {
      <div class="row">
        <span>{{ a.user_email }} · {{ a.product_name }} × {{ a.qty }} · <em>{{ a.status }}</em></span>
        @if (a.status === 'pending') {
          <button (click)="review(a.id, 'approved')">Approve</button>
          <button (click)="review(a.id, 'rejected')">Reject</button>
        }
      </div>
    } @empty { <p>No requests.</p> }
  `,
  styles: [`
    form { display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; }
    .row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
    .row button { margin-left: 6px; }
  `],
})
export class AdminComponent implements OnInit {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  products = signal<Product[]>([]);
  approvals = signal<Approval[]>([]);
  form = { name: '', price: null as number | null, description: '' };

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.http.get<Product[]>(`${this.api}/products`).subscribe((d) => this.products.set(d));
    this.http.get<Approval[]>(`${this.api}/approvals`).subscribe((d) => this.approvals.set(d));
  }

  createProduct(): void {
    const price_cents = Math.round(Number(this.form.price) * 100);
    this.http
      .post(`${this.api}/products`, { name: this.form.name, description: this.form.description, price_cents })
      .subscribe(() => {
        this.form = { name: '', price: null, description: '' };
        this.loadAll();
      });
  }

  deleteProduct(id: number): void {
    this.http.delete(`${this.api}/products/${id}`).subscribe(() =>
      this.products.update((list) => list.filter((p) => p.id !== id))
    );
  }

  // Optimistic-style update: the row changes as soon as the server confirms
  review(id: number, status: 'approved' | 'rejected'): void {
    this.http.patch(`${this.api}/approvals/${id}`, { status }).subscribe(() =>
      this.approvals.update((list) => list.map((a) => (a.id === id ? { ...a, status } : a)))
    );
  }
}
