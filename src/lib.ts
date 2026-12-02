import { createClient } from '@supabase/supabase-js'
export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
export const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const hasSupabase = Boolean(supabaseUrl && supabaseKey)
export const supabase = hasSupabase ? createClient(supabaseUrl!, supabaseKey!) : null
export type Category = { category_id:number; name:string; description?:string|null }
export type Product = { product_id:number; category_id:number; name:string; description:string|null; price:number; size:string|null; color:string|null; stock_qty:number; min_stock:number; image_path:string|null; is_active:boolean; category?:Category }
export type CartLine = { product:Product; quantity:number }
export const money = (n:number) => new Intl.NumberFormat('ar', {maximumFractionDigits:0}).format(n) + ' ج.س'
export const imageFor = (p:Product) => p.image_path || ({
  'ملابس رياضية':'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900',
  'أحذية':'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900',
  'كرات':'https://images.unsplash.com/photo-1614632537423-1e6c2e7e0e5d?w=900',
  'جوائز':'https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?w=900'
}[p.category?.name || ''] || 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=900')
export const demoProducts:Product[] = [
 {product_id:1,category_id:1,name:'قميص الأداء — Pro Elite',description:'قماش تقني خفيف بتهوية عالية وقصة رياضية مريحة.',price:28500,size:'M / L / XL',color:'أسود',stock_qty:18,min_stock:5,image_path:'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900',is_active:true,category:{category_id:1,name:'ملابس رياضية'}},
 {product_id:2,category_id:1,name:'طقم تدريب أساسي',description:'طقم متكامل للتدريب اليومي بحرية حركة.',price:42000,size:'S / M / L / XL',color:'أبيض',stock_qty:12,min_stock:5,image_path:'https://images.unsplash.com/photo-1506629905607-d9c297d3d7c7?w=900',is_active:true,category:{category_id:1,name:'ملابس رياضية'}},
 {product_id:3,category_id:2,name:'Velocity Runner 02',description:'حذاء جري بتوسيد مرن وثبات ممتاز.',price:68500,size:'40–45',color:'أحمر / أسود',stock_qty:9,min_stock:4,image_path:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900',is_active:true,category:{category_id:2,name:'أحذية'}},
 {product_id:4,category_id:2,name:'Court Pro Sneaker',description:'مصمم للحركة السريعة داخل الملعب.',price:73500,size:'40–45',color:'أبيض',stock_qty:3,min_stock:5,image_path:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900',is_active:true,category:{category_id:2,name:'أحذية'}},
 {product_id:5,category_id:3,name:'كرة قدم Match X',description:'كرة متوازنة للمباريات والتدريبات.',price:35000,size:'مقاس 5',color:'أبيض / أسود',stock_qty:24,min_stock:6,image_path:'https://images.unsplash.com/photo-1614632537423-1e6c2e7e0e5d?w=900',is_active:true,category:{category_id:3,name:'كرات'}},
 {product_id:6,category_id:3,name:'كرة سلة Control',description:'قبضة محسنة وتحكم ثابت في الملعب.',price:39500,size:'مقاس 7',color:'برتقالي',stock_qty:7,min_stock:4,image_path:'https://images.unsplash.com/photo-1519861531473-9200262188bf?w=900',is_active:true,category:{category_id:3,name:'كرات'}},
 {product_id:7,category_id:4,name:'كأس البطولة الذهبي',description:'كأس أنيق مناسب لتكريم الأبطال والفرق.',price:56000,size:'32 سم',color:'ذهبي',stock_qty:5,min_stock:2,image_path:'https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?w=900',is_active:true,category:{category_id:4,name:'جوائز'}},
 {product_id:8,category_id:4,name:'ميدالية التميز',description:'ميدالية معدنية بتشطيب فاخر وشريط قابل للتخصيص.',price:9500,size:'قياسي',color:'ذهبي',stock_qty:42,min_stock:10,image_path:'https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=900',is_active:true,category:{category_id:4,name:'جوائز'}}
]
export const demoCategories:Category[] = [
 {category_id:1,name:'ملابس رياضية'},{category_id:2,name:'أحذية'},{category_id:3,name:'كرات'},{category_id:4,name:'جوائز'}
]
