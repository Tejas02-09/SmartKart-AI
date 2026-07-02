# SMARTCART AI — Interview Preparation

> **Marketplace architecture** (multi-vendor, product approval, RBAC): see [MARKETPLACE_ARCHITECTURE.md](./MARKETPLACE_ARCHITECTURE.md) for diagrams, API contracts, and dedicated interview Q&A.

## Resume Project Description

**SMARTCART AI — Multi-Vendor Marketplace (MERN)**

Developed a production-style marketplace platform using React, Node.js, Express, and MongoDB Atlas with three roles (Customer, Seller, Admin). Implemented JWT authentication with strict role-based access control, seller product submission with admin approval workflow (Pending/Approved/Rejected), and customer-facing catalog filtered to approved products only. Built seller dashboards (inventory, orders, revenue) and admin moderation (approval queue, seller blocking, analytics). Integrated Razorpay payments, cart, wishlist, coupons, and AI shopping assistant. Designed RESTful APIs with Mongoose schemas, bcrypt hashing, and centralized error handling.

---

## Module Explanations (Line-by-Line Concepts)

### `middleware/auth.js`
- Reads `Authorization: Bearer <token>` header
- Checks token blacklist (logout invalidation)
- `jwt.verify()` decodes and validates token
- Attaches `req.user = { id, role }` for downstream controllers

### `controllers/paymentController.js`
- **createPaymentOrder:** Creates Razorpay order, saves `razorpayOrderId` on Order + Payment record
- **verifyPayment:** Verifies HMAC signature → ONLY THEN calls `finalizePaidOrder`
- **paymentFailure:** Records failure without marking order paid
- **Idempotency:** If already paid, returns success without double-processing

### `controllers/orderController.js`
- **createOrder:** Snapshots cart items + prices, validates stock, creates Pending order
- **finalizePaidOrder:** Deducts stock, clears cart, sets `isPaid=true`, `status=Confirmed`

### `frontend/src/utils/axios.js`
- Axios instance with `baseURL` from env
- Request interceptor attaches JWT from localStorage

### `frontend/src/components/ProtectedRoute.jsx`
- Checks token → calls `/auth/profile` → redirects to login if invalid

### `frontend/src/pages/Checkout.jsx`
- Creates order → creates payment → opens Razorpay or simulate mode → verifies on success

---

## 50 CTO / Technical Interview Questions

1. Why MERN stack for this project?
2. How does JWT authentication work in your app?
3. Where is the JWT stored on the frontend? Security implications?
4. How do you handle token expiration?
5. Explain bcrypt and why not plain-text passwords.
6. What is RBAC and how did you implement it?
7. How does your admin middleware work?
8. Explain REST API design in your project.
9. Why separate controllers from routes?
10. How do Mongoose schemas enforce data integrity?
11. Explain the relationship between User, Cart, and Order.
12. Why snapshot product price in orders instead of referencing live price?
13. How do you prevent race conditions on stock deduction?
14. Explain your Razorpay payment flow end-to-end.
15. Why verify payment signature on the backend?
16. What happens if the user refreshes during payment?
17. How do you handle duplicate payment submissions?
18. What is HMAC SHA256 in Razorpay verification?
19. Difference between Razorpay order ID and payment ID?
20. Why use simulate mode for development?
21. How would you switch from test to live Razorpay keys?
22. Explain CORS and why it's needed.
23. How does your search feature work? (`$text` index)
24. How does category filtering work?
25. Why one cart document per user vs embedding in User?
26. How would you scale this to 10,000 concurrent users?
27. What indexing would you add to MongoDB?
28. How do you handle API errors consistently?
29. What is express-validator and where do you use it?
30. How would you add rate limiting?
31. Explain React Router protected routes.
32. Why Redux for auth state?
33. How does Axios interceptor pattern work?
34. What is the virtual DOM advantage in your product listing?
35. How do you handle loading and error states in UI?
36. Explain your folder structure rationale.
37. How would you add unit tests?
38. What is the difference between PUT and PATCH?
39. How do you prevent NoSQL injection?
40. What environment variables must never be committed?
41. How would you deploy backend on Render?
42. How would you deploy frontend on Vercel?
43. How does Vite differ from Create React App?
44. What is Tailwind CSS and why use it?
45. How would you implement order status webhooks from Razorpay?
46. What happens when payment fails mid-checkout?
47. How do you calculate admin revenue accurately?
48. How would you add email notifications on order?
49. What is the biggest security risk in your current code?
50. If you had 2 weeks more, what would you improve first?

---

## 50 Viva Questions (MCA Level)

1. What is SMARTCART AI?
2. Which technologies did you use?
3. What is React?
4. What is JSX?
5. What is a component?
6. What is React Router?
7. What is useState?
8. What is useEffect?
9. What is Axios?
10. What is Express.js?
11. What is middleware?
12. What is MongoDB?
13. What is Mongoose?
14. What is a schema?
15. What is ObjectId?
16. What is population in Mongoose?
17. What is JWT?
18. How is JWT different from session?
19. What is bcrypt?
20. What is REST?
21. What are HTTP methods used in your project?
22. What is status code 401 vs 403?
23. What is CORS?
24. What is .env file?
25. What is Razorpay?
26. Why verify payment on server?
27. What is an order lifecycle in your app?
28. What is a wishlist?
29. How is cart different from wishlist?
30. What is admin dashboard?
31. What is RBAC?
32. What is CRUD?
33. What is a controller?
34. What is a route?
35. What is Tailwind CSS?
36. What is responsive design?
37. What is a toast notification?
38. What is Redux?
39. What is a slice in Redux Toolkit?
40. What is localStorage?
41. What is MongoDB Atlas?
42. What is cloud deployment?
43. What is Vercel?
44. What is Render?
45. What is seed data?
46. What is E2E testing?
47. What is idempotency in payments?
48. What is payment signature?
49. Name your MongoDB collections.
50. Explain the full user journey from register to order.

---

## Sample Viva Answers (Key Questions)

**Q: Explain JWT flow.**  
User logs in → server verifies password → signs JWT with secret → client stores token → every protected request sends `Authorization: Bearer token` → server verifies signature → grants access.

**Q: When does order become Paid?**  
Only after `POST /payments/verify` succeeds with valid Razorpay signature (or simulate mode in dev). Never on order creation.

**Q: Why MongoDB?**  
Flexible schema for e-commerce (products, nested cart items, addresses). Easy cloud hosting via Atlas. JSON-like documents match JavaScript naturally.

**Q: How is admin protected?**  
Two middleware layers: `auth` (valid JWT) → `admin` (role === 'admin'). Frontend `AdminRoute` also checks role.

---

## Demo Script (5 Minutes)

1. Show Home → categories → products
2. Register + login
3. Add to wishlist + cart
4. Checkout → pay (test mode) → success page
5. Show order history
6. Login as admin → dashboard stats
7. Mention: JWT, MongoDB, Razorpay verify, RBAC
