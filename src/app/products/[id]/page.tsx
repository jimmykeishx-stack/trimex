import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import { notFound } from "next/navigation";
import styles from "./product.module.css";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Reject malformed identifiers before sending them to the UUID column in Postgres.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return <ProductLoadError />;

  let result;
  try {
    const client = createClient(url, key, { auth: { persistSession: false } });
    result = await client.from("products")
      .select("id,name,category,brand,unit,price,image_url,description,applicable_crop,availability")
      .eq("id", id).eq("is_active", true).abortSignal(AbortSignal.timeout(8000)).maybeSingle();
  } catch {
    return <ProductLoadError />;
  }
  if (result.error) return <ProductLoadError />;
  if (!result.data) notFound();
  const product = result.data;
  const status = product.availability === "UNAVAILABLE" ? "Unavailable" : product.availability === "LOW_STOCK" ? "Low stock" : "In stock";

  return <main className={styles.page}>
    <div className={styles.breadcrumb}><Link href="/marketplace">Marketplace</Link><span aria-hidden="true"> / </span><span>{product.name}</span></div>
    <div className={styles.product}>
      <div className={styles.image}><img src={product.image_url || "/white-maize.png"} alt={product.name} /></div>
      <section className={styles.details}>
        <p className={styles.category}>{product.category}</p>
        <h1>{product.name}</h1>
        {product.brand && <p className={styles.brand}>{product.brand}</p>}
        <p className={styles.price}>KES {Number(product.price).toLocaleString()} <small>per {product.unit}</small></p>
        <p className={styles.status}>{status}</p>
        {product.description && <p className={styles.description}>{product.description}</p>}
        {product.applicable_crop && <p className={styles.crop}>Suitable for: {product.applicable_crop}</p>}
        <Link className={styles.action} href="/marketplace">Continue shopping</Link>
      </section>
    </div>
  </main>;
}

function ProductLoadError() {
  return <main className={styles.message}><h1>Product details are temporarily unavailable.</h1><p>Please try again later or browse the marketplace.</p><Link className={styles.action} href="/marketplace">Browse marketplace</Link></main>;
}
