import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'
import AdminLayout from './pages/Admin/AdminLayout'
import AdminDashboard from './pages/Admin/AdminDashboard'
import AdminProducts from './pages/Admin/AdminProducts'
import AdminOrders from './pages/Admin/AdminOrders'
import AdminCoupons from './pages/Admin/AdminCoupons'
import AdminApprovals from './pages/Admin/AdminApprovals'
import AdminSellers from './pages/Admin/AdminSellers'
import AdminUsers from './pages/Admin/AdminUsers'
import SellerRoute from './pages/Seller/SellerRoute'
import SellerLayout from './pages/Seller/SellerLayout'
import SellerDashboard from './pages/Seller/SellerDashboard'
import SellerProducts from './pages/Seller/SellerProducts'
import SellerOrders from './pages/Seller/SellerOrders'
import SellerAnalytics from './pages/Seller/SellerAnalytics'
import SellerNotifications from './pages/Seller/SellerNotifications'
import SellerProfile from './pages/Seller/SellerProfile'
import Home from './pages/Home'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'
import Compare from './pages/Compare'
import Cart from './pages/Cart'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import Wishlist from './pages/Wishlist'
import Checkout from './pages/Checkout'
import PaymentSuccess from './pages/PaymentSuccess'
import PaymentFailed from './pages/PaymentFailed'
import Orders from './pages/Orders'

export default function App() {
  return (
    <Routes>
      {/* Admin routes — separate layout, RBAC protected */}
      <Route path="/admin/*" element={
        <AdminRoute>
          <AdminLayout>
            <Routes>
              <Route index element={<AdminDashboard />} />
              <Route path="approvals" element={<AdminApprovals />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="sellers" element={<AdminSellers />} />
              <Route path="coupons" element={<AdminCoupons />} />
              <Route path="users" element={<AdminUsers />} />
            </Routes>
          </AdminLayout>
        </AdminRoute>
      } />

      {/* Seller marketplace routes */}
      <Route path="/seller/*" element={
        <SellerRoute>
          <SellerLayout>
            <Routes>
              <Route index element={<SellerDashboard />} />
              <Route path="analytics" element={<SellerAnalytics />} />
              <Route path="products" element={<SellerProducts />} />
              <Route path="orders" element={<SellerOrders />} />
              <Route path="profile" element={<SellerProfile />} />
              <Route path="notifications" element={<SellerNotifications />} />
            </Routes>
          </SellerLayout>
        </SellerRoute>
      } />

      {/* Public store routes */}
      <Route path="/*" element={
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:id" element={<ProductDetail />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
            <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
            <Route path="/payment/success" element={<ProtectedRoute><PaymentSuccess /></ProtectedRoute>} />
            <Route path="/payment/failed" element={<ProtectedRoute><PaymentFailed /></ProtectedRoute>} />
            <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
            <Route path="/wishlist" element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          </Routes>
        </Layout>
      } />
    </Routes>
  )
}
