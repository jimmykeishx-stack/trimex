"use client";
import Link from "next/link";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { MarketplaceProductCard } from "@/components/marketplace-product-card";
import { supabase } from "@/lib/supabase";

const money = (value: number) => `KES ${value.toLocaleString()}`;
type CatalogueProduct = {
  id: string; name: string; category: string; unit: string; price: number;
  image: string; applicableCrop: string; viewHref: string;
  availability: "AVAILABLE" | "LOW_STOCK" | "UNAVAILABLE";
};
const subscribeToCartSlot = () => () => {};
const getCartSlot = () => document.getElementById("site-cart-slot");
const getServerCartSlot = () => null;

export default function Marketplace() {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [open, setOpen] = useState(false);
  const [complete, setComplete] = useState(false);
  const [activeCategory, setActiveCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<CatalogueProduct[]>([]);
  const [catalogueState, setCatalogueState] = useState<"loading" | "ready" | "error">("loading");
  const cartSlot = useSyncExternalStore(subscribeToCartSlot, getCartSlot, getServerCartSlot);
  useEffect(() => { let active = true; (async () => { try { const { data, error } = await supabase.from("products").select("id,name,category,unit,price,image_url,availability,applicable_crop").eq("is_active", true).order("featured", { ascending: false }).order("created_at", { ascending: false }); if (!active) return; if (error || !data) { setCatalogueState("error"); return; } setProducts(data.map((product) => ({ id: product.id, name: product.name, category: product.category, unit: product.unit, price: Number(product.price), image: product.image_url || "/white-maize.png", applicableCrop: product.applicable_crop || "", viewHref: `/products/${encodeURIComponent(product.id)}`, availability: product.availability as CatalogueProduct["availability"] }))); setCatalogueState("ready"); } catch { if (active) setCatalogueState("error"); } })(); return () => { active = false; }; }, []);
  const categories = Array.from(new Set(products.map((product) => product.category)));
  const filteredProducts = useMemo(() => products.filter((product) => (activeCategory === "all" || product.category === activeCategory) && `${product.name} ${product.category} ${product.applicableCrop}`.toLowerCase().includes(query.toLowerCase())), [activeCategory, products, query]);
  const items = products.filter((product) => cart[product.id]).map((product) => ({ ...product, quantity: cart[product.id] }));
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const add = (id: string) => setCart((old) => ({ ...old, [id]: (old[id] || 0) + 1 }));
  const change = (id: string, delta: number) => setCart((old) => ({ ...old, [id]: Math.max(0, (old[id] || 0) + delta) }));
  const submitOrder = (event: React.FormEvent<HTMLFormElement>) => { event.preventDefault(); const form = new FormData(event.currentTarget); localStorage.setItem("trimex-demo-order", JSON.stringify({ number: `TMX-${Math.floor(1000 + Math.random() * 9000)}`, items, total, location: form.get("location"), phone: form.get("phone"), status: "AGENT_ASSIGNED", createdAt: new Date().toISOString() })); setComplete(true); };

  const cartButton = <button className="cart" onClick={() => setOpen(true)}>Cart <span>{count}</span></button>;
  return <main className="shop">{cartSlot ? createPortal(cartButton, cartSlot) : cartButton}
    <header className="shopHero"><p className="eyebrow">Trimex Marketplace</p><h1>Inputs for the work ahead.</h1><p>Search, select, order. Trimex handles the fulfilment.</p><label className="search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="Search products and commodities" aria-label="Search agricultural inputs" /></label></header>
    <section className="catalogue" aria-labelledby="featured-products"><div className="catalogueTop"><div><p className="eyebrow">Browse products</p><h2 id="featured-products">Featured products</h2></div><span>{filteredProducts.length} of {products.length} products</span></div><div className="categoryRow" aria-label="Product categories"><button className={activeCategory === "all" ? "active" : ""} onClick={() => setActiveCategory("all")}>All products</button>{categories.map((category) => <button className={activeCategory === category ? "active" : ""} onClick={() => setActiveCategory(category)} key={category}>{category}</button>)}</div><div className="productGrid">{filteredProducts.map((product) => <MarketplaceProductCard key={product.id} product={product} onAdd={add} />)}</div>{catalogueState === "loading" ? <p className="catalogueState" role="status">Loading products…</p> : catalogueState === "error" ? <p className="catalogueState" role="status">Products are temporarily unavailable. Please try again later.</p> : !filteredProducts.length && <div className="catalogueState"><strong>No products found</strong><p>Try another search term or browse all product categories.</p><button className="productButton primary" onClick={() => { setQuery(""); setActiveCategory("all"); }}>Show all products</button></div>}</section>
    <section className="shopPromise"><p className="eyebrow light">The Trimex promise</p><h2>You choose the product. We handle the network.</h2><div><span>01<br /><b>Find inputs</b></span><span>02<br /><b>Place your order</b></span><span>03<br /><b>Receive delivery</b></span></div></section>
    {open && <aside className="drawer" role="dialog" aria-modal="true" aria-label="Shopping cart"><div className="drawerHead"><div><p className="eyebrow">Your order</p><h2>Cart ({count})</h2></div><button aria-label="Close cart" onClick={() => setOpen(false)}>×</button></div>{complete ? <div className="confirmation"><span>✓</span><h3>Order request received.</h3><p>Trimex has assigned the order to an eligible Agent. See how it appears in each portal.</p><div className="confirmationActions"><Link className="button lime" href="/farmer">Track as farmer</Link><Link className="button dark" href="/agent">View Agent order</Link></div></div> : <><div className="cartItems">{items.length ? items.map((item) => <div className="cartItem" key={item.id}><img src={item.image} alt="" /><div><h3>{item.name}</h3><p>{money(item.price)} · {item.unit}</p><div className="quantity"><button onClick={() => change(item.id, -1)} aria-label={`Remove one ${item.name}`}>−</button><span>{item.quantity}</span><button onClick={() => change(item.id, 1)} aria-label={`Add one ${item.name}`}>+</button></div></div><strong>{money(item.price * item.quantity)}</strong></div>) : <p className="empty">Your cart is ready when you are.</p>}</div>{items.length > 0 && <form className="checkout" onSubmit={submitOrder}><label>Delivery location<input required name="location" placeholder="Town, ward or farm location" /></label><label>Phone number<input required name="phone" type="tel" placeholder="e.g. 0712 345 678" /></label><div className="total"><span>Order total</span><strong>{money(total)}</strong></div><p>Delivery and fulfilment details are confirmed after Trimex matches your order with the right Agent.</p><button className="button lime" type="submit">Request fulfilment</button></form>}</>}</aside>}{open && <button className="backdrop" aria-label="Close cart" onClick={() => setOpen(false)} />}
  </main>;
}
