# SMARTCART AI — Architecture

## System Overview

```
┌─────────────────┐     HTTPS/REST      ┌─────────────────┐     Mongoose     ┌─────────────────┐
│  React Frontend │ ◄─────────────────► │  Express API    │ ◄──────────────► │  MongoDB Atlas  │
│  (Vite + TW)    │     JWT Bearer      │  (Node.js)      │                  │                 │
└─────────────────┘                     └────────┬────────┘                  └─────────────────┘
                                                 │
                                                 ▼
                                        ┌─────────────────┐
                                        │  Razorpay API   │
                                        │  (Test/Live)    │
                                        └─────────────────┘
```

## Layers

| Layer | Technology | Responsibility |
|-------|------------|----------------|
| Presentation | React, React Router, Tailwind | UI, routing, state |
| API Client | Axios + interceptors | HTTP + JWT attachment |
| API Server | Express.js | REST endpoints, middleware |
| Business Logic | Controllers | Auth, products, cart, orders, payments |
| Data | Mongoose models | MongoDB schemas |
| External | Razorpay | Payment gateway |

## Folder Structure

```
Smart cart AI/
├── server.js                 # Entry point
├── config/razorpay.js        # Razorpay instance
├── models/                   # MongoDB schemas
├── controllers/              # Business logic
├── routes/                   # API route definitions
├── middleware/               # auth, admin, errorHandler
├── utils/                    # Razorpay signature helpers
├── scripts/                  # seedProducts, seedAdmin
├── tests/                    # Automated test scripts
├── docs/                     # Documentation
└── frontend/
    └── src/
        ├── pages/            # Route pages
        ├── components/       # Reusable UI
        ├── features/auth/    # Redux auth slice
        └── utils/axios.js    # API client
```

## Database Collections

| Collection | Purpose |
|------------|---------|
| users | Auth, profile, addresses |
| products | Catalog with category ref |
| categories | Product categories |
| carts | One cart per user |
| wishlists | Saved products per user |
| orders | Order items, address, status |
| payments | Razorpay payment records |
| reviews | Product ratings |
| tokenblacklists | Logged-out JWT tokens |

## Relationships

```
User 1──1 Cart
User 1──1 Wishlist
User 1──* Order
User 1──* Payment (via Order)
Order 1──1 Payment
Order *──* Product (embedded items)
Product *──1 Category
Review *──1 User, *──1 Product
```

## Authentication Flow

```
Register → bcrypt hash → User saved → empty Cart + Wishlist created
Login → bcrypt compare → JWT signed (7d) → stored in localStorage
Protected request → Authorization: Bearer token → auth middleware → req.user
Logout → token added to blacklist
Admin route → auth + admin middleware (role === 'admin')
```

## Payment Flow

```
Cart → Checkout (address) → POST /orders (Pending, isPaid=false)
     → POST /payments/create-order → Razorpay order ID saved
     → Razorpay Checkout (or simulate)
     → POST /payments/verify → HMAC signature check
     → ONLY THEN: isPaid=true, status=Confirmed, cart cleared, stock reduced
     → Payment record: status=paid, paymentId, verifiedAt
```

## Admin Flow

```
Admin login (role=admin) → /admin dashboard
GET /admin/stats → product/user/order/revenue counts
GET /admin/users → list + search
Product CRUD via /products (admin middleware)
```
