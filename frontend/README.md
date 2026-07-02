# SmartCart AI - Frontend

This is a React frontend for SmartCart AI. It uses Vite + React + Tailwind + Redux Toolkit.

Setup:

1. cd frontend
2. npm install
3. create an .env file (copy from .env.example in backend)
4. add VITE_API_BASE if backend runs on a different host
5. npm run dev

Notes:
- Razorpay requires keys in backend `.env` (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET).
 - Ensure backend is running on specified `VITE_API_BASE`.

Frontend features implemented:
- Home, Products, Product Details
- Auth (login/register)
- Cart and Checkout with Razorpay integration
- Profile and Orders
- Admin Dashboard (basic)

This is a demo skeleton with Tailwind styling and Framer Motion used for subtle animations.
