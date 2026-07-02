const Cart = require('../models/Cart')
const Wishlist = require('../models/Wishlist')

/** Remove cart/wishlist entries pointing at a deleted product */
async function removeProductFromAllCarts(productId) {
  await Cart.updateMany(
    {},
    { $pull: { items: { product: productId } } }
  )
}

async function removeProductFromAllWishlists(productId) {
  await Wishlist.updateMany(
    {},
    { $pull: { items: { product: productId } } }
  )
}

function isPurchasableProduct(product) {
  return product && product.status === 'Approved'
}

/** Drop stale or non-purchasable line items */
async function purgeStaleCartItems(cart) {
  if (!cart?.items?.length) return { cart, removed: 0 }
  const before = cart.items.length
  cart.items = cart.items.filter((i) => i.product != null && isPurchasableProduct(i.product))
  const removed = before - cart.items.length
  if (removed > 0) await cart.save()
  return { cart, removed }
}

async function purgeStaleWishlistItems(wishlist) {
  if (!wishlist?.items?.length) return { wishlist, removed: 0 }
  const before = wishlist.items.length
  wishlist.items = wishlist.items.filter((i) => i.product != null && isPurchasableProduct(i.product))
  const removed = before - wishlist.items.length
  if (removed > 0) await wishlist.save()
  return { wishlist, removed }
}

module.exports = {
  removeProductFromAllCarts,
  removeProductFromAllWishlists,
  purgeStaleCartItems,
  purgeStaleWishlistItems,
  isPurchasableProduct
}
