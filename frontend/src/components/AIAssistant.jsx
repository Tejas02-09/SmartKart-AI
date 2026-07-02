import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import axios from '../utils/axios'
import ProductImage from './ProductImage'

const WELCOME = {
  role: 'assistant',
  content: 'Hi! I\'m SmartCart AI — your full marketplace shopping assistant.\n\nI cover electronics, fashion, home & kitchen, beauty, sports, and grocery across our 800-product catalog. Tell me what you need, e.g. "programming laptop under ₹60,000", "Nike running shoes", "air fryer under ₹5,000", or "Maggi noodles". I remember context and only recommend real products with accurate prices.',
  products: []
}

const SKIP_CHIP = { label: 'Skip', message: 'Show me your best options' }

function formatPrice(n) {
  return `₹${Number(n).toLocaleString('en-IN')}`
}

function detectProductTopic(text, intent) {
  const sub = String(intent?.subcategory || '').toLowerCase()
  if (sub.includes('laptop')) return 'laptop'
  if (sub.includes('smartphone') || sub === 'phones') return 'phone'
  if (sub.includes('television') || sub.includes('tv')) return 'tv'
  if (sub.includes('camera')) return 'camera'
  if (sub.includes('headphone') || sub.includes('earbud')) return 'headphones'

  const t = String(text || '').toLowerCase()
  if (/\b(laptop|notebook|macbook|ultrabook)\b/.test(t)) return 'laptop'
  if (/\b(phone|smartphone|mobile|iphone|android)\b/.test(t)) return 'phone'
  if (/\b(tv|television|smart tv|oled|qled)\b/.test(t)) return 'tv'
  if (/\b(camera|dslr|mirrorless|gopro)\b/.test(t)) return 'camera'
  if (/\b(headphone|headphones|earbud|earbuds|headset|tws)\b/.test(t)) return 'headphones'
  return null
}

function replyAsksBudget(reply) {
  return /\bbudget\b|\bprice range\b|\bhow much\b|\bunder ₹|\b₹\d|\bafford\b|\bworking with\b/i.test(reply || '')
}

function replyAsksUseCase(reply) {
  return /\bmainly use\b|\buse it for\b|\bgaming\b.*\bprogramming\b|\boffice productivity\b|\bstudent\/college\b/i.test(reply || '')
}

function replyAsksBrand(reply) {
  return /\bbrand\b|\bandroid\b|\biphone\b|\bapple or\b|\bsamsung\b.*\boneplus\b/i.test(reply || '')
}

function replyAsksTvSize(reply) {
  return /\binch\b|\bscreen size\b|\bhow big\b|\b\d+\s*"/i.test(reply || '')
}

function replyAsksCameraType(reply) {
  return /\bdslr\b|\bmirrorless\b|\btype of camera\b/i.test(reply || '')
}

function replyAsksHeadphoneType(reply) {
  return /\bwireless\b|\bnoise cancel/i.test(reply || '')
}

function budgetChips(prefix, useCase) {
  const base = useCase ? `${useCase} ${prefix}`.trim() : prefix
  return [
    { label: 'Under ₹50,000', message: `${base} under 50000` },
    { label: 'Under ₹80,000', message: `${base} under 80000` },
    { label: '₹1,00,000+', message: `${base} above 100000` },
    SKIP_CHIP
  ]
}

function laptopUseCaseChips() {
  return [
    { label: 'Gaming', message: 'Gaming laptop' },
    { label: 'Programming', message: 'Programming laptop' },
    { label: 'Office work', message: 'Office laptop' },
    { label: 'Student', message: 'Student laptop' }
  ]
}

function phoneBrandChips() {
  return [
    { label: 'Android', message: 'Android smartphone' },
    { label: 'iPhone', message: 'iPhone' },
    SKIP_CHIP
  ]
}

function phoneBudgetChips() {
  return [
    { label: 'Under ₹15,000', message: 'Budget phone under 15000' },
    { label: 'Under ₹25,000', message: 'Phone under 25000' },
    { label: 'Under ₹50,000', message: 'Phone under 50000' },
    SKIP_CHIP
  ]
}

