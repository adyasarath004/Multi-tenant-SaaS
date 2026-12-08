[README.md](https://github.com/user-attachments/files/36030544/README.md)
# Multi-Tenant SaaS (Angular + Express + MySQL)

- Tenant isolation: every query is scoped by `tenant_id` taken from the verified JWT, never from the request body.
- Auth: JWT (8h expiry), bcrypt password hashes.
- RBAC: `admin` (product management, approvals, creates client users) and `client` (cart, checkout, sees own requests).
- Asset approvals: checkout turns cart items into `pending` approval rows; admins approve or reject them, and the UI updates immediately.

## Backend (Railway)
1. Add a MySQL service on Railway and run `backend/schema.sql` against it.
2. Deploy `backend/` as a Node service. Set variables: `JWT_SECRET` (long random string), `CLIENT_ORIGIN` (your Vercel URL). Railway provides `MYSQL_URL` and `PORT` automatically.
3. Local dev: `cp .env.example .env`, then `npm install && npm run dev`.

## Frontend (Vercel)
1. `npx @angular/cli@17 new frontend --standalone --routing --style=css --skip-git`
2. Replace the generated `src/` with the files in `frontend/src/`.
3. `npm install @angular/common@17 && ng serve` for local dev. Set `apiUrl` in `src/environments/environment.ts` to your Railway backend URL before deploying.

## First use
- Create a tenant and admin: `POST /api/auth/register-tenant` with `{ tenantName, slug, email, password, name }`.
- Admin creates clients: `POST /api/auth/users` with `{ email, password, name }` (Bearer token required).
- Log in at `/login` with tenant slug, email and password.
