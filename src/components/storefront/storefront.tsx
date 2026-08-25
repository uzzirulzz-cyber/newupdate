'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import {
  ShoppingCart,
  Loader2,
  Plus,
  Minus,
  X,
  CheckCircle2,
  Shield,
  Zap,
  Headphones,
  ArrowRight,
  ChevronDown,
  Flame,
  Crown,
  Star,
  Sparkles,
  TrendingUp,
  Clock,
  Tag,
  Gift,
  Cpu,
  Package,
  Tv,
  Layers,
  ArrowUpRight,
  Globe,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { PremiumNavbar } from './navbar'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import {
  formatPrice,
  type CurrencyCode,
  SUPPORTED_CURRENCIES,
} from '@/lib/currency'

interface StoreProduct {
  id: string
  sku: string
  name: string
  description?: string | null
  category?: string | null
  price: number
  currency: string
  originalPrice?: number | null
  originalCurrency?: string | null
  region?: string | null
  stock: number
  image?: string | null
  tags: string[]
  digital: boolean
}

interface CartItem extends StoreProduct {
  qty: number
}

const CART_STORAGE_KEY = 'pb_cart_v2'
const CURRENCY_STORAGE_KEY = 'pb_currency'

const CATEGORY_META: Record<string, { icon: LucideIcon; accent: string; bg: string; image: string }> = {
  'AI & Productivity': { icon: Sparkles, accent: 'text-blue-400', bg: 'bg-blue-500/10', image: '/assets/images/playbeat/category-ai.png' },
  'Video Editing': { icon: Tv, accent: 'text-purple-400', bg: 'bg-purple-500/10', image: '/assets/images/playbeat/category-software.png' },
  'Email Accounts': { icon: Shield, accent: 'text-emerald-400', bg: 'bg-emerald-500/10', image: '/assets/images/playbeat/category-free-tools.png' },
  'IPTV': { icon: Tv, accent: 'text-red-400', bg: 'bg-red-500/10', image: '/assets/images/playbeat/category-subscriptions.png' },
  'Streaming Accounts': { icon: Play, accent: 'text-red-400', bg: 'bg-red-500/10', image: '/assets/images/playbeat/category-giftcards.png' },
  'Gift Cards': { icon: Gift, accent: 'text-yellow-400', bg: 'bg-yellow-400/10', image: '/assets/images/playbeat/category-giftcards.png' },
  'Smart Projectors': { icon: Tv, accent: 'text-cyan-400', bg: 'bg-cyan-500/10', image: '/assets/images/playbeat/category-projectors.png' },
  // Fallback categories matching the spec
  'Games': { icon: Cpu, accent: 'text-blue-400', bg: 'bg-blue-500/10', image: '/assets/images/playbeat/category-games.png' },
  'Software': { icon: Package, accent: 'text-purple-400', bg: 'bg-purple-500/10', image: '/assets/images/playbeat/category-software.png' },
  'AI Tools': { icon: Sparkles, accent: 'text-blue-400', bg: 'bg-blue-500/10', image: '/assets/images/playbeat/category-ai.png' },
  'Subscriptions': { icon: TrendingUp, accent: 'text-emerald-400', bg: 'bg-emerald-500/10', image: '/assets/images/playbeat/category-subscriptions.png' },
  'Free Tools': { icon: Tag, accent: 'text-cyan-400', bg: 'bg-cyan-500/10', image: '/assets/images/playbeat/category-free-tools.png' },
  'Bundles': { icon: Layers, accent: 'text-yellow-400', bg: 'bg-yellow-400/10', image: '/assets/images/playbeat/category-bundles.png' },
}

function Play(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M8 5v14l11-7z" />
    </svg>
  )
}

