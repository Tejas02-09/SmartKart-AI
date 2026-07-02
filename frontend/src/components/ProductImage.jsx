import React, { useEffect, useState } from 'react'
import { buildImageFallbackChain, getCategoryTheme } from '../utils/productHelpers'
import ProductPlaceholder from './ProductPlaceholder'

const CATEGORY_BG = {
  Electronics: 'bg-gradient-to-br from-blue-50 via-sky-50 to-indigo-100 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950',
  Fashion: 'bg-gradient-to-br from-rose-50 via-pink-50 to-red-100 dark:from-stone-900 dark:via-stone-900 dark:to-rose-950',
  'Home & Kitchen': 'bg-gradient-to-br from-emerald-50 via-teal-50 to-green-100 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950',
  'Sports & Fitness': 'bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-100 dark:from-stone-900 dark:via-stone-900 dark:to-orange-950',
  'Books & Stationery': 'bg-gradient-to-br from-violet-50 via-purple-50 to-fuchsia-100 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950'
}

export default function ProductImage({
  product,
  alt,
  className = '',
  imgClassName = '',
  showFrame = true,
  frameClassName = '',
  ...props
}) {
  // Policy: never show disk/catalog photos unless API set imageVerified=true (manifest-backed).
  const verified = product?.imageVerified === true
  const chain = verified ? buildImageFallbackChain(product) : []
  const [idx, setIdx] = useState(0)
  const [failed, setFailed] = useState(false)
  const src = chain[idx]
  const cat = getCategoryTheme(product).name || 'Electronics'
  const bg = CATEGORY_BG[cat] || CATEGORY_BG.Electronics
  const sized = Boolean(imgClassName && /\bh-\S|\bw-\S|\bmin-h-|\bmax-h-/.test(imgClassName))

  useEffect(() => {
    setIdx(0)
    setFailed(false)
  }, [product?._id, product?.imgKey, product?.imageVerified])

  if (!verified || failed || !src) {
    return (
      <ProductPlaceholder
        product={product}
        className={className}
        imgClassName={imgClassName}
        showFrame={showFrame}
        frameClassName={frameClassName}
      />
    )
  }

  const handleError = () => {
    if (idx + 1 < chain.length) setIdx(i => i + 1)
    else setFailed(true)
  }

  const imgClasses = sized
    ? `${imgClassName} object-contain drop-shadow-md ${className}`.trim()
    : `w-full h-full object-contain p-2 sm:p-3 drop-shadow-md ${imgClassName} ${className}`.trim()

  const img = (
    <img
      src={src}
      alt={alt || product?.name || 'Product'}
      className={imgClasses}
      onError={handleError}
      loading="lazy"
      {...props}
    />
  )

  if (!showFrame) return img

  const frameClasses = frameClassName || (sized ? imgClassName.split(/\s+/).filter(c => /^[wh](-\S+)?$|^min-h-|^max-h-|^aspect-/.test(c)).join(' ') : 'w-full h-full')

  return (
    <div className={`flex items-center justify-center overflow-hidden ${bg} ${frameClasses || 'w-full h-full'}`}>
      {img}
    </div>
  )
}

export { CATEGORY_BG }