function tvChips() {
  return [
    { label: '43" or smaller', message: 'TV 43 inch or smaller' },
    { label: '55"', message: '55 inch TV' },
    { label: '65"+', message: '65 inch TV or larger' },
    { label: 'Under ₹50,000', message: 'TV under 50000' }
  ]
}

function cameraTypeChips() {
  return [
    { label: 'DSLR', message: 'DSLR camera' },
    { label: 'Mirrorless', message: 'Mirrorless camera' },
    SKIP_CHIP
  ]
}

function headphoneTypeChips() {
  return [
    { label: 'Wireless', message: 'Wireless headphones' },
    { label: 'Noise Cancelling', message: 'Noise cancelling headphones' },
    SKIP_CHIP
  ]
}

function genericTypeChips() {
  return [
    { label: 'Laptop', message: 'I need a laptop' },
    { label: 'Phone', message: 'I need a smartphone' },
    { label: 'Headphones', message: 'I need headphones' },
    { label: 'TV', message: 'I need a TV' }
  ]
}

/** Contextual chips only when AI needs clarification — ignores backend DEFAULT_SUGGESTIONS. */
function resolveClarificationChips(data, conversationText, lastUserMessage) {
  if (data.products?.length > 0) return []
  if (data.mode === 'greeting' || data.mode === 'off_topic') return []
  if (data.mode !== 'clarification') return []

  const reply = data.reply || ''
  const intent = data.intent || {}
  const topic = detectProductTopic(`${conversationText} ${lastUserMessage}`, intent)
  const useCase = intent.useCase || null

  if (topic === 'laptop') {
    if (!useCase && replyAsksUseCase(reply) && !replyAsksBudget(reply)) {
      return laptopUseCaseChips()
    }
    return budgetChips('laptop', useCase)
  }

  if (topic === 'phone') {
    if (!intent.brand && replyAsksBrand(reply) && !replyAsksBudget(reply)) {
      return phoneBrandChips()
    }
    if (replyAsksBudget(reply) || intent.maxPrice == null) {
      return phoneBudgetChips()
    }
    return phoneBrandChips()
  }

  if (topic === 'tv') {
    if (replyAsksBudget(reply) && !replyAsksTvSize(reply)) {
      return budgetChips('TV', null)
    }
    return tvChips()
  }

  if (topic === 'camera') {
    if (replyAsksCameraType(reply) || !/\bdslr\b|\bmirrorless\b/i.test(conversationText)) {
      return cameraTypeChips()
    }
    return budgetChips('camera', null)
  }

  if (topic === 'headphones') {
    if (replyAsksHeadphoneType(reply) || !/\bwireless\b|\bnoise/i.test(conversationText)) {
      return headphoneTypeChips()
    }
    return budgetChips('headphones', null)
  }

  if (replyAsksBudget(reply)) {
    const hint = topic || 'product'
    return budgetChips(hint, useCase)
  }

  if (!topic) return genericTypeChips()

  return budgetChips(topic, useCase)
}

