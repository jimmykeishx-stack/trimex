import Link from "next/link";
import styles from "./product.module.css";

export default function ProductNotFound() {
  return <main className={styles.message}><h1>Product not found.</h1><p>This listing may have been removed or is no longer available.</p><Link className={styles.action} href="/marketplace">Browse marketplace</Link></main>;
}
