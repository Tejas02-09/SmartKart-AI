# SMARTCART AI — API Documentation

Base URL: `http://localhost:5001` (dev) | `https://your-api.onrender.com` (prod)

All protected routes require: `Authorization: Bearer <JWT>`

---

## Auth

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/users/register` | No | Register as **customer** or **seller** (`role`, `shopName` for sellers). **Admin rejected.** |
| POST | `/auth/login` | No | Login → `{ token, user }` |
| GET | `/auth/profile` | Yes | Get profile + cart |
| POST | `/auth/logout` | Yes | Blacklist token |

## Products

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/products` | No | **Approved products only** `?search=&category=&limit=` |
| GET | `/products/categories/list` | No | Categories with product counts |
| GET | `/products/:id` | No | Product detail |
| POST | `/products` | Admin | Create product |
| PUT | `/products/:id` | Admin | Update product |
| DELETE | `/products/:id` | Admin | Delete product |
| POST | `/products/:id/reviews` | Yes | Add review |
| GET | `/products/:id/reviews` | No | Get reviews |

## Cart

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/cart` | Yes | View cart |
| POST | `/cart` | Yes | Add `{ productId, quantity }` |
| DELETE | `/cart/:productId` | Yes | Remove item |
| PUT | `/cart/update/:productId` | Yes | Update `{ quantity }` |

## Wishlist

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/wishlist` | Yes | View wishlist |
| POST | `/wishlist` | Yes | Add `{ productId }` |
| DELETE | `/wishlist/:productId` | Yes | Remove |
| POST | `/wishlist/:productId/move-to-cart` | Yes | Move to cart |

## Orders

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/orders` | Yes | Create from cart `{ address }` |
| GET | `/orders` | Yes | Order history |
| GET | `/orders/:id` | Yes | Order detail |

## Payments

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/payments/create-order` | Yes | `{ orderId }` → Razorpay order |
| POST | `/payments/verify` | Yes | Verify signature, mark paid |
| POST | `/payments/failure` | Yes | Record failed payment |

### Verify Request Body
```json
{
  "orderId": "mongo_order_id",
  "razorpay_order_id": "order_xxx",
  "razorpay_payment_id": "pay_xxx",
  "razorpay_signature": "signature_hash",
  "simulate": true
}
```

## Customer Catalog

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/customer/products` | No | Approved products only (marketplace contract) |
| GET | `/customer/products/:id` | No | Approved product detail |

## Seller (seller role only)

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/seller/profile` | Seller | Shop profile |
| PUT | `/seller/profile` | Seller | Update shop profile |
| GET | `/seller/analytics` | Seller | Sales analytics + period stats |
| GET | `/admin/payments` | Admin | Payment records |
| GET | `/admin/notifications` | Admin | Admin notification center |
| GET | `/seller/products` | Seller | Own products (Pending/Approved/Rejected) |
| POST | `/seller/products` | Seller | Create product → **status: Pending** |
| PUT | `/seller/products/:id` | Seller | Edit own product → re-submits as Pending |
| DELETE | `/seller/products/:id` | Seller | Delete own product |
| GET | `/seller/orders` | Seller | Orders containing seller's products |
| POST | `/seller/upload-image` | Seller | Product image upload |

## Admin

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/admin/stats` | Admin | Dashboard statistics |
| GET | `/admin/pending-products` | Admin | Product approval queue |
| PUT | `/admin/products/:id/approve` | Admin | Approve product |
| PUT | `/admin/products/:id/reject` | Admin | Reject with `{ rejectionReason }` |
| GET | `/admin/products` | Admin | All products `?status=` |
| DELETE | `/admin/products/:id` | Admin | Delete any product |
| GET | `/admin/sellers` | Admin | All sellers |
| PUT | `/admin/sellers/:id/block` | Admin | Block seller |
| PUT | `/admin/sellers/:id/unblock` | Admin | Unblock seller |
| GET | `/admin/customers` | Admin | Customer list |
| GET | `/admin/users?search=` | Admin | Legacy user list |

## Health

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/health` | `{ status, db }` |

---

## Response Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Validation / business error |
| 401 | Unauthorized (no/invalid JWT) |
| 403 | Forbidden (not admin) |
| 404 | Not found |
| 500 | Server error |
