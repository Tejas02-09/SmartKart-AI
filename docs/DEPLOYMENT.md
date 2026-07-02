# SMARTCART AI — Deployment Guide

## Environment Variables

### Backend (Render / Railway)

| Variable | Required | Example |
|----------|----------|---------|
| `PORT` | Auto-set by host | `5001` |
| `MONGO_URI` | Yes | `mongodb+srv://user:pass@cluster.mongodb.net/smartcart` |
| `JWT_SECRET` | Yes | Strong random string (32+ chars) |
| `RAZORPAY_KEY_ID` | Yes (live) | `rzp_test_xxxx` |
| `RAZORPAY_KEY_SECRET` | Yes (live) | Test secret from Razorpay dashboard |
| `RAZORPAY_WEBHOOK_SECRET` | Optional | For webhook verification |
| `RAZORPAY_SIMULATE` | Dev only | `false` in production |
| `NODE_ENV` | Recommended | `production` |

### Frontend (Vercel)

| Variable | Required | Example |
|----------|----------|---------|
| `VITE_API_BASE` | Yes | `https://smartcart-api.onrender.com` |

---

## Backend — Render Deployment

1. Push code to GitHub
2. Create new **Web Service** on [render.com](https://render.com)
3. Connect repo, set:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Root Directory:** `.` (project root)
4. Add environment variables from table above
5. Deploy → copy service URL

### MongoDB Atlas Setup

1. Create free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Database Access → create user
3. Network Access → allow `0.0.0.0/0` (or Render IPs)
4. Connect → copy connection string → set as `MONGO_URI`
5. Run seed: `node scripts/seedProducts.js` and `node scripts/seedAdmin.js`

---

## Frontend — Vercel Deployment

1. Push code to GitHub
2. Import project on [vercel.com](https://vercel.com)
3. Set **Root Directory:** `frontend`
4. Framework: Vite (auto-detected)
5. Environment variable: `VITE_API_BASE=https://your-backend-url`
6. Deploy

### Vercel `vercel.json` (optional)

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

---

## Production Build Steps

```powershell
# Backend — no build step, just install
npm install
node scripts/seedProducts.js
node scripts/seedAdmin.js
node server.js

# Frontend
cd frontend
npm install
npm run build
# Output: frontend/dist/
```

---

## Post-Deploy Checklist

- [ ] `/health` returns `{ status: "ok", db: "connected" }`
- [ ] CORS allows Vercel domain (already open via `cors()`)
- [ ] `RAZORPAY_SIMULATE=false` with real test keys
- [ ] JWT_SECRET is unique and not committed to git
- [ ] MongoDB IP whitelist includes Render/Railway
- [ ] Admin seeded: `admin@smartcart.com`

---

## Railway Alternative

Same as Render:
- New Project → Deploy from GitHub
- Start command: `node server.js`
- Add same env vars
