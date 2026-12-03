import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowLeft, ArrowUpLeft, Award, Check, ChevronDown, CircleHelp, Dumbbell, Filter, Instagram, Mail, Menu, Minus, Package, Plus, Search, ShieldCheck, ShoppingBag, ShoppingCart, Truck, X, Zap } from 'lucide-react'
import { CartLine, Category, demoCategories, demoProducts, hasSupabase, imageFor, money, Product, supabase } from './lib'

type Page = 'home'|'catalog'|'cart'|'checkout'|'support'|'admin'
const fmt = (n:number)=>money(n)

export default function App(){
 const [page,setPage]=useState<Page>('home')
 const [products,setProducts]=useState<Product[]>(demoProducts)
 const [categories,setCategories]=useState<Category[]>(demoCategories)
 const [cart,setCart]=useState<CartLine[]>(()=>JSON.parse(localStorage.getItem('maraka-cart')||'[]'))
 const [category,setCategory]=useState<number|null>(null)
 const [query,setQuery]=useState('')
 const [selected,setSelected]=useState<Product|null>(null)
 const [mobileMenu,setMobileMenu]=useState(false)
 const [notice,setNotice]=useState('')
 const [ordersCount,setOrdersCount]=useState(0)
 const [adminEmail,setAdminEmail]=useState('')
 const [adminPassword,setAdminPassword]=useState('')
 const [adminLogged,setAdminLogged]=useState(false)
 const [customer,setCustomer]=useState({full_name:'',phone:'',email:'',address:'',notes:'',method:'الدفع عند الاستلام'})
 const [support,setSupport]=useState({full_name:'',phone:'',subject:'منتج',message:''})
 const [busy,setBusy]=useState(false)
 const [adminTab,setAdminTab]=useState<'overview'|'products'|'orders'|'stock'|'inquiries'>('overview')
 const [orders,setOrders]=useState<any[]>([])
 const [inquiries,setInquiries]=useState<any[]>([])
 const [newProduct,setNewProduct]=useState({name:'',category_id:1,price:'',stock_qty:'',description:''})
 const [imageFile,setImageFile]=useState<File|null>(null)
 useEffect(()=>{localStorage.setItem('maraka-cart',JSON.stringify(cart))},[cart])
 useEffect(()=>{(async()=>{
   if(!supabase) return
   const {data,error}=await supabase.from('Product').select('*, category:Category(*)').eq('is_active',true).order('created_at',{ascending:false})
   if (error) {
  console.error('Product loading error:', error.message);
  return;
}
setProducts((data || []) as Product[]);
 })()},[])
 useEffect(() => {
  const loadCategories = async () => {
    if (!supabase) return;

    const { data, error } = await supabase
      .from('Category')
      .select('*')
      .order('display_order');

    if (error) {
      console.error('Category loading error:', error.message);
      return;
    }

    if (data) {
      setCategories(data as Category[]);
    }
  };

  loadCategories();
}, []);
 const cartCount=cart.reduce((n,l)=>n+l.quantity,0)
 const subtotal=cart.reduce((n,l)=>n+l.product.price*l.quantity,0)
 const delivery=cart.length?3000:0
 const filtered=useMemo(()=>products.filter(p=>(!category||p.category_id===category)&&(`${p.name} ${p.description||''}`).toLowerCase().includes(query.toLowerCase())),[products,category,query])
 const ping=(s:string)=>{setNotice(s);setTimeout(()=>setNotice(''),3200)}
 const add=(p:Product)=>{setCart(old=>{const found=old.find(l=>l.product.product_id===p.product_id);if(found)return old.map(l=>l.product.product_id===p.product_id?{...l,quantity:Math.min(l.quantity+1,p.stock_qty)}:l);return [...old,{product:p,quantity:1}]});ping('أُضيف المنتج إلى حقيبتك')}
 const changeQty=(id:number,d:number)=>setCart(old=>old.map(l=>l.product.product_id===id?{...l,quantity:Math.max(1,Math.min(l.quantity+d,l.product.stock_qty))}:l))
 const remove=(id:number)=>setCart(old=>old.filter(l=>l.product.product_id!==id))
 const navigate=(p:Page)=>{setPage(p);setSelected(null);setMobileMenu(false);window.scrollTo({top:0,behavior:'smooth'})}
 
const checkout = async (e: React.FormEvent) => {
  e.preventDefault();

  if (!customer.full_name.trim() || !customer.phone.trim() || !customer.address.trim()) {
    return ping('أكمل الاسم والهاتف وعنوان التوصيل');
  }

  if (!cart.length) {
    return ping('حقيبتك فارغة');
  }

  if (!supabase) {
    return ping('قاعدة البيانات غير متصلة، لا يمكن تسجيل الطلب');
  }

  setBusy(true);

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
    });

    if (error) throw error;

    if (!orderId) {
      throw new Error('لم يرجع النظام رقم الطلب');
    }

    setOrdersCount(count => count + 1);

    const { data: updatedProducts } = await supabase
      .from('Product')
      .select('*, category:Category(*)')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (updatedProducts) {
      setProducts(updatedProducts as Product[]);
    }

    setCart([]);
    ping(`تم تسجيل طلبك بنجاح — رقم الطلب ${orderId}`);
    navigate('home');

  } catch (err: any) {
    ping(err.message || 'تعذر تسجيل الطلب');
  } finally {
    setBusy(false);
  }
};

 const sendInquiry=async(e:React.FormEvent)=>{e.preventDefault();setBusy(true);try{if(supabase){const {error}=await supabase.from('Inquiry').insert({...support,status:'جديد'});if(error)throw error}ping('وصلتنا رسالتك، شكراً لتواصلك');setSupport({full_name:'',phone:'',subject:'منتج',message:''})}catch(err:any){ping(err.message)}finally{setBusy(false)}}
 
