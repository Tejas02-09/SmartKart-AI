import React from 'react'
import { getCategoryTheme } from '../utils/productHelpers'
import { getSubcategoryIllustration, getBrandAccent } from '../utils/catalogIllustrations'

const CATEGORY_BG = {
  Electronics: 'from-blue-50 via-indigo-50 to-sky-100 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950',
  Fashion: 'from-rose-50 via-pink-50 to-orange-50 dark:from-stone-900 dark:via-stone-900 dark:to-rose-950',
  'Home & Kitchen': 'from-emerald-50 via-teal-50 to-green-50 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950',
  'Sports & Fitness': 'from-orange-50 via-amber-50 to-yellow-50 dark:from-stone-900 dark:via-stone-900 dark:to-orange-950',
  'Books & Stationery': 'from-violet-50 via-purple-50 to-fuchsia-50 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950'
}

export default function ProductPlaceholder({
  product,
  className = '',
  imgClassName = '',
  showFrame = true,
  frameClassName = ''
}) {
  const cat = getCategoryTheme(product).name || 'Electronics'
  const bg = CATEGORY_BG[cat] || CATEGORY_BG.Electronics
  const illustration = getSubcategoryIllustration(product)
  const brandAccent = getBrandAccent(product)
  const sized = Boolean(imgClassName && /\bh-\S|\bw-\S|\bmin-h-|\bmax-h-/.test(imgClassName))
  const frameClasses = frameClassName || (sized
    ? imgClassName.split(/\s+/).filter(c => /^[wh](-\S+)?$|^min-h-|^max-h-|^aspect-/.test(c)).join(' ')
    : 'w-full h-full')

  const inner = (
    <div className={`relative flex h-full w-full flex-col overflow-hidden ${className}`} aria-label={`${product?.name || 'Product'} catalog preview`}>
      <div className={`absolute inset-0 bg-gradient-to-br ${bg}`} />
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/30 blur-2xl dark:bg-white/5" />
      <div className="relative flex flex-1 items-center justify-center p-3 pt-4">
        <img
          src={illustration}
          alt=""
          aria-hidden="true"
          className="max-h-[72%] max-w-[78%] object-contain drop-shadow-sm"
          loading="lazy"
        />
      </div>
      <div className="relative border-t border-white/40 bg-white/75 px-3 py-2 backdrop-blur-sm dark:border-slate-700/60 dark:bg-slate-900/75">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className={`inline-flex max-w-[58%] truncate rounded-full bg-gradient-to-r ${brandAccent} px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm`}>
            {product?.brand || 'SmartCart'}
          </span>
          <span className="truncate text-[10px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {product?.subcategory || cat}
          </span>
        </div>
        <p className="line-clamp-2 text-xs font-semibold leading-snug text-slate-800 dark:text-slate-100">
          {product?.name || 'Product'}
        </p>
      </div>
    </div>
  )

  if (!showFrame) {
    return <div className={sized ? `${imgClassName} overflow-hidden rounded-lg` : 'h-full w-full overflow-hidden rounded-lg'}>{inner}</div>
  }

  return (
    <div className={`overflow-hidden rounded-lg ${frameClasses || 'h-full w-full'}`}>
      {inner}
    </div>
  )
}
