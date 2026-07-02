import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from '../utils/axios'
import toast from 'react-hot-toast'
import LoadingSpinner from '../components/LoadingSpinner'
import ProductImage from '../components/ProductImage'

const emptyAddress = { line1: '', city: '', state: '', postalCode: '', country: 'India', phone: '' }

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true)
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

export default function Checkout() {
  const navigate = useNavigate()
  const [cart, setCart] = useState([])
  const [address, setAddress] = useState(emptyAddress)
  const [loading, setLoading] = useState(true)
  const [paying, setPaying] = useState(false)
  const [couponCode, setCouponCode] = useState('')
  const [discount, setDiscount] = useState(0)
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [couponLoading, setCouponLoading] = useState(false)

  useEffect(() => {
    axios.get('/cart')
      .then(r => {
        const list = (r.data.cart || []).filter(i => i.product)
        if (r.data.removedUnavailable > 0) {
          toast.error(`${r.data.removedUnavailable} unavailable item(s) were removed from your cart`)
        }
        setCart(list)
      })
      .catch(() => setCart([]))
      .finally(() => setLoading(false))
  }, [])

  const total = cart.reduce((s, i) => s + (i.quantity * (i.product?.price || 0)), 0)
  const payable = Math.max(0, total - discount)

  const applyCoupon = async () => {
    if (!couponCode.trim()) return toast.error('Enter a coupon code')
    setCouponLoading(true)
    try {
      const res = await axios.post('/admin/coupons/validate', { code: couponCode.trim(), subtotal: total })
      setDiscount(res.data.discountAmount)
      setAppliedCoupon(res.data)
      toast.success(`Coupon applied — saved ₹${res.data.discountAmount}`)
    } catch (err) {
      setDiscount(0)
      setAppliedCoupon(null)
      toast.error(err.response?.data?.message || 'Invalid coupon')
    } finally {
      setCouponLoading(false)
    }
  }

  const removeCoupon = () => {
    setCouponCode('')
    setDiscount(0)
    setAppliedCoupon(null)
  }

  const startPayment = async (e) => {
    e.preventDefault()
    if (!cart.length) return toast.error('Cart is empty')
    setPaying(true)

    try {
      const orderRes = await axios.post('/orders', {
        address,
        couponCode: appliedCoupon?.code || couponCode.trim() || undefined
      })
      const order = orderRes.data.order

      const payRes = await axios.post('/payments/create-order', { orderId: order._id })
      const { keyId, razorpayOrderId, amount, orderId, simulate } = payRes.data

      if (simulate) {
        const verify = await axios.post('/payments/verify', {
          orderId,
          razorpay_order_id: razorpayOrderId,
          simulate: true
        })
        toast.success('Test payment successful')
        navigate(`/payment/success?orderId=${orderId}`, { state: { order: verify.data.order } })
        return
      }

      const loaded = await loadRazorpayScript()
      if (!loaded) {
        await axios.post('/payments/failure', { orderId, reason: 'Razorpay script failed to load' })
        toast.error('Could not load payment gateway')
        navigate(`/payment/failed?orderId=${orderId}`)
        return
      }

      const options = {
        key: keyId,
        amount,
        currency: 'INR',
        name: 'SmartCart',
        description: `Order ${orderId}`,
        order_id: razorpayOrderId,
        handler: async (response) => {
          try {
            const verify = await axios.post('/payments/verify', {
              orderId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            })
            toast.success('Payment successful')
            navigate(`/payment/success?orderId=${orderId}`, { state: { order: verify.data.order } })
          } catch {
            toast.error('Payment verification failed')
            navigate(`/payment/failed?orderId=${orderId}`)
          }
        },
        modal: {
          ondismiss: async () => {
            await axios.post('/payments/failure', { orderId, reason: 'Payment cancelled by user' })
            toast.error('Payment cancelled')
            navigate(`/payment/failed?orderId=${orderId}`)
          }
        },
        theme: { color: '#2563eb' }
      }

      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', async (resp) => {
        await axios.post('/payments/failure', {
          orderId,
          reason: resp.error?.description || 'Payment failed'
        })
        navigate(`/payment/failed?orderId=${orderId}`)
      })
      rzp.open()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Checkout failed')
    } finally {
      setPaying(false)
    }
  }

  if (loading) return <LoadingSpinner label="Loading checkout..." />

  if (!cart.length) {
    return (
      <div className="text-center py-16">
        <h1 className="page-title mb-2">Checkout</h1>
        <p className="page-subtitle">Your cart is empty.</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div>
        <h1 className="page-title mb-4">Shipping Address</h1>
        <form onSubmit={startPayment} className="card p-6 space-y-3">
          <input required placeholder="Address line" value={address.line1} onChange={e => setAddress({ ...address, line1: e.target.value })} className="input-field" />
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="City" value={address.city} onChange={e => setAddress({ ...address, city: e.target.value })} className="input-field" />
            <input required placeholder="State" value={address.state} onChange={e => setAddress({ ...address, state: e.target.value })} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Postal code" value={address.postalCode} onChange={e => setAddress({ ...address, postalCode: e.target.value })} className="input-field" />
            <input required placeholder="Phone" value={address.phone} onChange={e => setAddress({ ...address, phone: e.target.value })} className="input-field" />
          </div>
          <button type="submit" disabled={paying} className="btn-primary w-full mt-2">
            {paying ? 'Processing...' : `Pay ₹${payable}`}
          </button>
          <p className="text-xs text-gray-500 dark:text-slate-400 text-center">
            {import.meta.env.VITE_RAZORPAY_SIMULATE !== 'false' ? 'Test mode — no real charge' : 'Secured by Razorpay'}
          </p>
        </form>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-4 dark:text-white">Order Summary</h2>
        <div className="card divide-y divide-gray-100 dark:divide-slate-700">
          {cart.filter(it => it.product).map(it => (
            <div key={it._id || it.product._id} className="flex gap-3 p-4">
              <ProductImage product={it.product} imgClassName="w-16 h-16 object-cover rounded" />
              <div className="flex-1">
                <div className="font-medium text-sm dark:text-slate-100">{it.product.name}</div>
                <div className="text-sm text-gray-500 dark:text-slate-400">Qty: {it.quantity}</div>
              </div>
              <div className="font-semibold dark:text-slate-100">₹{(it.product.price || 0) * it.quantity}</div>
            </div>
          ))}
          {discount > 0 && (
            <div className="p-4 flex justify-between text-sm text-green-600 dark:text-green-400">
              <span>Coupon ({appliedCoupon?.code})</span>
              <span>−₹{discount}</span>
            </div>
          )}
          <div className="p-4 border-t border-gray-100 dark:border-slate-700">
            <div className="flex gap-2 mb-2">
              <input
                value={couponCode}
                onChange={e => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Coupon code"
                className="input-field flex-1 text-sm"
                disabled={!!appliedCoupon}
              />
              {appliedCoupon ? (
                <button type="button" onClick={removeCoupon} className="btn-outline px-3 text-sm">Remove</button>
              ) : (
                <button type="button" onClick={applyCoupon} disabled={couponLoading} className="btn-outline px-3 text-sm whitespace-nowrap">
                  {couponLoading ? '…' : 'Apply'}
                </button>
              )}
            </div>
            <p className="text-xs text-gray-400 dark:text-slate-500">Try SMART10, FLAT200, or WELCOME50</p>
          </div>
          <div className="p-4 flex justify-between text-lg font-bold dark:text-white">
            <span>Total</span>
            <span className="text-primary-600">₹{payable}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
