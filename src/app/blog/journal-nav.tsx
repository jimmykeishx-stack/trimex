import Link from "next/link";
import styles from "./journal.module.css";

export function JournalNav() {
  return <nav className={styles.nav} aria-label="Main navigation">
    <Link className="brand" href="/" aria-label="Trimex home">TRIMEX</Link>
    <div className={styles.navLinks}>
      <Link href="/marketplace">Marketplace</Link>
      <Link href="/about">About us</Link>
      <Link href="/blog" aria-current="page">Journal</Link>
    </div>
  </nav>;
}
