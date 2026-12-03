import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowLeft, ArrowUpLeft, Award, Check, CircleHelp, Filter, Instagram, Mail, Menu, MessageCircle, Minus, Package, Plus, Search, ShieldCheck, ShoppingBag, ShoppingCart, Truck, X, Zap } from 'lucide-react'
import { CartLine, Category, demoCategories, demoProducts, hasSupabase, imageFor, money, Product, supabase } from './lib'

type Page = 'home' | 'catalog' | 'cart' | 'checkout' | 'support' | 'admin'
type AdminTab = 'overview' | 'products' | 'orders' | 'stock' | 'inquiries' | 'settings'
type Settings = { delivery_fee: number; whatsapp_number: string; whatsapp_message: string }
type AdminProduct = Product & { is_active?: boolean; image_path?: string | null }

const fmt = (n: number) => money(n)

const DEFAULT_SETTINGS: Settings = {
  delivery_fee: 3000,
  whatsapp_number: '',
  whatsapp_message: 'مرحباً MARAKA، أريد الاستفسار عن منتج'
}

const ORDER_STATUSES = ['جديد', 'قيد التجهيز', 'تم الشحن', 'تم التسليم', 'ملغي']
const INQUIRY_STATUSES = ['جديد', 'قيد المعالجة', 'تم الرد']

const loadCart = (): CartLine[] => {
  try {
    return JSON.parse(localStorage.getItem('maraka-cart') || '[]')
  } catch {
    return []
  }
}

/* ---------- أدوات الصور والواتساب ---------- */

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const IMAGE_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif'
}

const validateImage = (f: File): string | null => {
  if (!IMAGE_EXT[f.type]) return 'نوع الصورة غير مدعوم (JPG أو PNG أو WEBP أو GIF)'
  if (f.size > MAX_IMAGE_BYTES) return 'حجم الصورة أكبر من 5MB'
  return null
}

const storagePathFromUrl = (url?: string | null) => {
  if (!url) return null
  const m = url.match(/\/product-images\/([^?]+)/)
  return m ? decodeURIComponent(m[1]) : null
}

const uploadImage = async (file: File): Promise<string> => {
  if (!supabase) throw new Error('قاعدة البيانات غير متصلة')
  const path = `${crypto.randomUUID()}.${IMAGE_EXT[file.type]}`
  const { error } = await supabase.storage.from('product-images').upload(path, file, {
    contentType: file.type,
    cacheControl: '3600'
  })
  if (error) throw error
  return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
}

const removeImage = async (url?: string | null) => {
  const path = storagePathFromUrl(url)
  if (!path || !supabase) return
  try {
    await supabase.storage.from('product-images').remove([path])
  } catch (err) {
    console.error('Image cleanup failed', err)
  }
}

const waLink = (s: Settings, text?: string) => {
  const n = s.whatsapp_number.replace(/\D/g, '')
  if (!n) return ''
  return `https://wa.me/${n}?text=${encodeURIComponent(text ?? s.whatsapp_message)}`
}

/* ---------- مكونات الواجهة ---------- */

function Header({ navigate, mobileMenu, setMobileMenu, cartCount }: {
  navigate: (p: Page) => void
  mobileMenu: boolean
  setMobileMenu: (v: boolean) => void
  cartCount: number
}) {
  return (
    <header className="header">
      <button className="brand" onClick={() => navigate('home')}>
        <span className="brand-mark">M<span>.</span></span>
        <span><b>MARAKA</b><small>SPORTS CULTURE</small></span>
      </button>
      <nav className={mobileMenu ? 'nav open' : 'nav'}>
        <button onClick={() => navigate('home')}>الرئيسية</button>
        <button onClick={() => navigate('catalog')}>المتجر</button>
        <button onClick={() => navigate('support')}>خدمة العملاء</button>
        <button onClick={() => navigate('admin')}>الإدارة</button>
      </nav>
      <div className="header-actions">
        <button className="icon-btn search-head" onClick={() => navigate('catalog')} aria-label="بحث"><Search size={19} /></button>
        <button className="cart-btn" onClick={() => navigate('cart')}><ShoppingBag size={18} /><span>الحقيبة</span><b>{cartCount}</b></button>
        <button className="icon-btn mobile-toggle" onClick={() => setMobileMenu(!mobileMenu)}><Menu /></button>
      </div>
    </header>
  )
}

function Footer({ navigate, categories, setCategory, ping }: {
  navigate: (p: Page) => void
  categories: Category[]
  setCategory: (id: number | null) => void
  ping: (s: string) => void
}) {
  return (
    <footer className="footer">
      <div className="footer-top">
        <div>
          <div className="brand footer-brand">
            <span className="brand-mark">M<span>.</span></span>
            <span><b>MARAKA</b><small>SPORTS CULTURE</small></span>
          </div>
          <p>كل ما تحتاجه لتتجاوز حدودك.<br />معدات رياضية مختارة للأداء الحقيقي.</p>
        </div>
        <div>
          <b>اكتشف</b>
          <button onClick={() => { setCategory(null); navigate('catalog') }}>جميع المنتجات</button>
          {categories.slice(0, 3).map(c => (
            <button key={c.category_id} onClick={() => { setCategory(c.category_id); navigate('catalog') }}>{c.name}</button>
          ))}
        </div>
        <div>
          <b>المساعدة</b>
          <button onClick={() => navigate('support')}>تواصل معنا</button>
          <button onClick={() => ping('سياسة التوصيل: يتم تأكيد المدة عند التواصل مع العميل')}>سياسة التوصيل</button>
          <button onClick={() => ping('يمكن طلب الاستبدال عبر خدمة العملاء')}>الاستبدال والإرجاع</button>
        </div>
        <div>
          <b>تابع الحركة</b>
          <p>نحن نؤمن أن الأداء يبدأ من التفاصيل.</p>
          <div className="social"><Instagram /><Mail /></div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 MARAKA. جميع الحقوق محفوظة.</span>
        <span>مصمم للأداء. صُنع للشغف.</span>
      </div>
    </footer>
  )
}