// Static premium categories for the landing page (matching the spec)
const LANDING_CATEGORIES = [
  { name: 'Games', desc: 'Game keys & accounts', icon: Cpu, accent: 'text-blue-400', bg: 'bg-blue-500/10', image: '/assets/images/playbeat/category-games.png' },
  { name: 'Software', desc: 'OS & productivity', icon: Package, accent: 'text-purple-400', bg: 'bg-purple-500/10', image: '/assets/images/playbeat/category-software.png' },
  { name: 'AI Tools', desc: 'ChatGPT, Claude & more', icon: Sparkles, accent: 'text-blue-400', bg: 'bg-blue-500/10', image: '/assets/images/playbeat/category-ai.png' },
  { name: 'Subscriptions', desc: 'Streaming & SaaS', icon: TrendingUp, accent: 'text-emerald-400', bg: 'bg-emerald-500/10', image: '/assets/images/playbeat/category-subscriptions.png' },
  { name: 'Gift Cards', desc: 'Digital gift cards', icon: Gift, accent: 'text-yellow-400', bg: 'bg-yellow-400/10', image: '/assets/images/playbeat/category-giftcards.png' },
  { name: 'Smart Projectors', desc: '4K home cinema', icon: Tv, accent: 'text-cyan-400', bg: 'bg-cyan-500/10', image: '/assets/images/playbeat/category-projectors.png' },
  { name: 'Free Tools', desc: 'Free digital utilities', icon: Tag, accent: 'text-cyan-400', bg: 'bg-cyan-500/10', image: '/assets/images/playbeat/category-free-tools.png' },
  { name: 'Bundles', desc: 'Multi-product bundles', icon: Layers, accent: 'text-yellow-400', bg: 'bg-yellow-400/10', image: '/assets/images/playbeat/category-bundles.png' },
]