export default function AIAssistant() {
  const token = useSelector(state => state.auth.token)
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState([WELCOME])
  const [activeSuggestions, setActiveSuggestions] = useState([])
  const [addingId, setAddingId] = useState(null)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
      setTimeout(() => inputRef.current?.focus(), 150)
    }
  }, [open, messages, loading, activeSuggestions])

  const sendMessage = async (text) => {
    const trimmed = String(text || '').trim()
    if (!trimmed || loading) return

    setActiveSuggestions([])

    const userMsg = { role: 'user', content: trimmed }
    const history = messages
      .filter(m => m.role === 'user' || m.role === 'assistant')
      .slice(-8)
      .map(m => ({ role: m.role, content: m.content }))

    const priorUserText = messages
      .filter(m => m.role === 'user')
      .map(m => m.content)
      .join(' ')

    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const { data } = await axios.post('/ai/chat', { message: trimmed, history })
      const chips = resolveClarificationChips(
        data,
        `${priorUserText} ${trimmed}`,
        trimmed
      )
      setActiveSuggestions(chips)
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.reply,
        products: data.products || [],
        mode: data.mode,
        intent: data.intent
      }])
    } catch (err) {
      const status = err.response?.status
      const apiMsg = err.response?.data?.message
      let content = apiMsg || 'Sorry, SmartCart assistant is unavailable right now. Please try again.'
      if (!err.response) {
        content = 'Cannot connect to SmartCart. Make sure the backend is running (node server.js on port 5001).'
      } else if (status === 404) {
        content = 'AI service not found — restart the backend: node server.js'
      }
      setActiveSuggestions([])
      setMessages(prev => [...prev, {
        role: 'assistant',
        content,
        products: []
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleChipClick = (chip) => {
    setActiveSuggestions([])
    sendMessage(chip.message)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendMessage(input)
  }

  const handleAddToCart = async (productId) => {
    if (!token) {
      navigate('/login')
      return
    }
    setAddingId(productId)
    setActiveSuggestions([])
    try {
      await axios.post('/cart', { productId, quantity: 1 })
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Added to your cart! You can checkout anytime from the cart icon.',
        products: []
      }])
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: err.response?.data?.message || 'Could not add to cart.',
        products: []
      }])
    } finally {
      setAddingId(null)
    }
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="ai-fab"
          aria-label="Open chat"
          title="Chat"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
        </button>
      )}

      {open && (
        <div className="ai-panel card" role="dialog" aria-label="SmartCart chat">
          <div className="ai-panel-header">
            <div className="flex items-center gap-2.5">
              <div className="ai-avatar" aria-hidden>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
              </div>
              <p className="font-semibold text-sm text-heading">SmartCart</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="ai-close-btn" aria-label="Close">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="ai-messages">
            {messages.map((msg, i) => (
              <div key={i} className={`ai-msg ${msg.role === 'user' ? 'ai-msg-user' : 'ai-msg-bot'}`}>
                {msg.mode && msg.role === 'assistant' && msg.mode !== 'smart' && (
                  <span className="text-[10px] uppercase tracking-wide text-primary-500 dark:text-primary-400 font-semibold mb-1 block">
                    {msg.mode === 'clarification' ? 'Follow-up' : msg.mode === 'off_topic' ? 'Assistant' : msg.mode}
                  </span>
                )}
                <p className="text-sm whitespace-pre-wrap">{msg.content.replace(/\*\*(.*?)\*\*/g, '$1')}</p>

                {msg.products?.length > 0 && (
                  <div className="ai-product-list">
                    {msg.products.map(p => (
                      <div key={p.id} className="ai-product-card">
                        <div className="ai-product-thumb">
                          <ProductImage
                            product={{ _id: p.id, name: p.name, images: p.image ? [p.image] : [] }}
                            showFrame={false}
                            imgClassName="w-14 h-14"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-heading truncate">{p.name}</p>
                          <p className="text-xs text-muted">
                            {p.brand}{p.subcategory ? ` · ${p.subcategory}` : p.category ? ` · ${p.category}` : ''}
                          </p>
                          <p className="text-sm font-bold text-primary-600 dark:text-primary-400 mt-0.5">{p.priceLabel || formatPrice(p.price)}</p>
                          {p.rating > 0 && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                              {'★'.repeat(Math.round(p.rating))} {p.rating.toFixed(1)} ({p.ratingCount?.toLocaleString?.() || 0})
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={addingId === p.id || !p.inStock}
                            onClick={() => handleAddToCart(p.id)}
                            className="ai-add-btn"
                          >
                            {addingId === p.id ? '...' : p.inStock ? 'Add' : 'Out'}
                          </button>
                          <Link to={`/products/${p.id}`} className="ai-view-link">View</Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="ai-msg ai-msg-bot">
                <div className="flex items-center gap-2 text-sm text-muted">
                  <span className="ai-typing"><span /><span /><span /></span>
                  Analyzing your request...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {activeSuggestions.length > 0 && !loading && (
            <div className="ai-suggestions ai-suggestions-bar">
              {activeSuggestions.map(chip => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => handleChipClick(chip)}
                  className="ai-chip"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="ai-input-row">
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="e.g. programming laptop under ₹60000"
              className="ai-input"
              maxLength={500}
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()} className="ai-send-btn">
              Send
            </button>
          </form>
        </div>
      )}
    </>
  )
}