function ProductCard({ p, onSelect, onAdd }: {
  p: Product
  onSelect: (p: Product) => void
  onAdd: (p: Product) => void
}) {
  return (
    <article className="product-card">
      <button className="product-image" onClick={() => onSelect(p)}>
        <img src={imageFor(p)} alt={p.name} />
        <span className="image-tag">MARAKA SELECT</span>
        <span className="quick-view">عرض التفاصيل <ArrowUpLeft size={16} /></span>
      </button>
      <div className="product-info">
        <div><small>{p.category?.name || 'المجموعة'}</small><h3>{p.name}</h3></div>
        <b>{fmt(p.price)}</b>
      </div>
      <div className="product-bottom">
        <span className={p.stock_qty <= p.min_stock ? 'low-stock' : ''}>
          {p.stock_qty > 0 ? (p.stock_qty <= p.min_stock ? 'كمية محدودة' : 'متوفر') : 'نفد المخزون'}
        </span>
        <button disabled={p.stock_qty < 1} onClick={() => onAdd(p)}><Plus size={16} /> أضف للحقيبة</button>
      </div>
    </article>
  )
}

function Detail({ selected, onClose, onAdd }: {
  selected: Product
  onClose: () => void
  onAdd: (p: Product) => void
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="detail-modal" onClick={e => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}><X /></button>
        <img src={imageFor(selected)} alt={selected.name} />
        <div>
          <small className="eyebrow">{selected.category?.name}</small>
          <h2>{selected.name}</h2>
          <h3>{fmt(selected.price)}</h3>
          <p>{selected.description}</p>
          <p className="muted">المقاس: {selected.size || 'قياسي'} · اللون: {selected.color || 'متعدد'}</p>
          <p className="muted">المتاح: {selected.stock_qty}</p>
          <button className="primary-btn" disabled={!selected.stock_qty} onClick={() => { onAdd(selected); onClose() }}>
            أضف إلى الحقيبة <ArrowLeft size={17} />
          </button>
        </div>
      </div>
    </div>
  )
}

/* ---------- مكونات لوحة الإدارة ---------- */

