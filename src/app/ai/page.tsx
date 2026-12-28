import type { Metadata } from "next";
import Link from "next/link";
import { AiAnalyzer } from "@/components/ai-analyzer";
import styles from "./ai.module.css";

export const metadata: Metadata = { title: "Trimex AI | Agricultural image analysis", description: "Explore agricultural subjects with Trimex AI." };

export default function AiPage() {
  return <main className={styles.page}>
    <nav className={styles.nav} aria-label="Main navigation"><Link className="brand" href="/" aria-label="Trimex home">TRIMEX</Link><div><Link href="/marketplace">Marketplace</Link><Link href="/blog">Journal</Link><Link href="/auth">My account</Link></div></nav>
    <header className={styles.intro}><p className={styles.eyebrow}>Trimex intelligence</p><h1>See more in every plant.</h1><p>Take or upload a clear photo to explore a crop, plant, fruit, seed or other agricultural subject.</p></header>
    <AiAnalyzer />
  </main>;
}