const loadAdmin = async () => {
  if (!supabase) {
    ping('اربط قاعدة Supabase أولاً لتفعيل لوحة الإدارة');
    return;
  }

  const { data: authData, error: authError } =
    await supabase.auth.signInWithPassword({
      email: adminEmail,
      password: adminPassword
    });

  if (authError || !authData.user) {
    ping(authError?.message || 'تعذر تسجيل الدخول');
    return;
  }

  const { data: owner, error: ownerError } = await supabase
    .from('Owner')
    .select('owner_id')
    .eq('auth_user_id', authData.user.id)
    .maybeSingle();

  if (ownerError || !owner) {
    await supabase.auth.signOut();
    ping('هذا الحساب غير مسجل كمالك للمتجر');
    return;
  }

  setAdminLogged(true);
  await refreshAdmin();
};

 const refreshAdmin=async()=>{if(!supabase)return;const [o,i]=await Promise.all([supabase.from('Order').select('*, customer:Customer(*)').order('order_date',{ascending:false}).limit(30),supabase.from('Inquiry').select('*').order('created_at',{ascending:false}).limit(30)]);setOrders(o.data||[]);setInquiries(i.data||[])}
 const updateStatus=async(id:number,status:string)=>{if(!supabase)return;const {error}=await supabase.from('Order').update({status}).eq('order_id',id);if(error)ping(error.message);else{ping('تم تحديث حالة الطلب');refreshAdmin()}}
 const createProduct=async(e:React.FormEvent)=>{e.preventDefault();if(!supabase)return;const {error}=await supabase.from('Product').insert({name:newProduct.name,category_id:Number(newProduct.category_id),price:Number(newProduct.price),stock_qty:Number(newProduct.stock_qty),description:newProduct.description,min_stock:5,is_active:true});if(error)ping(error.message);else{ping('تمت إضافة المنتج');setNewProduct({name:'',category_id:1,price:'',stock_qty:'',description:''});const {data}=await supabase.from('Product').select('*, category:Category(*)').eq('is_active',true);if(data)setProducts(data as Product[])}}
 const Header=()=> <header className="header"><button className="brand" onClick={()=>navigate('home')}><span className="brand-mark">M<span>.</span></span><span><b>MARAKA</b><small>SPORTS CULTURE</small></span></button><nav className={mobileMenu?'nav open':'nav'}><button onClick={()=>navigate('home')}>الرئيسية</button><button onClick={()=>navigate('catalog')}>المتجر</button><button onClick={()=>navigate('support')}>خدمة العملاء</button><button onClick={()=>navigate('admin')}>الإدارة</button></nav><div className="header-actions"><button className="icon-btn search-head" onClick={()=>navigate('catalog')} aria-label="بحث"><Search size={19}/></button><button className="cart-btn" onClick={()=>navigate('cart')}><ShoppingBag size={18}/><span>الحقيبة</span><b>{cartCount}</b></button><button className="icon-btn mobile-toggle" onClick={()=>setMobileMenu(!mobileMenu)}><Menu/></button></div></header>
 const Footer=()=> <footer className="footer"><div className="footer-top"><div><div className="brand footer-brand"><span className="brand-mark">M<span>.</span></span><span><b>MARAKA</b><small>SPORTS CULTURE</small></span></div><p>كل ما تحتاجه لتتجاوز حدودك.<br/>معدات رياضية مختارة للأداء الحقيقي.</p></div><div><b>اكتشف</b><button onClick={()=>navigate('catalog')}>جميع المنتجات</button><button onClick={()=>{setCategory(1);navigate('catalog')}}>الملابس الرياضية</button><button onClick={()=>{setCategory(2);navigate('catalog')}}>الأحذية</button></div><div><b>المساعدة</b><button onClick={()=>navigate('support')}>تواصل معنا</button><button onClick={()=>ping('سياسة التوصيل: يتم تأكيد المدة عند التواصل مع العميل')}>سياسة التوصيل</button><button onClick={()=>ping('يمكن طلب الاستبدال عبر خدمة العملاء')}>الاستبدال والإرجاع</button></div><div><b>تابع الحركة</b><p>نحن نؤمن أن الأداء يبدأ من التفاصيل.</p><div className="social"><Instagram/><Mail/></div></div></div><div className="footer-bottom"><span>© 2026 MARAKA. جميع الحقوق محفوظة.</span><span>مصمم للأداء. صُنع للشغف.</span></div></footer>
 const ProductCard=({p}:{p:Product})=><article className="product-card"><button className="product-image" onClick={()=>setSelected(p)}><img src={imageFor(p)} alt={p.name}/><span className="image-tag">MARAKA SELECT</span><span className="quick-view">عرض التفاصيل <ArrowUpLeft size={16}/></span></button><div className="product-info"><div><small>{p.category?.name||'المجموعة'}</small><h3>{p.name}</h3></div><b>{fmt(p.price)}</b></div><div className="product-bottom"><span className={p.stock_qty<=p.min_stock?'low-stock':''}>{p.stock_qty>0?(p.stock_qty<=p.min_stock?'كمية محدودة':'متوفر'): 'نفد المخزون'}</span><button disabled={p.stock_qty<1} onClick={()=>add(p)}><Plus size={16}/> أضف للحقيبة</button></div></article>
 const Detail=()=>selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="detail-modal" onClick={e=>e.stopPropagation()}><button className="close-btn" onClick={()=>setSelected(null)}><X/></button><img src={imageFor(selected)} /><div><small className="eyebrow">{selected.category?.name}</small><h2>{selected.name}</h2><h3>{fmt(selected.price)}</h3><p>{selected.description}</p><p className="muted">المقاس: {selected.size||'قياسي'} · اللون: {selected.color||'متعدد'}</p><p className="muted">المتاح: {selected.stock_qty}</p><button className="primary-btn" disabled={!selected.stock_qty} onClick={()=>{add(selected);setSelected(null)}}>أضف إلى الحقيبة <ArrowLeft size={17}/></button></div></div></div>
 return <><Header/>
 {page==='home'&&<><main><section className="hero"><div className="hero-image"></div><div className="hero-shade"></div><div className="hero-content"><div className="eyebrow"><span></span> THE NEXT LEVEL OF SPORT</div><h1>تجاوز<br/><em>حدودك.</em></h1><p>معدات رياضية مختارة بعناية، لتمنح شغفك<br/>المساحة التي يستحقها.</p><div className="hero-buttons"><button className="primary-btn" onClick={()=>navigate('catalog')}>اكتشف المجموعة <ArrowLeft size={18}/></button><button className="text-btn" onClick={()=>navigate('support')}>تواصل معنا <ArrowUpLeft size={16}/></button></div><div className="hero-note"><span>01 / 04</span><i></i><span>BUILT FOR THE GAME</span></div></div><div className="hero-vertical">MARAKA · PERFORMANCE · CULTURE</div></section>
 <section className="ticker"><span>MOVE WITH PURPOSE</span><b>✳</b><span>TRAIN HARDER</span><b>✳</b><span>PLAY YOUR GAME</span><b>✳</b><span>MOVE WITH PURPOSE</span></section>
 <section className="section categories-section"><div className="section-heading"><div><small className="eyebrow">CURATED FOR YOUR GAME</small><h2>اختر <em>مجالك.</em></h2></div><button className="under-link" onClick={()=>navigate('catalog')}>كل المنتجات <ArrowLeft size={17}/></button></div><div className="category-grid">{categories.map((c,i)=><button key={c.category_id} className={`category-tile tile-${i+1}`} onClick={()=>{setCategory(c.category_id);navigate('catalog')}}><span>0{i+1}</span><b>{c.name}</b><small>اكتشف المجموعة <ArrowUpLeft size={15}/></small></button>)}</div></section>
 <section className="section featured-section"><div className="section-heading"><div><small className="eyebrow">THE MARAKA EDIT</small><h2>اختيارات <em>الأسبوع.</em></h2></div><button className="under-link" onClick={()=>navigate('catalog')}>تصفح الكل <ArrowLeft size={17}/></button></div><div className="product-grid">{products.slice(0,4).map(p=><ProductCard key={p.product_id} p={p}/>)}</div></section>
 <section className="manifesto"><div className="manifesto-no">M / 001</div><div><small className="eyebrow">MORE THAN EQUIPMENT</small><h2>الأداء ليس<br/><em>صدفة.</em></h2><p>كل تفصيلة تصنع فرقاً. اختر أدواتك، استعد، واصنع لحظتك.</p></div><div className="manifesto-stamp"><Award size={38}/><span>EST. FOR<br/>CHAMPIONS</span></div></section>
 <section className="benefits"><div><Truck/><b>توصيل منظم</b><span>نرتب وصول طلبك بأفضل طريقة</span></div><div><ShieldCheck/><b>اختيارات موثوقة</b><span>منتجات بمواصفات واضحة</span></div><div><Zap/><b>تجربة سهلة</b><span>تسوق سريع وواضح</span></div><div><CircleHelp/><b>نحن معك</b><span>خدمة عملاء لاستفساراتك</span></div></section></main><Footer/></>}
 {page==='catalog'&&<main className="page-wrap"><div className="page-title"><small className="eyebrow">THE COLLECTION / 2026</small><h1>كل ما يلزم <em>للعبتك.</em></h1><p>اكتشف مجموعتنا المختارة من المعدات الرياضية.</p></div><div className="catalog-tools"><div className="search-box"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث عن منتج..."/></div><div className="filter-pills"><button className={!category?'active':''} onClick={()=>setCategory(null)}>الكل</button>{categories.map(c=><button className={category===c.category_id?'active':''} onClick={()=>setCategory(category===c.category_id?null:c.category_id)}>{c.name}</button>)}</div></div><div className="product-grid catalog-grid">{filtered.map(p=><ProductCard key={p.product_id} p={p}/>)}</div>{!filtered.length&&<div className="empty-state">لا توجد منتجات تطابق بحثك.</div>}</main>}
 {page==='cart'&&<main className="page-wrap narrow"><div className="page-title"><small className="eyebrow">YOUR SELECTION</small><h1>حقيبتك <em>الرياضية.</em></h1></div>{!cart.length?<div className="empty-state"><ShoppingBag size={42}/><h3>حقيبتك فارغة حالياً</h3><p>ابدأ باختيار القطع المناسبة لأدائك.</p><button className="primary-btn" onClick={()=>navigate('catalog')}>تصفح المنتجات <ArrowLeft/></button></div>:<div className="cart-layout"><div className="cart-lines">{cart.map(l=><div className="cart-line"><img src={imageFor(l.product)}/><div className="cart-line-info"><small>{l.product.category?.name}</small><b>{l.product.name}</b><span>{fmt(l.product.price)}</span><div className="qty"><button onClick={()=>changeQty(l.product.product_id,-1)}><Minus size={14}/></button><b>{l.quantity}</b><button onClick={()=>changeQty(l.product.product_id,1)}><Plus size={14}/></button></div></div><button className="remove-btn" onClick={()=>remove(l.product.product_id)}><X/></button></div>)}</div><aside className="summary"><h3>ملخص الطلب</h3><div><span>المجموع الفرعي</span><b>{fmt(subtotal)}</b></div><div><span>رسوم التوصيل</span><b>{fmt(delivery)}</b></div><hr/><div className="total"><span>الإجمالي</span><b>{fmt(subtotal+delivery)}</b></div><button className="primary-btn full" onClick={()=>navigate('checkout')}>إتمام الطلب <ArrowLeft/></button><small>يتم تأكيد تفاصيل التوصيل معك.</small></aside></div>}</main>}
 {page==='checkout'&&<main className="page-wrap narrow"><div className="page-title"><small className="eyebrow">ALMOST THERE</small><h1>إتمام <em>الطلب.</em></h1></div><form className="form-card" onSubmit={checkout}><div className="form-grid"><label>الاسم الكامل<input required value={customer.full_name} onChange={e=>setCustomer({...customer,full_name:e.target.value})}/></label><label>رقم الهاتف<input required value={customer.phone} onChange={e=>setCustomer({...customer,phone:e.target.value})}/></label><label>البريد الإلكتروني (اختياري)<input type="email" value={customer.email} onChange={e=>setCustomer({...customer,email:e.target.value})}/></label><label>طريقة الدفع<select value={customer.method} onChange={e=>setCustomer({...customer,method:e.target.value})}><option>الدفع عند الاستلام</option><option>محفظة إلكترونية</option><option>بطاقة ائتمانية</option></select></label><label className="wide">عنوان التوصيل<textarea required value={customer.address} onChange={e=>setCustomer({...customer,address:e.target.value})}/></label><label className="wide">ملاحظات الطلب<textarea value={customer.notes} onChange={e=>setCustomer({...customer,notes:e.target.value})} placeholder="مثلاً: المقاس أو كتابة اسم على الكأس..."/></label></div><div className="checkout-total"><span>الإجمالي شامل التوصيل</span><b>{fmt(subtotal+delivery)}</b></div><button disabled={busy||!cart.length} className="primary-btn full">{busy?'جارٍ تسجيل الطلب...':'تأكيد الطلب'} <ArrowLeft/></button></form></main>}
 {page==='support'&&<main className="page-wrap narrow"><div className="page-title"><small className="eyebrow">WE ARE HERE FOR YOU</small><h1>خلينا <em>نتواصل.</em></h1><p>أرسل استفسارك وسنعود إليك في أقرب فرصة.</p></div><form className="form-card" onSubmit={sendInquiry}><div className="form-grid"><label>الاسم<input required value={support.full_name} onChange={e=>setSupport({...support,full_name:e.target.value})}/></label><label>رقم الهاتف<input required value={support.phone} onChange={e=>setSupport({...support,phone:e.target.value})}/></label><label className="wide">موضوع الاستفسار<select value={support.subject} onChange={e=>setSupport({...support,subject:e.target.value})}><option>منتج</option><option>طلب</option><option>توصيل</option><option>أخرى</option></select></label><label className="wide">رسالتك<textarea required value={support.message} onChange={e=>setSupport({...support,message:e.target.value})}/></label></div><button className="primary-btn full" disabled={busy}>إرسال الرسالة <ArrowLeft/></button></form><div className="faq"><h3>أسئلة متكررة</h3><details><summary>كيف أتابع طلبي؟</summary><p>يمكنك التواصل مع خدمة العملاء برقم الهاتف المستخدم في الطلب.</p></details><details><summary>هل يمكن استبدال المنتج؟</summary><p>أرسل طلبك عبر نموذج خدمة العملاء لتنسيق الاستبدال.</p></details><details><summary>ما طرق الدفع المتاحة؟</summary><p>الدفع عند الاستلام أو الوسائل الإلكترونية التي يعلن عنها المتجر.</p></details></div></main>}
 {page==='admin'&&<main className="page-wrap admin-wrap"><div className="page-title"><small className="eyebrow">MARAKA CONTROL CENTER</small><h1>إدارة <em>المتجر.</em></h1><p>مساحة المالك لإدارة المنتجات والطلبات والمخزون وخدمة العملاء.</p></div>{!adminLogged?<form className="form-card login-card" onSubmit={e=>{e.preventDefault();loadAdmin()}}><div className="login-icon"><ShieldCheck/></div><h2>تسجيل دخول المالك</h2><p>استخدم حساب المالك الذي أنشأته في Supabase Auth.</p><label>البريد الإلكتروني<input type="email" required value={adminEmail} onChange={e=>setAdminEmail(e.target.value)}/></label><label>كلمة المرور<input type="password" required value={adminPassword} onChange={e=>setAdminPassword(e.target.value)}/></label><button className="primary-btn full">دخول لوحة التحكم <ArrowLeft/></button>{!hasSupabase&&<small className="warning">قاعدة البيانات غير مربوطة بعد.</small>}</form>:<div className="admin-panel"><aside className="admin-side"><b>MARAKA / ADMIN</b>{(['overview','products','orders','stock','inquiries'] as const).map((t,i)=><button className={adminTab===t?'active':''} onClick={()=>setAdminTab(t)}>{['نظرة عامة','المنتجات','الطلبات','المخزون','استفسارات العملاء'][i]}</button>)}<button onClick={async()=>{await supabase?.auth.signOut();setAdminLogged(false)}}>تسجيل الخروج</button></aside><div className="admin-content">{adminTab==='overview'&&<><h2>نظرة عامة</h2><div className="stats"><div><Package/><small>المنتجات</small><b>{products.length}</b></div><div><ShoppingCart/><small>طلبات محمّلة</small><b>{orders.length}</b></div><div><Activity/><small>استفسارات</small><b>{inquiries.length}</b></div><div><Filter/><small>مخزون منخفض</small><b>{products.filter(p=>p.stock_qty<=p.min_stock).length}</b></div></div><h3>آخر الطلبات</h3><OrdersTable orders={orders} updateStatus={updateStatus}/></>}{adminTab==='products'&&<><h2>إدارة المنتجات</h2><form className="inline-add" onSubmit={createProduct}><input placeholder="اسم المنتج" required value={newProduct.name} onChange={e=>setNewProduct({...newProduct,name:e.target.value})}/><select value={newProduct.category_id} onChange={e=>setNewProduct({...newProduct,category_id:Number(e.target.value)})}>{categories.map(c=><option value={c.category_id}>{c.name}</option>)}</select><input type="number" placeholder="السعر" required value={newProduct.price} onChange={e=>setNewProduct({...newProduct,price:e.target.value})}/><input type="number" placeholder="الكمية" required value={newProduct.stock_qty} onChange={e=>setNewProduct({...newProduct,stock_qty:e.target.value})}/><input placeholder="الوصف" value={newProduct.description} onChange={e=>setNewProduct({...newProduct,description:e.target.value})}/><label>صورة المنتج<input type="file"accept="image/*"onChange={e=>setImageFile(e.target.files?.[0]||null)}/></label><button className="primary-btn">إضافة المنتج</button></form><div className="admin-table"><table><thead><tr><th>المنتج</th><th>الفئة</th><th>السعر</th><th>المخزون</th></tr></thead><tbody>{products.map(p=><tr><td>{p.name}</td><td>{p.category?.name}</td><td>{fmt(p.price)}</td><td>{p.stock_qty}</td></tr>)}</tbody></table></div></>}{adminTab==='orders'&&<><h2>إدارة الطلبات</h2><OrdersTable orders={orders} updateStatus={updateStatus}/></>}{adminTab==='stock'&&<><h2>إدارة المخزون</h2><div className="admin-table"><table><thead><tr><th>المنتج</th><th>الكمية الحالية</th><th>حد التنبيه</th><th>الحالة</th></tr></thead><tbody>{products.map(p=><tr><td>{p.name}</td><td>{p.stock_qty}</td><td>{p.min_stock}</td><td><span className={p.stock_qty<=p.min_stock?'low-stock':'stock-ok'}>{p.stock_qty<=p.min_stock?'منخفض':'متوفر'}</span></td></tr>)}</tbody></table></div></>}{adminTab==='inquiries'&&<><h2>استفسارات العملاء</h2><div className="admin-table"><table><thead><tr><th>الاسم</th><th>الهاتف</th><th>الموضوع</th><th>الرسالة</th><th>الحالة</th></tr></thead><tbody>{inquiries.map(i=><tr><td>{i.full_name}</td><td>{i.phone}</td><td>{i.subject}</td><td>{i.message}</td><td>{i.status}</td></tr>)}</tbody></table></div></>}</div></div>}</main>}
 {page!=='home'&&<Footer/>}
 {selected&&<Detail/>}{notice&&<div className="toast"><Check size={18}/>{notice}</div>}
 <div className="floating-status"><span className={hasSupabase?'status-dot live':'status-dot'}></span>{hasSupabase?'قاعدة البيانات مربوطة':'وضع المعاينة'}</div>
 </>
}
function OrdersTable({orders,updateStatus}:{orders:any[],updateStatus:(id:number,status:string)=>void}){return <div className="admin-table"><table><thead><tr><th>رقم</th><th>العميل</th><th>التاريخ</th><th>الإجمالي</th><th>الحالة</th><th>تحديث</th></tr></thead><tbody>{orders.map(o=><tr><td>#{o.order_id}</td><td>{o.customer?.full_name||'—'}</td><td>{new Date(o.order_date).toLocaleDateString('ar')}</td><td>{money(Number(o.total_amount))}</td><td>{o.status}</td><td><select value={o.status} onChange={e=>updateStatus(o.order_id,e.target.value)}><option>جديد</option><option>قيد التجهيز</option><option>تم الشحن</option><option>تم التسليم</option><option>ملغي</option></select></td></tr>)}</tbody></table>{!orders.length&&<p className="muted pad">لا توجد طلبات بعد.</p>}</div>}