function OrdersTable({ orders, updateStatus }: { orders: any[]; updateStatus: (id: number, status: string) => void }) {
  return (
    <div className="admin-table">
      <table>
        <thead>
          <tr><th>رقم</th><th>العميل</th><th>العنوان</th><th>التاريخ</th><th>المنتجات</th><th>الدفع</th><th>الإجمالي</th><th>الحالة</th></tr>
        </thead>
        <tbody>
          {orders.map(o => {
            const payment = Array.isArray(o.payment) ? o.payment[0] : o.payment
            return (
              <tr key={o.order_id}>
                <td>#{o.order_id}</td>
                <td>{o.customer?.full_name || '—'}<br /><small>{o.customer?.phone}</small></td>
                <td>{o.delivery_address}{o.notes ? <><br /><small>ملاحظات: {o.notes}</small></> : null}</td>
                <td>{new Date(o.order_date).toLocaleDateString('ar')}</td>
                <td>{(o.items || []).map((it: any) => <div key={it.item_id}>{it.product?.name || `منتج ${it.product_id}`} × {it.quantity}</div>)}</td>
                <td>{payment?.method || '—'}</td>
                <td>{money(Number(o.total_amount))}</td>
                <td>
                  <select value={o.status} onChange={e => updateStatus(o.order_id, e.target.value)}>
                    {ORDER_STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {!orders.length && <p className="muted pad">لا توجد طلبات بعد.</p>}
    </div>
  )
}

function ProductForm({ product, categories, onClose, onSaved, onError }: {
  product: AdminProduct | null
  categories: Category[]
  onClose: () => void
  onSaved: (msg: string) => void
  onError: (msg: string) => void
}) {
  const [form, setForm] = useState({
    name: product?.name || '',
    category_id: product?.category_id || categories[0]?.category_id || 1,
    price: product ? String(product.price) : '',
    stock_qty: product ? String(product.stock_qty) : '',
    min_stock: product ? String(product.min_stock) : '5',
    size: product?.size || '',
    color: product?.color || '',
    description: product?.description || '',
    is_active: product ? product.is_active !== false : true
  })
  const [file, setFile] = useState<File | null>(null)
  const [objUrl, setObjUrl] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => () => { if (objUrl) URL.revokeObjectURL(objUrl) }, [objUrl])

  const preview = objUrl || (product?.image_path ? imageFor(product) : '')

  const pickFile = (f: File | null) => {
    if (!f) { setFile(null); setObjUrl(''); return }
    const problem = validateImage(f)
    if (problem) { onError(problem); return }
    setFile(f)
    setObjUrl(URL.createObjectURL(f))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) return onError('قاعدة البيانات غير متصلة')

    const price = Number(form.price)
    const stock = Number(form.stock_qty)
    const min = Number(form.min_stock)
    if (!form.name.trim()) return onError('اكتب اسم المنتج')
    if (!(price > 0)) return onError('السعر يجب أن يكون أكبر من صفر')
    if (!Number.isInteger(stock) || stock < 0) return onError('الكمية يجب أن تكون عدداً صحيحاً غير سالب')
    if (!Number.isInteger(min) || min < 0) return onError('حد التنبيه يجب أن يكون عدداً صحيحاً غير سالب')

    setBusy(true)
    let newUrl: string | null = null
    try {
      if (file) newUrl = await uploadImage(file)

      const payload: Record<string, any> = {
        name: form.name.trim(),
        category_id: Number(form.category_id),
        price,
        stock_qty: stock,
        min_stock: min,
        description: form.description.trim() || null,
        size: form.size.trim() || null,
        color: form.color.trim() || null,
        is_active: form.is_active
      }
      if (newUrl) payload.image_path = newUrl

      if (product) {
        const { data, error } = await supabase.from('Product').update(payload).eq('product_id', product.product_id).select('product_id')
        if (error) throw error
        if (!data?.length) throw new Error('لم يتم الحفظ، تحقق من صلاحيات المالك')
        if (newUrl && product.image_path) await removeImage(product.image_path)
        if (stock !== product.stock_qty) {
          await supabase.from('InventoryLog').insert({
            product_id: product.product_id,
            change_qty: stock - product.stock_qty,
            reason: 'تعديل يدوي',
            note: 'تعديل من لوحة الإدارة'
          })
        }
        onSaved('تم تحديث المنتج')
      } else {
        const { data, error } = await supabase.from('Product').insert(payload).select('product_id').single()
        if (error) throw error
        if (data && stock > 0) {
          await supabase.from('InventoryLog').insert({
            product_id: data.product_id,
            change_qty: stock,
            reason: 'إضافة منتج',
            note: 'كمية افتتاحية'
          })
        }
        onSaved('تمت إضافة المنتج بنجاح')
      }
    } catch (err: any) {
      if (newUrl) await removeImage(newUrl)
      onError(err.message || 'تعذر حفظ المنتج')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="form-card edit-modal" onClick={e => e.stopPropagation()} onSubmit={submit}>
        <button type="button" className="close-btn" onClick={onClose}><X /></button>
        <h2>{product ? 'تعديل المنتج' : 'إضافة منتج'}</h2>
        <div className="form-grid">
          <label className="wide">اسم المنتج<input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
          <label>التصنيف
            <select value={form.category_id} onChange={e => setForm({ ...form, category_id: Number(e.target.value) })}>
              {categories.map(c => <option key={c.category_id} value={c.category_id}>{c.name}</option>)}
            </select>
          </label>
          <label>السعر<input type="number" min="1" step="any" required value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} /></label>
          <label>الكمية<input type="number" min="0" step="1" required value={form.stock_qty} onChange={e => setForm({ ...form, stock_qty: e.target.value })} /></label>
          <label>حد التنبيه<input type="number" min="0" step="1" required value={form.min_stock} onChange={e => setForm({ ...form, min_stock: e.target.value })} /></label>
          <label>المقاس<input value={form.size} onChange={e => setForm({ ...form, size: e.target.value })} /></label>
          <label>اللون<input value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} /></label>
          <label className="wide">الوصف<textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
          <label className="wide">صورة المنتج (حتى 5MB)
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e => pickFile(e.target.files?.[0] || null)} />
            {preview && <img className="img-preview" src={preview} alt="معاينة" />}
          </label>
          <label className="wide check-row">
            <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
            ظاهر في المتجر
          </label>
        </div>
        <button className="primary-btn full" disabled={busy}>{busy ? 'جارٍ الحفظ...' : 'حفظ'}</button>
      </form>
    </div>
  )
}

function StockRow({ p, onSaved, onError }: {
  p: AdminProduct
  onSaved: (msg: string) => void
  onError: (msg: string) => void
}) {
  const [qty, setQty] = useState(String(p.stock_qty))
  const [min, setMin] = useState(String(p.min_stock))
  const [busy, setBusy] = useState(false)

  useEffect(() => { setQty(String(p.stock_qty)); setMin(String(p.min_stock)) }, [p.stock_qty, p.min_stock])

  const save = async () => {
    if (!supabase) return onError('قاعدة البيانات غير متصلة')
    const q = Number(qty)
    const m = Number(min)
    if (!Number.isInteger(q) || q < 0) return onError('الكمية يجب أن تكون عدداً صحيحاً غير سالب')
    if (!Number.isInteger(m) || m < 0) return onError('حد التنبيه يجب أن يكون عدداً صحيحاً غير سالب')
    if (q === p.stock_qty && m === p.min_stock) return

    setBusy(true)
    try {
      const { data, error } = await supabase.from('Product').update({ stock_qty: q, min_stock: m }).eq('product_id', p.product_id).select('product_id')
      if (error) throw error
      if (!data?.length) throw new Error('لم يتم الحفظ، تحقق من صلاحيات المالك')
      if (q !== p.stock_qty) {
        await supabase.from('InventoryLog').insert({
          product_id: p.product_id,
          change_qty: q - p.stock_qty,
          reason: 'تعديل يدوي',
          note: 'تعديل المخزون من لوحة الإدارة'
        })
      }
      onSaved('تم تحديث المخزون')
    } catch (err: any) {
      onError(err.message || 'تعذر تحديث المخزون')
    } finally {
      setBusy(false)
    }
  }

  const low = p.stock_qty <= p.min_stock
  return (
    <tr>
      <td>{p.name}</td>
      <td><input className="mini-input" type="number" min="0" step="1" value={qty} onChange={e => setQty(e.target.value)} /></td>
      <td><input className="mini-input" type="number" min="0" step="1" value={min} onChange={e => setMin(e.target.value)} /></td>
      <td><span className={low ? 'low-stock' : 'stock-ok'}>{low ? 'منخفض' : 'متوفر'}</span></td>
      <td><button disabled={busy} onClick={save}>{busy ? '...' : 'حفظ'}</button></td>
    </tr>
  )
}

function InquiryRow({ i, onSaved, onError }: {
  i: any
  onSaved: (msg: string) => void
  onError: (msg: string) => void
}) {
  const [status, setStatus] = useState<string>(i.status)
  const [reply, setReply] = useState<string>(i.reply_text || '')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (!supabase) return onError('قاعدة البيانات غير متصلة')
    setBusy(true)
    try {
      const payload: Record<string, any> = { status, reply_text: reply.trim() || null }
      if (reply.trim() && reply.trim() !== (i.reply_text || '')) payload.replied_at = new Date().toISOString()
      const { data, error } = await supabase.from('Inquiry').update(payload).eq('inquiry_id', i.inquiry_id).select('inquiry_id')
      if (error) throw error
      if (!data?.length) throw new Error('لم يتم الحفظ، تحقق من صلاحيات المالك')
      onSaved('تم حفظ الاستفسار')
    } catch (err: any) {
      onError(err.message || 'تعذر حفظ الاستفسار')
    } finally {
      setBusy(false)
    }
  }

  return (
    <tr>
      <td>{i.full_name}</td>
      <td>{i.phone}</td>
      <td>{i.subject}</td>
      <td>{i.message}</td>
      <td>
        <select value={status} onChange={e => setStatus(e.target.value)}>
          {INQUIRY_STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
      </td>
      <td>
        <textarea className="reply-box" value={reply} onChange={e => setReply(e.target.value)} placeholder="اكتب الرد..." />
        <button disabled={busy} onClick={save}>{busy ? '...' : 'حفظ'}</button>
      </td>
    </tr>
  )
}

function SettingsForm({ settings, onSaved, onError }: {
  settings: Settings
  onSaved: (s: Settings) => void
  onError: (msg: string) => void
}) {
  const [fee, setFee] = useState(String(settings.delivery_fee))
  const [number, setNumber] = useState(settings.whatsapp_number)
  const [message, setMessage] = useState(settings.whatsapp_message)
  const [busy, setBusy] = useState(false)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) return onError('قاعدة البيانات غير متصلة')
    const f = Number(fee)
    const digits = number.replace(/\D/g, '')
    if (!Number.isFinite(f) || f < 0) return onError('رسوم التوصيل يجب أن تكون رقماً غير سالب')
    if (digits && (digits.length < 8 || digits.length > 15)) return onError('رقم واتساب غير صحيح، اكتبه بصيغة دولية بدون +')
    if (!message.trim()) return onError('اكتب رسالة واتساب الافتراضية')

    setBusy(true)
    try {
      const next = { delivery_fee: f, whatsapp_number: digits, whatsapp_message: message.trim() }
      const { data, error } = await supabase
        .from('StoreSettings')
        .update({ ...next, updated_at: new Date().toISOString() })
        .eq('id', true)
        .select('id')
      if (error) throw error
      if (!data?.length) throw new Error('لم يتم الحفظ، تحقق من صلاحيات المالك')
      onSaved(next)
    } catch (err: any) {
      onError(err.message || 'تعذر حفظ الإعدادات')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="form-card" onSubmit={save}>
      <div className="form-grid">
        <label>رسوم التوصيل<input type="number" min="0" step="any" required value={fee} onChange={e => setFee(e.target.value)} /></label>
        <label>رقم واتساب (صيغة دولية بدون +)<input inputMode="numeric" value={number} onChange={e => setNumber(e.target.value)} placeholder="مثال: 249912345678" /></label>
        <label className="wide">رسالة واتساب الافتراضية<textarea required value={message} onChange={e => setMessage(e.target.value)} /></label>
      </div>
      <button className="primary-btn full" disabled={busy}>{busy ? 'جارٍ الحفظ...' : 'حفظ الإعدادات'}</button>
    </form>
  )
}

