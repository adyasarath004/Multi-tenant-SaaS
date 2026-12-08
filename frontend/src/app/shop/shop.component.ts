import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

interface Product { id: number; name: string; description: string | null; price_cents: number; }
interface CartLine { product_id: number; name: string; price_cents: number; qty: number; }
interface Request { id: number; status: string; qty: number; product_name: string; }

@Component({
  selector: 'app-shop',
  standalone: true,
  template: `
    <h2>Catalog</h2>
    @for (p of products(); track p.id) {
      <div class="row">
        <span>{{ p.name }} · ${{ (p.price_cents / 100).toFixed(2) }}</span>
        <button (click)="add(p.id)">Add to cart</button>
      </div>
    } @empty { <p>No products available.</p> }

    <h2>Cart</h2>
    @for (c of cart(); track c.product_id) {
      <div class="row">
        <span>{{ c.name }} × {{ c.qty }}</span>
        <button (click)="remove(c.product_id)">Remove</button>
      </div>
    } @empty { <p>Your cart is empty.</p> }
    @if (cart().length) {
      <button class="primary" (click)="checkout()">Submit for approval</button>
    }

    <h2>My requests</h2>
    @for (r of requests(); track r.id) {
      <div class="row"><span>{{ r.product_name }} × {{ r.qty }}</span><em>{{ r.status }}</em></div>
    } @empty { <p>No requests yet.</p> }
  `,
  styles: [`
    .row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
    .primary { margin-top: 12px; }
  `],
})
export class ShopComponent implements OnInit {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  products = signal<Product[]>([]);
  cart = signal<CartLine[]>([]);
  requests = signal<Request[]>([]);

  ngOnInit(): void {
    this.http.get<Product[]>(`${this.api}/products`).subscribe((d) => this.products.set(d));
    this.loadCart();
    this.loadRequests();
  }

  loadCart(): void {
    this.http.get<CartLine[]>(`${this.api}/cart`).subscribe((d) => this.cart.set(d));
  }

  loadRequests(): void {
    this.http.get<Request[]>(`${this.api}/approvals`).subscribe((d) => this.requests.set(d));
  }

  add(productId: number): void {
    this.http.post(`${this.api}/cart`, { productId, qty: 1 }).subscribe(() => this.loadCart());
  }

  remove(productId: number): void {
    this.http.delete(`${this.api}/cart/${productId}`).subscribe(() => this.loadCart());
  }

  checkout(): void {
    this.http.post(`${this.api}/cart/checkout`, {}).subscribe(() => {
      this.loadCart();
      this.loadRequests();
    });
  }
}
