import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedPost, journalDate, journalImage } from "@/lib/journal";
import { JournalNav } from "../journal-nav";
import styles from "../journal.module.css";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { data: post } = await getPublishedPost(slug);
  if (!post) return { title: "Story unavailable | Trimex", robots: { index: false, follow: false } };
  const url = `https://trimex.co.ke/blog/${encodeURIComponent(post.slug)}`;
  const image = journalImage(post.cover_image_url);
  return {
    title: `${post.headline} | Trimex Journal`,
    description: post.excerpt,
    authors: [{ name: post.author.full_name }],
    alternates: { canonical: url },
    openGraph: { type: "article", url, title: post.headline, description: post.excerpt, publishedTime: post.published_at, modifiedTime: post.updated_at, authors: [post.author.full_name], ...(image ? { images: [image] } : {}) },
    twitter: { card: image ? "summary_large_image" : "summary", title: post.headline, description: post.excerpt, ...(image ? { images: [image] } : {}) },
  };
}

export default async function JournalArticle({ params }: Props) {
  const { slug } = await params;
  const { data: post, unavailable } = await getPublishedPost(slug);
  if (unavailable) return <main className={styles.page}>
    <JournalNav />
    <section className={styles.article}><h1>Journal temporarily unavailable.</h1><p className={styles.dek}>Please try again later.</p><Link href="/blog" className={styles.back}>← All stories</Link></section>
  </main>;
  if (!post) notFound();
  const cover = journalImage(post.cover_image_url);
  const authorPhoto = journalImage(post.author.photo_url);
  return <main className={styles.page}>
    <JournalNav />
    <article className={styles.article}>
      <Link href="/blog" className={styles.back}>← All stories</Link>
      <p className={styles.eyebrow}>Trimex Journal</p>
      <h1>{post.headline}</h1>
      <p className={styles.byline}>By {post.author.full_name} · {post.author.professional_title}</p>
      <time className={styles.date} dateTime={post.published_at}>{journalDate(post.published_at)}</time>
      <p className={styles.dek}>{post.excerpt}</p>
      {cover && <img className={styles.cover} src={cover} alt="" />}
      <div className={styles.body}>{post.body}</div>
      {post.author.bio && <section className={styles.author} aria-label="About the author">
        {authorPhoto && <img src={authorPhoto} alt="" />}
        <div><h2>About {post.author.full_name}</h2><p>{post.author.bio}</p></div>
      </section>}
    </article>
  </main>;
}