/* ---------- التطبيق الرئيسي ---------- */

export default function App() {
  const [page, setPage] = useState<Page>('home')
  const [products, setProducts] = useState<Product[]>(hasSupabase ? [] : demoProducts)
  const [categories, setCategories] = useState<Category[]>(hasSupabase ? [] : demoCategories)
  const [loading, setLoading] = useState(hasSupabase)
  const [loadError, setLoadError] = useState('')
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [cart, setCart] = useState<CartLine[]>(loadCart)
  const [category, setCategory] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Product | null>(null)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [notice, setNotice] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [adminLogged, setAdminLogged] = useState(false)
  const [customer, setCustomer] = useState({ full_name: '', phone: '', email: '', address: '', notes: '', method: 'الدفع عند الاستلام' })
  const [support, setSupport] = useState({ full_name: '', phone: '', subject: 'منتج', message: '' })
  const [busy, setBusy] = useState(false)
  const [adminTab, setAdminTab] = useState<AdminTab>('overview')
  const [orders, setOrders] = useState<any[]>([])
  const [inquiries, setInquiries] = useState<any[]>([])
  const [adminProducts, setAdminProducts] = useState<AdminProduct[]>([])
  const [editing, setEditing] = useState<AdminProduct | 'new' | null>(null)

  useEffect(() => {
    localStorage.setItem('maraka-cart', JSON.stringify(cart))
  }, [cart])

  const fetchProducts = async () => {
    if (!supabase) return
    const { data, error } = await supabase
      .from('Product')
      .select('*, category:Category(*)')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
    if (error) {
      console.error('Product loading error:', error.message)
      setLoadError('تعذر تحميل المنتجات من قاعدة البيانات')
    } else {
      setLoadError('')
      setProducts((data || []) as Product[])
    }
    setLoading(false)
  }

  const fetchCategories = async () => {
    if (!supabase) return
    const { data, error } = await supabase.from('Category').select('*').order('display_order')
    if (error) {
      console.error('Category loading error:', error.message)
      setLoadError('تعذر تحميل التصنيفات من قاعدة البيانات')
      return
    }
    setCategories((data || []) as Category[])
  }

  const fetchSettings = async () => {
    if (!supabase) return
    const { data, error } = await supabase
      .from('StoreSettings')
      .select('delivery_fee, whatsapp_number, whatsapp_message')
      .eq('id', true)
      .maybeSingle()
    if (error) {
      console.error('Settings loading error:', error.message)
      return
    }
    if (data) {
      setSettings({
        delivery_fee: Number(data.delivery_fee ?? DEFAULT_SETTINGS.delivery_fee),
        whatsapp_number: data.whatsapp_number || '',
        whatsapp_message: data.whatsapp_message || DEFAULT_SETTINGS.whatsapp_message
      })
    }
  }

  const loadAll = () => {
    setLoading(true)
    setLoadError('')
    fetchProducts()
    fetchCategories()
    fetchSettings()
  }

  useEffect(() => {
    if (hasSupabase) loadAll()
  }, [])

  // مزامنة السلة مع المخزون الحالي (إزالة ما نفد أو تعطّل وتقليل الكميات الزائدة)
  useEffect(() => {
    if (!hasSupabase || loading || loadError) return
    setCart(old => {
      const next = old.flatMap(l => {
        const p = products.find(x => x.product_id === l.product.product_id)
        if (!p || p.stock_qty < 1) return []
        return [{ product: p, quantity: Math.min(l.quantity, p.stock_qty) }]
      })
      return JSON.stringify(next) === JSON.stringify(old) ? old : next
    })
  }, [products, loading, loadError])

  const cartCount = cart.reduce((n, l) => n + l.quantity, 0)
  const subtotal = cart.reduce((n, l) => n + l.product.price * l.quantity, 0)
  const delivery = cart.length ? settings.delivery_fee : 0

  const filtered = useMemo(
    () => products.filter(p =>
      (!category || p.category_id === category) &&
      `${p.name} ${p.description || ''}`.toLowerCase().includes(query.toLowerCase())
    ),
    [products, category, query]
  )

  const ping = (s: string) => {
    setNotice(s)
    setTimeout(() => setNotice(''), 3200)
  }

  const add = (p: Product) => {
    setCart(old => {
      const found = old.find(l => l.product.product_id === p.product_id)
      if (found) {
        return old.map(l =>
          l.product.product_id === p.product_id
            ? { ...l, quantity: Math.min(l.quantity + 1, p.stock_qty) }
            : l
        )
      }
      return [...old, { product: p, quantity: 1 }]
    })
    ping('أُضيف المنتج إلى حقيبتك')
  }

  const changeQty = (id: number, d: number) =>
    setCart(old => old.map(l =>
      l.product.product_id === id
        ? { ...l, quantity: Math.max(1, Math.min(l.quantity + d, l.product.stock_qty)) }
        : l
    ))

  const remove = (id: number) => setCart(old => old.filter(l => l.product.product_id !== id))

  const navigate = (p: Page) => {
    setPage(p)
    setSelected(null)
    setMobileMenu(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const checkout = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!customer.full_name.trim() || !customer.phone.trim() || !customer.address.trim()) {
      return ping('أكمل الاسم والهاتف وعنوان التوصيل')
    }
    if (!/^\+?[0-9\s-]{7,20}$/.test(customer.phone.trim())) {
      return ping('رقم الهاتف غير صحيح')
    }
    if (!cart.length) return ping('حقيبتك فارغة')
    if (!supabase) return ping('قاعدة البيانات غير متصلة، لا يمكن تسجيل الطلب')

    setBusy(true)
    try {
      const { data: orderId, error } = await supabase.rpc('place_order', {
        p_customer: {
          full_name: customer.full_name.trim(),
          phone: customer.phone.trim(),
          email: customer.email.trim() || null,
          address: customer.address.trim()
        },
        p_items: cart.map(line => ({
          product_id: line.product.product_id,
          quantity: line.quantity
        })),
        p_method: customer.method,
        p_notes: customer.notes.trim() || null
      })

      if (error) throw error
      if (!orderId) throw new Error('لم يرجع النظام رقم الطلب')

      await fetchProducts()
      setCart([])
      setCustomer({ full_name: '', phone: '', email: '', address: '', notes: '', method: 'الدفع عند الاستلام' })
      ping(`تم تسجيل طلبك بنجاح — رقم الطلب ${orderId}`)
      navigate('home')
    } catch (err: any) {
      ping(err.message || 'تعذر تسجيل الطلب')
      fetchProducts()
    } finally {
      setBusy(false)
    }
  }

  const sendInquiry = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) return ping('قاعدة البيانات غير متصلة، لم يتم إرسال الرسالة')
    setBusy(true)
    try {
      const { error } = await supabase.from('Inquiry').insert({
        full_name: support.full_name.trim(),
        phone: support.phone.trim(),
        subject: support.subject,
        message: support.message.trim(),
        status: 'جديد'
      })
      if (error) throw error
      ping('وصلتنا رسالتك، شكراً لتواصلك')
      setSupport({ full_name: '', phone: '', subject: 'منتج', message: '' })
    } catch (err: any) {
      ping(err.message || 'تعذر إرسال الرسالة')
    } finally {
      setBusy(false)
    }
  }

  /* ----- الإدارة ----- */

  const refreshAdmin = async () => {
    if (!supabase) return
    const [o, i, p] = await Promise.all([
      supabase
        .from('Order')
        .select('*, customer:Customer(*), payment:Payment(*), items:OrderItem(*, product:Product(name))')
        .order('order_date', { ascending: false })
        .limit(50),
      supabase.from('Inquiry').select('*').order('created_at', { ascending: false }).limit(50),
      supabase.from('Product').select('*, category:Category(*)').order('created_at', { ascending: false })
    ])
    if (o.error) ping(o.error.message)
    if (i.error) ping(i.error.message)
    if (p.error) ping(p.error.message)
    setOrders(o.data || [])
    setInquiries(i.data || [])
    setAdminProducts((p.data || []) as AdminProduct[])
  }

  const verifyOwner = async (userId: string) => {
    if (!supabase) return false
    const { data, error } = await supabase.from('Owner').select('owner_id').eq('auth_user_id', userId).maybeSingle()
    return !error && !!data
  }

  useEffect(() => {
    ;(async () => {
      if (!supabase) return
      const { data } = await supabase.auth.getSession()
      const user = data.session?.user
      if (user && (await verifyOwner(user.id))) {
        setAdminLogged(true)
        await refreshAdmin()
      }
    })()
  }, [])

  const loadAdmin = async () => {
    if (!supabase) {
      ping('اربط قاعدة Supabase أولاً لتفعيل لوحة الإدارة')
      return
    }

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: adminEmail,
      password: adminPassword
    })

    if (authError || !authData.user) {
      ping(authError?.message || 'تعذر تسجيل الدخول')
      return
    }

    if (!(await verifyOwner(authData.user.id))) {
      await supabase.auth.signOut()
      ping('هذا الحساب غير مسجل كمالك للمتجر')
      return
    }

    setAdminPassword('')
    setAdminLogged(true)
    await refreshAdmin()
  }

  const logoutAdmin = async () => {
    await supabase?.auth.signOut()
    setAdminLogged(false)
    setOrders([])
    setInquiries([])
    setAdminProducts([])
  }

  const adminSaved = async (msg: string) => {
    ping(msg)
    setEditing(null)
    await Promise.all([refreshAdmin(), fetchProducts()])
  }

  const adminError = (msg: string) => ping(msg)

  const updateStatus = async (id: number, status: string) => {
    if (!supabase) return
    const { data, error } = await supabase.from('Order').update({ status }).eq('order_id', id).select('order_id')
    if (error) return ping(error.message)
    if (!data?.length) return ping('لم يتم التحديث، تحقق من صلاحيات المالك')
    ping('تم تحديث حالة الطلب')
    refreshAdmin()
  }

  const toggleActive = async (p: AdminProduct) => {
    if (!supabase) return
    const next = p.is_active === false
    const { data, error } = await supabase.from('Product').update({ is_active: next }).eq('product_id', p.product_id).select('product_id')
    if (error) return ping(error.message)
    if (!data?.length) return ping('لم يتم التحديث، تحقق من صلاحيات المالك')
    ping(next ? 'تم تفعيل المنتج' : 'تم تعطيل المنتج')
    await Promise.all([refreshAdmin(), fetchProducts()])
  }

  const adminTabs: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: 'نظرة عامة' },
    { id: 'products', label: 'المنتجات' },
    { id: 'orders', label: 'الطلبات' },
    { id: 'stock', label: 'المخزون' },
    { id: 'inquiries', label: 'استفسارات العملاء' },
    { id: 'settings', label: 'إعدادات المتجر' }
  ]

  const waHref = waLink(settings)

  const renderDataState = () => {
    if (loading) return <div className="empty-state">جارٍ تحميل المنتجات...</div>
    if (loadError) {
      return (
        <div className="empty-state">
          <p>{loadError}</p>
          <button className="primary-btn" onClick={loadAll}>إعادة المحاولة</button>
        </div>
      )
    }
    return null
  }

  return (
    <>
      <Header navigate={navigate} mobileMenu={mobileMenu} setMobileMenu={setMobileMenu} cartCount={cartCount} />

      {page === 'home' && (
        <>
          <main>
            <section className="hero">
              <div className="hero-image"></div>
              <div className="hero-shade"></div>
              <div className="hero-content">
                <div className="eyebrow"><span></span> THE NEXT LEVEL OF SPORT</div>
                <h1>تجاوز<br /><em>حدودك.</em></h1>
                <p>معدات رياضية مختارة بعناية، لتمنح شغفك<br />المساحة التي يستحقها.</p>
                <div className="hero-buttons">
                  <button className="primary-btn" onClick={() => navigate('catalog')}>اكتشف المجموعة <ArrowLeft size={18} /></button>
                  <button className="text-btn" onClick={() => navigate('support')}>تواصل معنا <ArrowUpLeft size={16} /></button>
                </div>
                <div className="hero-note"><span>01 / 04</span><i></i><span>BUILT FOR THE GAME</span></div>
              </div>
              <div className="hero-vertical">MARAKA · PERFORMANCE · CULTURE</div>
            </section>

            <section className="ticker">
              <span>MOVE WITH PURPOSE</span><b>✳</b><span>TRAIN HARDER</span><b>✳</b><span>PLAY YOUR GAME</span><b>✳</b><span>MOVE WITH PURPOSE</span>
            </section>

            {!!categories.length && (
              <section className="section categories-section">
                <div className="section-heading">
                  <div><small className="eyebrow">CURATED FOR YOUR GAME</small><h2>اختر <em>مجالك.</em></h2></div>
                  <button className="under-link" onClick={() => navigate('catalog')}>كل المنتجات <ArrowLeft size={17} /></button>
                </div>
                <div className="category-grid">
                  {categories.map((c, i) => (
                    <button key={c.category_id} className={`category-tile tile-${i + 1}`} onClick={() => { setCategory(c.category_id); navigate('catalog') }}>
                      <span>0{i + 1}</span><b>{c.name}</b><small>اكتشف المجموعة <ArrowUpLeft size={15} /></small>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <section className="section featured-section">
              <div className="section-heading">
                <div><small className="eyebrow">THE MARAKA EDIT</small><h2>اختيارات <em>الأسبوع.</em></h2></div>
                <button className="under-link" onClick={() => navigate('catalog')}>تصفح الكل <ArrowLeft size={17} /></button>
              </div>
              {renderDataState()}
              <div className="product-grid">
                {products.slice(0, 4).map(p => <ProductCard key={p.product_id} p={p} onSelect={setSelected} onAdd={add} />)}
              </div>
              {!loading && !loadError && !products.length && <div className="empty-state">لا توجد منتجات حالياً.</div>}
            </section>

            <section className="manifesto">
              <div className="manifesto-no">M / 001</div>
              <div>
                <small className="eyebrow">MORE THAN EQUIPMENT</small>
                <h2>الأداء ليس<br /><em>صدفة.</em></h2>
                <p>كل تفصيلة تصنع فرقاً. اختر أدواتك، استعد، واصنع لحظتك.</p>
              </div>
              <div className="manifesto-stamp"><Award size={38} /><span>EST. FOR<br />CHAMPIONS</span></div>
            </section>

            <section className="benefits">
              <div><Truck /><b>توصيل منظم</b><span>نرتب وصول طلبك بأفضل طريقة</span></div>
              <div><ShieldCheck /><b>اختيارات موثوقة</b><span>منتجات بمواصفات واضحة</span></div>
              <div><Zap /><b>تجربة سهلة</b><span>تسوق سريع وواضح</span></div>
              <div><CircleHelp /><b>نحن معك</b><span>خدمة عملاء لاستفساراتك</span></div>
            </section>
          </main>
          <Footer navigate={navigate} categories={categories} setCategory={setCategory} ping={ping} />
        </>
      )}

      {page === 'catalog' && (
        <main className="page-wrap">
          <div className="page-title">
            <small className="eyebrow">THE COLLECTION / 2026</small>
            <h1>كل ما يلزم <em>للعبتك.</em></h1>
            <p>اكتشف مجموعتنا المختارة من المعدات الرياضية.</p>
          </div>
          <div className="catalog-tools">
            <div className="search-box">
              <Search />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="ابحث عن منتج..." />
            </div>
            <div className="filter-pills">
              <button className={!category ? 'active' : ''} onClick={() => setCategory(null)}>الكل</button>
              {categories.map(c => (
                <button
                  key={c.category_id}
                  className={category === c.category_id ? 'active' : ''}
                  onClick={() => setCategory(category === c.category_id ? null : c.category_id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          {renderDataState()}
          <div className="product-grid catalog-grid">
            {filtered.map(p => <ProductCard key={p.product_id} p={p} onSelect={setSelected} onAdd={add} />)}
          </div>
          {!loading && !loadError && !filtered.length && <div className="empty-state">لا توجد منتجات تطابق بحثك.</div>}
        </main>
      )}

      {page === 'cart' && (
        <main className="page-wrap narrow">
          <div className="page-title">
            <small className="eyebrow">YOUR SELECTION</small>
            <h1>حقيبتك <em>الرياضية.</em></h1>
          </div>
          {!cart.length ? (
            <div className="empty-state">
              <ShoppingBag size={42} />
              <h3>حقيبتك فارغة حالياً</h3>
              <p>ابدأ باختيار القطع المناسبة لأدائك.</p>
              <button className="primary-btn" onClick={() => navigate('catalog')}>تصفح المنتجات <ArrowLeft /></button>
            </div>
          ) : (
            <div className="cart-layout">
              <div className="cart-lines">
                {cart.map(l => (
                  <div className="cart-line" key={l.product.product_id}>
                    <img src={imageFor(l.product)} alt={l.product.name} />
                    <div className="cart-line-info">
                      <small>{l.product.category?.name}</small>
                      <b>{l.product.name}</b>
                      <span>{fmt(l.product.price)}</span>
                      <div className="qty">
                        <button onClick={() => changeQty(l.product.product_id, -1)}><Minus size={14} /></button>
                        <b>{l.quantity}</b>
                        <button onClick={() => changeQty(l.product.product_id, 1)}><Plus size={14} /></button>
                      </div>
                    </div>
                    <button className="remove-btn" onClick={() => remove(l.product.product_id)}><X /></button>
                  </div>
                ))}
              </div>
              <aside className="summary">
                <h3>ملخص الطلب</h3>
                <div><span>المجموع الفرعي</span><b>{fmt(subtotal)}</b></div>
                <div><span>رسوم التوصيل</span><b>{fmt(delivery)}</b></div>
                <hr />
                <div className="total"><span>الإجمالي</span><b>{fmt(subtotal + delivery)}</b></div>
                <button className="primary-btn full" onClick={() => navigate('checkout')}>إتمام الطلب <ArrowLeft /></button>
                <small>يتم تأكيد الأسعار والمخزون عند تسجيل الطلب.</small>
              </aside>
            </div>
          )}
        </main>
      )}

      {page === 'checkout' && (
        <main className="page-wrap narrow">
          <div className="page-title">
            <small className="eyebrow">ALMOST THERE</small>
            <h1>إتمام <em>الطلب.</em></h1>
          </div>
          <form className="form-card" onSubmit={checkout}>
            <div className="form-grid">
              <label>الاسم الكامل<input required value={customer.full_name} onChange={e => setCustomer({ ...customer, full_name: e.target.value })} /></label>
              <label>رقم الهاتف<input required value={customer.phone} onChange={e => setCustomer({ ...customer, phone: e.target.value })} /></label>
              <label>البريد الإلكتروني (اختياري)<input type="email" value={customer.email} onChange={e => setCustomer({ ...customer, email: e.target.value })} /></label>
              <label>طريقة الدفع
                <select value={customer.method} onChange={e => setCustomer({ ...customer, method: e.target.value })}>
                  <option>الدفع عند الاستلام</option>
                  <option>محفظة إلكترونية</option>
                  <option>بطاقة ائتمانية</option>
                </select>
              </label>
              <label className="wide">عنوان التوصيل<textarea required value={customer.address} onChange={e => setCustomer({ ...customer, address: e.target.value })} /></label>
              <label className="wide">ملاحظات الطلب<textarea value={customer.notes} onChange={e => setCustomer({ ...customer, notes: e.target.value })} placeholder="مثلاً: المقاس أو كتابة اسم على الكأس..." /></label>
            </div>
            <div className="checkout-total"><span>الإجمالي شامل التوصيل</span><b>{fmt(subtotal + delivery)}</b></div>
            <button disabled={busy || !cart.length} className="primary-btn full">{busy ? 'جارٍ تسجيل الطلب...' : 'تأكيد الطلب'} <ArrowLeft /></button>
          </form>
        </main>
      )}

      {page === 'support' && (
        <main className="page-wrap narrow">
          <div className="page-title">
            <small className="eyebrow">WE ARE HERE FOR YOU</small>
            <h1>خلينا <em>نتواصل.</em></h1>
            <p>أرسل استفسارك وسنعود إليك في أقرب فرصة.</p>
          </div>
          {waHref && (
            <a className="primary-btn wa-link" href={waHref} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={18} /> تواصل عبر واتساب
            </a>
          )}
          <form className="form-card" onSubmit={sendInquiry}>
            <div className="form-grid">
              <label>الاسم<input required value={support.full_name} onChange={e => setSupport({ ...support, full_name: e.target.value })} /></label>
              <label>رقم الهاتف<input required value={support.phone} onChange={e => setSupport({ ...support, phone: e.target.value })} /></label>
              <label className="wide">موضوع الاستفسار
                <select value={support.subject} onChange={e => setSupport({ ...support, subject: e.target.value })}>
                  <option>منتج</option>
                  <option>طلب</option>
                  <option>توصيل</option>
                  <option>أخرى</option>
                </select>
              </label>
              <label className="wide">رسالتك<textarea required value={support.message} onChange={e => setSupport({ ...support, message: e.target.value })} /></label>
            </div>
            <button className="primary-btn full" disabled={busy}>إرسال الرسالة <ArrowLeft /></button>
          </form>
          <div className="faq">
            <h3>أسئلة متكررة</h3>
            <details><summary>كيف أتابع طلبي؟</summary><p>يمكنك التواصل مع خدمة العملاء برقم الهاتف المستخدم في الطلب.</p></details>
            <details><summary>هل يمكن استبدال المنتج؟</summary><p>أرسل طلبك عبر نموذج خدمة العملاء لتنسيق الاستبدال.</p></details>
            <details><summary>ما طرق الدفع المتاحة؟</summary><p>الدفع عند الاستلام أو الوسائل الإلكترونية التي يعلن عنها المتجر.</p></details>
          </div>
        </main>
      )}

      {page === 'admin' && (
        <main className="page-wrap admin-wrap">
          <div className="page-title">
            <small className="eyebrow">MARAKA CONTROL CENTER</small>
            <h1>إدارة <em>المتجر.</em></h1>
            <p>مساحة المالك لإدارة المنتجات والطلبات والمخزون وخدمة العملاء.</p>
          </div>

          {!adminLogged ? (
            <form className="form-card login-card" onSubmit={e => { e.preventDefault(); loadAdmin() }}>
              <div className="login-icon"><ShieldCheck /></div>
              <h2>تسجيل دخول المالك</h2>
              <p>استخدم حساب المالك الذي أنشأته في Supabase Auth.</p>
              <label>البريد الإلكتروني<input type="email" required value={adminEmail} onChange={e => setAdminEmail(e.target.value)} /></label>
              <label>كلمة المرور<input type="password" required value={adminPassword} onChange={e => setAdminPassword(e.target.value)} /></label>
              <button className="primary-btn full">دخول لوحة التحكم <ArrowLeft /></button>
              {!hasSupabase && <small className="warning">قاعدة البيانات غير مربوطة بعد.</small>}
            </form>
          ) : (
            <div className="admin-panel">
              <aside className="admin-side">
                <b>MARAKA / ADMIN</b>
                {adminTabs.map(t => (
                  <button key={t.id} className={adminTab === t.id ? 'active' : ''} onClick={() => setAdminTab(t.id)}>{t.label}</button>
                ))}
                <button onClick={logoutAdmin}>تسجيل الخروج</button>
              </aside>

              <div className="admin-content">
                {adminTab === 'overview' && (
                  <>
                    <h2>نظرة عامة</h2>
                    <div className="stats">
                      <div><Package /><small>المنتجات</small><b>{adminProducts.length}</b></div>
                      <div><ShoppingCart /><small>طلبات محمّلة</small><b>{orders.length}</b></div>
                      <div><Activity /><small>استفسارات</small><b>{inquiries.length}</b></div>
                      <div><Filter /><small>مخزون منخفض</small><b>{adminProducts.filter(p => p.stock_qty <= p.min_stock).length}</b></div>
                    </div>
                    <h3>آخر الطلبات</h3>
                    <OrdersTable orders={orders.slice(0, 10)} updateStatus={updateStatus} />
                  </>
                )}

                {adminTab === 'products' && (
                  <>
                    <h2>إدارة المنتجات</h2>
                    <button className="primary-btn" onClick={() => setEditing('new')}><Plus size={16} /> إضافة منتج</button>
                    <div className="admin-table">
                      <table>
                        <thead><tr><th>الصورة</th><th>المنتج</th><th>الفئة</th><th>السعر</th><th>المخزون</th><th>الحالة</th><th>إجراءات</th></tr></thead>
                        <tbody>
                          {adminProducts.map(p => (
                            <tr key={p.product_id}>
                              <td><img className="thumb" src={imageFor(p)} alt={p.name} /></td>
                              <td>{p.name}</td>
                              <td>{p.category?.name}</td>
                              <td>{fmt(p.price)}</td>
                              <td>{p.stock_qty}</td>
                              <td>{p.is_active === false ? 'معطّل' : 'ظاهر'}</td>
                              <td>
                                <div className="row-actions">
                                  <button onClick={() => setEditing(p)}>تعديل</button>
                                  <button onClick={() => toggleActive(p)}>{p.is_active === false ? 'تفعيل' : 'تعطيل'}</button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {!adminProducts.length && <p className="muted pad">لا توجد منتجات بعد.</p>}
                    </div>
                  </>
                )}

                {adminTab === 'orders' && (
                  <>
                    <h2>إدارة الطلبات</h2>
                    <OrdersTable orders={orders} updateStatus={updateStatus} />
                  </>
                )}

                {adminTab === 'stock' && (
                  <>
                    <h2>إدارة المخزون</h2>
                    <div className="admin-table">
                      <table>
                        <thead><tr><th>المنتج</th><th>الكمية الحالية</th><th>حد التنبيه</th><th>الحالة</th><th>حفظ</th></tr></thead>
                        <tbody>
                          {adminProducts.map(p => (
                            <StockRow key={p.product_id} p={p} onSaved={adminSaved} onError={adminError} />
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                {adminTab === 'inquiries' && (
                  <>
                    <h2>استفسارات العملاء</h2>
                    <div className="admin-table">
                      <table>
                        <thead><tr><th>الاسم</th><th>الهاتف</th><th>الموضوع</th><th>الرسالة</th><th>الحالة</th><th>الرد</th></tr></thead>
                        <tbody>
                          {inquiries.map(i => (
                            <InquiryRow key={i.inquiry_id} i={i} onSaved={adminSaved} onError={adminError} />
                          ))}
                        </tbody>
                      </table>
                      {!inquiries.length && <p className="muted pad">لا توجد استفسارات بعد.</p>}
                    </div>
                  </>
                )}

                {adminTab === 'settings' && (
                  <>
                    <h2>إعدادات المتجر</h2>
                    <SettingsForm
                      settings={settings}
                      onSaved={s => { setSettings(s); ping('تم حفظ الإعدادات') }}
                      onError={adminError}
                    />
                  </>
                )}
              </div>
            </div>
          )}
        </main>
      )}

      {page !== 'home' && <Footer navigate={navigate} categories={categories} setCategory={setCategory} ping={ping} />}
      {selected && <Detail selected={selected} onClose={() => setSelected(null)} onAdd={add} />}
      {editing && (
        <ProductForm
          product={editing === 'new' ? null : editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={adminSaved}
          onError={adminError}
        />
      )}
      {waHref && (
        <a className="wa-float" href={waHref} target="_blank" rel="noopener noreferrer" aria-label="واتساب">
          <MessageCircle size={20} /> واتساب
        </a>
      )}
      {notice && <div className="toast"><Check size={18} />{notice}</div>}
      <div className="floating-status">
        <span className={hasSupabase ? 'status-dot live' : 'status-dot'}></span>
        {hasSupabase ? 'قاعدة البيانات مربوطة' : 'وضع المعاينة'}
      </div>
    </>
  )
}
