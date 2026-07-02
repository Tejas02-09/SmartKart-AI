export const COMING_SOON = '/products/photos/image-coming-soon.svg'

export function getCategoryName(product) {
  return product?.category?.name || product?.category || null
}

export function getCategoryTheme(product) {
  const name = getCategoryName(product)
  return { name, tailwind: {} }
}

/** Primary image — verified only, otherwise honest placeholder */
export function getProductImage(product) {
  if (!product) return COMING_SOON
  if (product.imageVerified && product.productImages?.[0]?.url) {
    return product.productImages[0].url
  }
  if (product.imageVerified && product.images?.[0]) {
    const first = product.images[0]
    return typeof first === 'string' ? first : first.url
  }
  return COMING_SOON
}

export function getProductGallery(product) {
  if (!product?.imageVerified) return []

  if (Array.isArray(product?.productImages) && product.productImages.length) {
    return product.productImages.map((img) => ({
      url: img.url,
      alt: img.alt || product.name,
      type: img.type || 'front'
    }))
  }
  if (Array.isArray(product?.images) && product.images.length) {
    return product.images.map((url, i) => ({
      url: typeof url === 'string' ? url : url?.url,
      alt: `${product?.name || 'Product'} view ${i + 1}`,
      type: ['front', 'rear', 'angle', 'lifestyle', 'detail'][i] || 'detail'
    })).filter((g) => g.url)
  }
  return []
}

export function buildImageFallbackChain(product) {
  if (!product?.imageVerified) return []

  const chain = []
  const add = (url) => { if (url && !chain.includes(url)) chain.push(url) }

  if (Array.isArray(product?.productImages)) {
    product.productImages.forEach((img) => add(typeof img === 'string' ? img : img?.url))
  }
  if (Array.isArray(product?.images)) {
    product.images.forEach((img) => add(typeof img === 'string' ? img : img?.url))
  }

  return chain
}

export function resolveProductImages(product) {
  return [getProductImage(product)]
}

export function extractProducts(data) {
  if (Array.isArray(data)) return data
  return data?.products || data?.results || []
}

export function isComingSoonImage(src) {
  return !src || src.includes('image-coming-soon')
}
