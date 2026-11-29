import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedPosts, journalDate, journalImage } from "@/lib/journal";
import { JournalNav } from "./journal-nav";
import styles from "./journal.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Journal | Trimex",
  description: "Insights and stories about African agriculture from Trimex.",
  alternates: { canonical: "https://trimex.co.ke/blog" },
  openGraph: { title: "Trimex Journal", description: "Insights and stories about African agriculture from Trimex.", url: "https://trimex.co.ke/blog", type: "website" },
  twitter: { card: "summary_large_image", title: "Trimex Journal", description: "Insights and stories about African agriculture from Trimex." },
};

export default async function JournalPage() {
  const { data: posts, unavailable } = await getPublishedPosts();
  return <main className={styles.page}>
    <JournalNav />
    <header className={styles.intro}><p className={styles.eyebrow}>Trimex Journal</p><h1>Stories shaping African agriculture.</h1><p>Ideas, knowledge and perspectives from across the agricultural economy.</p></header>
    <section className={styles.listing} aria-labelledby="latest-stories">
      <h2 id="latest-stories">Latest stories</h2>
      {unavailable ? <p className={styles.empty}>The Journal is temporarily unavailable. Please try again later.</p> : posts.length === 0 ? <p className={styles.empty}>There are no published stories yet. Check back soon.</p> : <div className={styles.grid}>{posts.map((post) => {
        const image = journalImage(post.cover_image_url);
        return <article className={styles.card} key={post.id}>
          {image && <Link href={`/blog/${encodeURIComponent(post.slug)}`} tabIndex={-1} aria-hidden="true"><img className={styles.cardImage} src={image} alt="" /></Link>}
          <div className={styles.cardBody}>
            <time className={styles.date} dateTime={post.published_at}>{journalDate(post.published_at)}</time>
            <h3><Link href={`/blog/${encodeURIComponent(post.slug)}`}>{post.headline}</Link></h3>
            <p className={styles.excerpt}>{post.excerpt}</p>
            <p className={styles.byline}>By {post.author.full_name} · {post.author.professional_title}</p>
            <Link className={styles.read} href={`/blog/${encodeURIComponent(post.slug)}`}>Read story ↗</Link>
          </div>
        </article>;
      })}</div>}
    </section>
  </main>;
}
