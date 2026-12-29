import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { MarketplaceProductCard } from "@/components/marketplace-product-card";
import { demoCategories } from "@/lib/mock-data";

export const dynamic = "force-dynamic";

const descriptions: Record<string, string> = { grains: "Staples and commodities", seeds: "Seed for every season", fertilizers: "Nutrition for healthy crops", "crop-protection": "Crop health essentials", livestock: "Feeds and animal care", equipment: "Tools for the field" };
type HomeProduct = { id: string; name: string; category: string; unit: string; price: number; image_url: string | null; availability: "AVAILABLE" | "LOW_STOCK" | "UNAVAILABLE" };
const toMarketplaceCard = (product: HomeProduct) => ({ ...product, price: Number(product.price), image: product.image_url || "/white-maize.png", viewHref: `/products/${encodeURIComponent(product.id)}` });

async function homeProducts() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { featured: [], grains: [], error: true };
  try {
    const client = createClient(url, key, { auth: { persistSession: false } });
    const fields = "id,name,category,unit,price,image_url,availability";
    const [featured, grains] = await Promise.all([
      client.from("products").select(fields).eq("is_active", true).order("featured", { ascending: false }).order("created_at", { ascending: false }).limit(4).abortSignal(AbortSignal.timeout(8000)),
      client.from("products").select(fields).eq("is_active", true).eq("category", "Grains & Commodities").order("created_at", { ascending: false }).limit(4).abortSignal(AbortSignal.timeout(8000)),
    ]);
    return { featured: (featured.data ?? []) as HomeProduct[], grains: (grains.data ?? []) as HomeProduct[], error: Boolean(featured.error || grains.error) };
  } catch { return { featured: [], grains: [], error: true }; }
}

export default async function Home() {
  const { featured, grains, error } = await homeProducts();

  return <main className="commerceHome"><section className="commerceHero"><video className="video" autoPlay loop muted playsInline aria-hidden="true"><source src="/hero-page.mp4" type="video/mp4" /></video><div className="veil" /><div className="heroCopy"><p className="eyebrow light">Trimex Marketplace</p><h1>Agriculture.<br />Connected.</h1><p>Buy agricultural inputs and commodities through one connected marketplace built for Africa.</p><form action="/marketplace" className="heroSearch"><input name="search" aria-label="Search marketplace" placeholder="Search products, crops, commodities..." /><button type="submit">Search</button></form><div className="actions"><Link className="button lime" href="/marketplace">Explore marketplace</Link><Link className="lineLink" href="/marketplace/grains">Shop grains</Link></div></div></section>
    <section className="shopSection categoryDiscovery" id="categories"><div className="commerceHeading"><div><p className="eyebrow">Shop by category</p><h2>Find the right products for the work ahead.</h2></div><Link href="/marketplace">View all products</Link></div><div className="categoryPills">{demoCategories.map((category) => <Link href={`/marketplace/${category.slug}`} key={category.id}><span>{category.name}</span><small>{descriptions[category.slug]}</small></Link>)}</div></section>
    <section className="shopSection featured"><div className="commerceHeading"><div><p className="eyebrow">Featured products</p><h2>Ready to source.</h2></div><Link href="/marketplace">Explore marketplace</Link></div>{featured.length ? <div className="productGrid homeProductGrid">{featured.map((product) => <MarketplaceProductCard key={product.id} product={toMarketplaceCard(product)} />)}</div> : <p className="catalogueState">{error ? "Products are temporarily unavailable." : "No featured products are available yet."}</p>}</section>
    <section className="grainFeature"><div><p className="eyebrow light">Grains & commodities</p><h2>Source the commodities that move agriculture.</h2><p>Maize, beans, wheat and more—available for standard purchases or larger procurement requirements.</p><Link className="button lime" href="/marketplace/grains">Shop grains</Link></div>{grains.length ? <div className="productGrid grainProductGrid">{grains.map((product) => <MarketplaceProductCard key={product.id} product={toMarketplaceCard(product)} />)}</div> : <p>{error ? "Products are temporarily unavailable." : "Grain products will appear here when available."}</p>}</section>
    <section className="bulk" id="business"><div><p className="eyebrow">For businesses</p><h2>Buying in bulk?</h2><p>Source larger volumes of maize, wheat, beans and other agricultural commodities through Trimex.</p></div><Link className="button dark" href="/procurement">Request bulk supply</Link></section><section className="how"><p className="eyebrow light">How Trimex works</p><h2>Buy simply. We connect the network.</h2><div><span>01 <b>Discover products</b></span><span>02 <b>Place an order</b></span><span>03 <b>Trimex fulfils</b></span><span>04 <b>Receive delivery</b></span></div></section><section className="shopSection journal"><div className="commerceHeading"><div><p className="eyebrow">Trimex Journal</p><h2>Stories shaping African agriculture.</h2></div><Link href="/blog">Explore Journal</Link></div></section><section className="aboutCta"><p className="eyebrow light">About Trimex</p><h2>Commerce is the front door. A connected agricultural economy is what we&apos;re building.</h2><Link className="button lime" href="/about">Learn about Trimex</Link></section></main>;
}