export function Storefront() {
  const [products, setProducts] = useState<StoreProduct[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [cart, setCart] = useState<CartItem[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [confirmation, setConfirmation] = useState<{ orderNumber: string; total: number } | null>(null)
  const [currency, setCurrency] = useState<CurrencyCode>('PKR')
  const [showAllProducts, setShowAllProducts] = useState(false)
  const [productsError, setProductsError] = useState<string | null>(null)

  useEffect(() => {
    const initialCategory = new URLSearchParams(window.location.search).get('category')
    if (initialCategory) setCategory(initialCategory)
  }, [])

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_STORAGE_KEY) as CurrencyCode | null
      if (saved && SUPPORTED_CURRENCIES.includes(saved)) setCurrency(saved)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, currency)
    } catch {
      // ignore
    }
  }, [currency])

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    setProductsError(null)
    try {
      const params = new URLSearchParams()
      if (category !== 'all') params.set('category', category)
      if (search) params.set('search', search)
      const res = await fetch(`/api/storefront/products?${params}`)
      const data = await res.json()
      if (data?.ok) {
        setProducts(data.data || [])
        setCategories(data.categories || [])
      } else {
        setProductsError(data?.error || 'Unable to load products.')
      }
    } catch {
      setProductsError('Unable to load products. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [category, search])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY)
      if (raw) setCart(JSON.parse(raw))
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
    } catch {
      // ignore
    }
  }, [cart])

  const cartTotalUSD = cart.reduce((s, c) => s + c.price * c.qty, 0)
  const cartCount = cart.reduce((s, c) => s + c.qty, 0)

  function addToCart(p: StoreProduct) {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === p.id)
      if (existing) {
        return prev.map((c) =>
          c.id === p.id ? { ...c, qty: Math.min(c.qty + 1, p.stock) } : c
        )
      }
      return [...prev, { ...p, qty: 1 }]
    })
    toast.success(`${p.name.slice(0, 40)}${p.name.length > 40 ? '...' : ''} added to cart`)
  }

  function updateQty(id: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.id !== id) return c
          const next = Math.max(0, Math.min(c.qty + delta, c.stock))
          return { ...c, qty: next }
        })
        .filter((c) => c.qty > 0)
    )
  }

  function removeItem(id: string) {
    setCart((prev) => prev.filter((c) => c.id !== id))
  }

  async function handleCheckout(name: string, email: string) {
    setSubmitting(true)
    try {
      const res = await fetch('/api/storefront/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: name,
          customerEmail: email || null,
          items: cart.map((c) => ({ productId: c.id, qty: c.qty })),
          paymentMethod: 'Card',
        }),
      })
      const data = await res.json()
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Checkout failed')
      }
      setConfirmation(data.data)
      setCart([])
      setCheckoutOpen(false)
      toast.success('Order placed successfully!')
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Checkout failed'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const displayedProducts = showAllProducts ? products : products.slice(0, 8)

  return (
    <div className="relative min-h-screen bg-[#050608] text-slate-200">
      {/* Background */}
      <div className="pointer-events-none fixed inset-0 opacity-30" style={{ backgroundImage: 'linear-gradient(rgba(96,165,250,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(96,165,250,0.04) 1px, transparent 1px)', backgroundSize: '32px 32px' }} />

      <PremiumNavbar
        cartCount={cartCount}
        onCartClick={() => setCartOpen(true)}
        onSearchChange={setSearch}
      />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/5">
        <div className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-0 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 lg:grid-cols-2 lg:px-6 lg:py-20">
          {/* Left: headline + CTA */}
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300">
              <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-emerald-400" />
              Verified Digital Marketplace · Instant Key Dispatch
            </div>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Your Gateway to{' '}
              <span className="bg-gradient-to-r from-blue-400 via-violet-400 to-blue-300 bg-clip-text text-transparent">
                Worldwide Digital
              </span>{' '}
              Subscriptions
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-slate-400 lg:text-lg">
              Premium digital keys, verified subscriptions, AI tools, IPTV access & gift cards —
              backed by 24/7 automated delivery and buyer protection.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#products"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-violet-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-500/30 transition hover:brightness-110"
              >
                Explore Marketplace
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#categories"
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-3.5 text-sm font-medium text-slate-200 transition hover:bg-white/10"
              >
                Browse Categories
              </a>
            </div>
          </div>

          {/* Right: hero image */}
          <div className="relative">
            <div className="overflow-hidden rounded-3xl border border-white/10 shadow-2xl shadow-blue-500/10">
              <img
                src="/assets/images/playbeat/hero-marketplace.png"
                alt="PlayBeat Digital Marketplace"
                className="h-full w-full object-cover"
              />
            </div>
            {/* Floating stat cards */}
            <div className="absolute -bottom-4 -left-4 hidden rounded-xl border border-white/10 bg-[#0f172a]/90 p-3 backdrop-blur-md sm:block">
              <div className="flex items-center gap-2">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-500/15">
                  <Zap className="h-4 w-4 text-emerald-400" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Instant Delivery</div>
                  <div className="text-[10px] text-slate-400">24/7 automated</div>
                </div>
              </div>
            </div>
            <div className="absolute -top-4 -right-4 hidden rounded-xl border border-white/10 bg-[#0f172a]/90 p-3 backdrop-blur-md sm:block">
              <div className="flex items-center gap-2">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-blue-500/15">
                  <Shield className="h-4 w-4 text-blue-400" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Buyer Protection</div>
                  <div className="text-[10px] text-slate-400">100% secure</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Trust bar */}
        <div className="relative border-t border-white/5 bg-[#070a10]/50">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-6 lg:grid-cols-4 lg:px-6">
            {[
              { icon: Zap, title: 'Instant Delivery', desc: 'Automated 24/7 key dispatch', color: 'text-blue-400' },
              { icon: Shield, title: 'Buyer Protection', desc: 'Verified authentic products', color: 'text-emerald-400' },
              { icon: Globe, title: 'Global Coverage', desc: '200+ countries served', color: 'text-violet-400' },
              { icon: Headphones, title: '24/7 Concierge', desc: 'WhatsApp & Telegram support', color: 'text-cyan-400' },
            ].map((t) => {
              const Icon = t.icon
              return (
                <div key={t.title} className="flex items-center gap-3">
                  <div className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5', t.color)}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">{t.title}</div>
                    <div className="text-[11px] text-slate-400">{t.desc}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 lg:px-6 lg:py-16" id="categories">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
            <Layers className="h-3 w-3" />
            Curated Collections
          </div>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white lg:text-4xl">
            Shop by Category
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Explore our premium digital product collections
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          {LANDING_CATEGORIES.map((cat) => {
            const Icon = cat.icon
            return (
              <a
                key={cat.name}
                href="#products"
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-blue-500/30 hover:bg-white/[0.06]"
              >
                <div className="relative mb-3 aspect-square overflow-hidden rounded-xl">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050608] via-transparent to-transparent" />
                  <div className={cn('absolute bottom-2 left-2 grid h-8 w-8 place-items-center rounded-lg backdrop-blur-md', cat.bg)}>
                    <Icon className={cn('h-4 w-4', cat.accent)} />
                  </div>
                </div>
                <div className="text-sm font-bold text-white">{cat.name}</div>
                <div className="mt-0.5 text-[10px] text-slate-400">{cat.desc}</div>
              </a>
            )
          })}
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 py-12 lg:px-6" id="products">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-bold text-blue-300">
              <Crown className="h-3 w-3" />
              Featured Products
            </div>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white lg:text-3xl">
              Premium Digital Products
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {loading ? 'Loading...' : `${products.length} verified products available`}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid h-64 place-items-center text-sm text-slate-400">
            <Loader2 className="mr-2 h-6 w-6 animate-spin text-blue-400" />
            Loading products...
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="grid h-64 place-items-center text-sm text-slate-400">
            {productsError || 'No products found'}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {displayedProducts.map((p) => {
                const meta = CATEGORY_META[p.category || ''] || { icon: Tag, accent: 'text-slate-400', bg: 'bg-white/5' }
                const Icon = meta.icon
                const showOriginal = p.originalCurrency && p.originalCurrency !== 'USD'
                return (
                  <article
                    key={p.id}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition hover:border-blue-500/30 hover:bg-white/[0.06]"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-slate-800/50 to-slate-900/50">
                      {p.image ? (
                        <img src={p.image} alt={p.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                      ) : (
                        <div className="grid h-full w-full place-items-center">
                          <div className={cn('grid h-16 w-16 place-items-center rounded-2xl', meta.bg)}>
                            <Icon className={cn('h-7 w-7', meta.accent)} />
                          </div>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#050608] via-transparent to-transparent opacity-60" />
                      {p.digital && (
                        <span className="absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300 backdrop-blur-md">
                          <Zap className="h-2.5 w-2.5" />
                          Instant Key
                        </span>
                      )}
                      {p.region && (
                        <span className="absolute bottom-2.5 right-2.5 z-10 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-blue-400 backdrop-blur-md">
                          {p.region}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-3.5">
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <div className={cn('flex items-center gap-1', meta.accent)}>
                          <Icon className="h-2.5 w-2.5" />
                          <span className="uppercase tracking-wider">{p.category || 'Digital'}</span>
                        </div>
                        <div className="flex items-center gap-0.5 text-slate-400">
                          <Star className="h-2.5 w-2.5 fill-yellow-400 text-yellow-400" />
                          <span>Verified catalog</span>
                        </div>
                      </div>
                      <h3 className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-white" title={p.name}>
                        {p.name}
                      </h3>
                      {p.description && (
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-400" title={p.description}>
                          {p.description}
                        </p>
                      )}
                      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-mono">{p.sku}</span>
                        <span className={cn(p.stock > 0 ? 'text-emerald-400' : 'text-red-400')}>
                          {p.stock > 0 ? 'In stock' : 'Sold out'}
                        </span>
                      </div>
                      <div className="mt-3 flex items-end justify-between">
                        <div>
                          <div className="font-mono text-lg font-bold text-white">
                            {formatPrice(p.price, currency)}
                          </div>
                          {showOriginal && (
                            <div className="text-[10px] text-slate-500">
                              Source: {p.originalCurrency} {p.originalPrice?.toLocaleString()}
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => addToCart(p)}
                        disabled={p.stock <= 0}
                        className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-500 to-violet-600 py-2 text-xs font-bold text-white shadow-lg shadow-blue-500/20 transition hover:brightness-110 disabled:opacity-40"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        Add to Cart
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
            {!showAllProducts && products.length > 8 && (
              <div className="mt-8 text-center">
                <button
                  onClick={() => setShowAllProducts(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-6 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/10"
                >
                  View All {products.length} Products
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Smart Projectors Section */}
      <SmartProjectorsSection
        products={products.filter((p) => p.category === 'Smart Projectors')}
        onAddToCart={addToCart}
      />

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 py-12 lg:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-blue-500/10 via-violet-500/5 to-transparent p-8 lg:p-12">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="relative text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-white lg:text-4xl">
              Ready to Get Started?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300">
              Shop verified digital products with fast delivery, trusted support, and a catalog managed by PlayBeat Digital.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#products"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/30 transition hover:brightness-110"
              >
                Browse Products
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="/contact"
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-6 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/10"
              >
                Contact Sales
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-[#030406]">
        <div className="mx-auto max-w-7xl px-4 py-10 lg:px-6">
          <div className="grid gap-8 lg:grid-cols-4">
            <div>
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-white">
                  <img src="/assets/playbeat-logo.png" alt="PlayBeat Digital" className="h-8 w-8 object-contain" />
                </div>
                <div>
                  <div className="flex items-center gap-1">
                    <span className="text-base font-extrabold text-white">PlayBeat</span>
                    <span className="rounded bg-blue-500/20 px-1 text-[10px] font-bold text-blue-400">2</span>
                  </div>
                  <div className="text-[9px] uppercase tracking-[0.2em] text-slate-500">
                    Digital Marketplace
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                Your gateway to worldwide digital subscriptions & products. Premium keys, verified accounts,
                and 24/7 automated delivery with buyer protection.
              </p>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">Legal</div>
              <ul className="mt-3 space-y-2 text-xs text-slate-400">
                <li><Link href="/legal/privacy" className="transition hover:text-blue-400">Privacy Policy</Link></li>
                <li><Link href="/legal/terms" className="transition hover:text-blue-400">Terms &amp; Conditions</Link></li>
                <li><Link href="/legal/refund" className="transition hover:text-blue-400">Return &amp; Refund Policy</Link></li>
                <li><Link href="/legal/shipping" className="transition hover:text-blue-400">Shipping &amp; Delivery</Link></li>
              </ul>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">Support</div>
              <ul className="mt-3 space-y-2 text-xs text-slate-400">
                <li><Link href="/contact" className="transition hover:text-blue-400">Contact Us</Link></li>
                <li><a href="https://wa.me/923341079333" target="_blank" rel="noopener noreferrer" className="transition hover:text-blue-400">WhatsApp Concierge</a></li>
                <li><a href="https://t.me/playbeatdigital" target="_blank" rel="noopener noreferrer" className="transition hover:text-blue-400">Telegram Support</a></li>
                <li><a href="mailto:playbeatdigital@proton.me" className="transition hover:text-blue-400">playbeatdigital@proton.me</a></li>
              </ul>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">Address</div>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                House 334, Street 06, Jinnahabad<br />
                Abbottabad, Khyber Pakhtunkhwa<br />
                Pakistan · Postal Code: 22010
              </p>
              <p className="mt-2 text-xs text-slate-400">
                <span className="text-slate-300">Mobile:</span> 0331-8333368<br />
                <span className="text-slate-300">Landline:</span> 0992-338830
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-white/5 pt-6 text-xs text-slate-500 sm:flex-row">
            <div>
              <span className="font-semibold text-slate-300">PlayBeat Digital Pvt Ltd</span> © 2026 · All rights reserved.
            </div>
            <div className="flex items-center gap-2 text-[10px]">
              <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 font-semibold text-emerald-400">SSL SECURED</span>
              <span className="rounded bg-blue-500/10 px-1.5 py-0.5 font-semibold text-blue-400">VERIFIED</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        onOpenChange={setCartOpen}
        cart={cart}
        currency={currency}
        totalUSD={cartTotalUSD}
        onUpdateQty={updateQty}
        onRemove={removeItem}
        onCheckout={() => { setCartOpen(false); setCheckoutOpen(true) }}
      />

      {/* Checkout */}
      <CheckoutDialog
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        totalUSD={cartTotalUSD}
        currency={currency}
        submitting={submitting}
        onCheckout={handleCheckout}
      />

      {/* Confirmation */}
      <Dialog open={!!confirmation} onOpenChange={(v) => !v && setConfirmation(null)}>
        <DialogContent className="border-emerald-500/30 bg-[#0f172a]/95 text-white backdrop-blur-xl">
          <DialogHeader>
            <div className="mb-2 grid h-14 w-14 place-items-center rounded-full bg-emerald-500/15">
              <CheckCircle2 className="h-7 w-7 text-emerald-400" />
            </div>
            <DialogTitle className="text-xl font-bold">Order Placed!</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-400">
            Your order has been received and is now pending. You&apos;ll receive your digital products via email shortly.
          </p>
          <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Order Number</span>
              <span className="font-mono font-bold text-blue-400">{confirmation?.orderNumber}</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="text-slate-400">Total (USD)</span>
              <span className="font-mono font-bold text-white">$ {confirmation?.total.toLocaleString()}</span>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setConfirmation(null)} className="bg-gradient-to-r from-blue-500 to-violet-600 text-white hover:brightness-110">
              Continue Shopping
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Smart Projectors section — displays real projector products with images
function SmartProjectorsSection({ products, onAddToCart }: { products: StoreProduct[]; onAddToCart: (product: StoreProduct) => void }) {
  const [showAll, setShowAll] = useState(false)
  const display = showAll ? products : products.slice(0, 8)
  if (products.length === 0) return null

  return (
    <section id="projectors" className="mx-auto max-w-7xl px-4 py-12 lg:px-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-bold text-cyan-300">
            <Tv className="h-3 w-3" />
            Flagship Hardware
          </div>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white lg:text-3xl">
            4K Smart Projectors
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {products.length} premium projectors · Magcubic, Zerobyte, XNANO & more
          </p>
        </div>
        {products.length > 8 && (
          <button
            onClick={() => setShowAll((v) => !v)}
            className="hidden items-center gap-1 text-sm font-medium text-cyan-400 transition hover:text-cyan-300 sm:flex"
          >
            {showAll ? 'Show Less' : `View All ${products.length}`}
            <ArrowRight className={cn('h-3.5 w-3.5 transition', showAll && 'rotate-180')} />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {display.map((p) => {
          const showOriginal = p.originalCurrency && p.originalCurrency !== 'USD'
          const isSoldOut = p.stock <= 0
          return (
            <article
              key={p.id}
              className={cn(
                'group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition',
                isSoldOut ? 'opacity-70' : 'hover:border-cyan-500/30 hover:bg-white/[0.06]'
              )}
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-slate-800/50 to-slate-900/50">
                {p.image ? (
                  <img
                    src={p.image}
                    alt={p.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center">
                    <div className="grid h-16 w-16 place-items-center rounded-2xl bg-cyan-500/10">
                      <Tv className="h-7 w-7 text-cyan-400" />
                    </div>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#050608] via-transparent to-transparent opacity-60" />
                <span className="absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-300 backdrop-blur-md">
                  <Tv className="h-2.5 w-2.5" />
                  4K Projector
                </span>
                {isSoldOut && (
                  <span className="absolute right-2.5 top-2.5 z-10 rounded-full bg-red-500/80 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-md">
                    Sold Out
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col p-3.5">
                <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-white" title={p.name}>
                  {p.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-[11px] text-slate-400" title={p.description}>
                  {p.description}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-mono">{p.sku}</span>
                  <span className="text-cyan-400">{p.region}</span>
                </div>
                <div className="mt-3 flex items-end justify-between">
                  <div>
                    <div className="font-mono text-lg font-bold text-white">
                      {formatPrice(p.price, (typeof window !== 'undefined' ? localStorage.getItem('pb_currency') : null) as CurrencyCode || 'PKR')}
                    </div>
                    {showOriginal && (
                      <div className="text-[10px] text-slate-500">
                        Original: {p.originalCurrency} {p.originalPrice?.toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => onAddToCart(p)}
                  disabled={isSoldOut}
                  className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 py-2 text-xs font-bold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  {isSoldOut ? 'Sold Out' : 'Add to Cart'}
                </button>
              </div>
            </article>
          )
        })}
      </div>

      {products.length > 8 && (
        <div className="mt-6 text-center sm:hidden">
          <button
            onClick={() => setShowAll((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200"
          >
            {showAll ? 'Show Less' : `View All ${products.length}`}
            <ArrowRight className={cn('h-4 w-4', showAll && 'rotate-180')} />
          </button>
        </div>
      )}
    </section>
  )
}

function CartDrawer({ open, onOpenChange, cart, currency, totalUSD, onUpdateQty, onRemove, onCheckout }: {
  open: boolean; onOpenChange: (v: boolean) => void; cart: CartItem[]; currency: CurrencyCode
  totalUSD: number; onUpdateQty: (id: string, delta: number) => void; onRemove: (id: string) => void; onCheckout: () => void
}) {
  return (
    <div className={cn('fixed inset-0 z-50 transition', open ? 'pointer-events-auto' : 'pointer-events-none')}>
      <div className={cn('absolute inset-0 bg-black/70 backdrop-blur-sm transition', open ? 'opacity-100' : 'opacity-0')} onClick={() => onOpenChange(false)} />
      <aside className={cn('absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#0a0e1a] transition-transform duration-300', open ? 'translate-x-0' : 'translate-x-full')}>
        <div className="flex items-center justify-between border-b border-white/5 p-4">
          <h3 className="flex items-center gap-2 text-base font-bold text-white">
            <ShoppingCart className="h-5 w-5 text-blue-400" />
            Your Cart ({cart.length})
          </h3>
          <button onClick={() => onOpenChange(false)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-white/5 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="scrollbar-thin flex-1 overflow-y-auto p-4">
          {cart.length === 0 ? (
            <div className="grid h-40 place-items-center text-center text-sm text-slate-400">
              <div>
                <ShoppingCart className="mx-auto h-10 w-10 text-slate-600" />
                <p className="mt-2">Your cart is empty</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((c) => (
                <div key={c.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3">
                  <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-white/5 text-[10px] font-mono font-bold text-slate-300">
                    {c.sku.slice(0, 6)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 text-xs font-medium text-white" title={c.name}>{c.name}</div>
                    <div className="mt-0.5 font-mono text-xs text-blue-400">{formatPrice(c.price, currency)} × {c.qty}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => onUpdateQty(c.id, -1)} className="grid h-7 w-7 place-items-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-mono text-white">{c.qty}</span>
                    <button onClick={() => onUpdateQty(c.id, 1)} className="grid h-7 w-7 place-items-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button onClick={() => onRemove(c.id)} className="grid h-8 w-8 place-items-center rounded-lg text-red-400/70 transition hover:bg-red-500/10 hover:text-red-400">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        {cart.length > 0 && (
          <div className="border-t border-white/5 p-4">
            <div className="mb-3 flex items-center justify-between text-sm">
              <span className="text-slate-400">Total ({currency})</span>
              <span className="font-mono text-xl font-bold text-white">{formatPrice(totalUSD, currency)}</span>
            </div>
            <button onClick={onCheckout} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-violet-600 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition hover:brightness-110">
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  )
}

function CheckoutDialog({ open, onOpenChange, totalUSD, currency, submitting, onCheckout }: {
  open: boolean; onOpenChange: (v: boolean) => void; totalUSD: number; currency: CurrencyCode
  submitting: boolean; onCheckout: (name: string, email: string) => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-white/10 bg-[#0f172a]/95 text-white backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">Checkout</DialogTitle>
        </DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); onCheckout(name, email) }} className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-400">Full Name *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="John Doe"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500/40" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-400">Email (optional)</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500/40" />
            <p className="text-[11px] text-slate-500">We&apos;ll send your digital products to this email.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Total ({currency})</span>
              <span className="font-mono text-lg font-bold text-white">{formatPrice(totalUSD, currency)}</span>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="text-slate-300 hover:bg-white/5 hover:text-white">Cancel</Button>
            <Button type="submit" disabled={submitting} className="gap-2 bg-gradient-to-r from-blue-500 to-violet-600 text-white hover:brightness-110">
              {submitting ? (<><Loader2 className="h-4 w-4 animate-spin" />Processing...</>) : (<>Place Order · {formatPrice(totalUSD, currency)}</>)}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
