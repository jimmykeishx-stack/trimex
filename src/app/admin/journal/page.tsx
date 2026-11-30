"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import styles from "./journal-admin.module.css";

type Author = { id: string; full_name: string; professional_title: string; photo_url: string | null; bio: string | null };
type Post = { id: string; slug: string; headline: string; excerpt: string; body: string; cover_image_url: string | null; author_id: string | null; status: "draft" | "published"; published_at: string | null; created_at: string; updated_at: string };
type PostForm = { id: string | null; slug: string; headline: string; excerpt: string; body: string; cover_image_url: string; author_id: string; status: "draft" | "published"; published_at: string | null };
type AuthorForm = { id: string | null; full_name: string; professional_title: string; photo_url: string; bio: string };
const emptyPost: PostForm = { id: null, slug: "", headline: "", excerpt: "", body: "", cover_image_url: "", author_id: "", status: "draft", published_at: null };
const emptyAuthor: AuthorForm = { id: null, full_name: "", professional_title: "", photo_url: "", bio: "" };
const toSlug = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function JournalAdminPage() {
  const [allowed, setAllowed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<"cover" | "author" | null>(null);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [post, setPost] = useState<PostForm>(emptyPost);
  const [author, setAuthor] = useState<AuthorForm>(emptyAuthor);
  const [preview, setPreview] = useState(false);

  async function uploadImage(file: File | undefined, kind: "cover" | "author") {
    if (!file) return;
    const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
    const extension = extensions[file.type];
    if (!extension || file.size === 0 || file.size > 5 * 1024 * 1024) {
      setMessage("Choose a JPG, PNG or WebP image of 5 MB or less.");
      return;
    }
    setUploading(kind); setMessage("");
    try {
      const path = `${kind}/${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from("journal-images").upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      const url = supabase.storage.from("journal-images").getPublicUrl(path).data.publicUrl;
      if (kind === "cover") setPost((current) => ({ ...current, cover_image_url: url }));
      else setAuthor((current) => ({ ...current, photo_url: url }));
      setMessage("Photo uploaded. Save the article or author to keep it.");
    } catch (error) {
      setMessage(`Could not upload the photo: ${error instanceof Error ? error.message : "Please try again."}`);
    } finally {
      setUploading(null);
    }
  }

  async function load() {
    const [authorResult, postResult] = await Promise.all([
      supabase.from("journal_authors").select("id,full_name,professional_title,photo_url,bio").order("full_name"),
      supabase.from("journal_posts").select("id,slug,headline,excerpt,body,cover_image_url,author_id,status,published_at,created_at,updated_at").order("updated_at", { ascending: false }),
    ]);
    if (authorResult.error || postResult.error) {
      setMessage(`Could not load the journal: ${(authorResult.error || postResult.error)?.message}`);
      return;
    }
    setAuthors((authorResult.data ?? []) as Author[]);
    setPosts((postResult.data ?? []) as Post[]);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (cancelled) return;
      if (authError || !user) { setMessage("Sign in with an authorised editor account to manage the journal."); setChecking(false); return; }
      const { data, error } = await supabase.rpc("is_journal_editor");
      if (cancelled) return;
      if (error || data !== true) { setMessage(error ? `Could not verify access: ${error.message}` : "This account is not authorised to manage the journal."); setChecking(false); return; }
      setAllowed(true); setChecking(false); await load();
    })();
    return () => { cancelled = true; };
  }, []);

  async function saveAuthor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || uploading) return;
    if (!author.full_name.trim() || !author.professional_title.trim()) { setMessage("An author's full name and professional title are required."); return; }
    setBusy(true); setMessage("");
    const payload = { full_name: author.full_name.trim(), professional_title: author.professional_title.trim(), photo_url: author.photo_url.trim() || null, bio: author.bio.trim() || null };
    const query = author.id ? supabase.from("journal_authors").update(payload).eq("id", author.id) : supabase.from("journal_authors").insert(payload);
    const { error } = await query.select("id").single();
    if (error) setMessage(`Could not save the author: ${error.message}`);
    else { setAuthor(emptyAuthor); await load(); setMessage("Author profile saved."); }
    setBusy(false);
  }

  async function savePost(status: "draft" | "published") {
    if (busy || uploading) return;
    const slug = toSlug(post.slug || post.headline);
    if (!post.headline.trim() || !slug || !post.excerpt.trim() || !post.body.trim()) { setMessage("Add a headline, valid slug, excerpt and article body before saving."); return; }
    if (status === "published" && !post.author_id) { setMessage("Choose an author before publishing."); return; }
    setBusy(true); setMessage("");
    const payload = { slug, headline: post.headline.trim(), excerpt: post.excerpt.trim(), body: post.body.trim(), cover_image_url: post.cover_image_url.trim() || null, author_id: post.author_id || null, status, published_at: status === "published" ? post.published_at || new Date().toISOString() : null };
    const query = post.id ? supabase.from("journal_posts").update(payload).eq("id", post.id) : supabase.from("journal_posts").insert(payload);
    const { data, error } = await query.select("id,slug,headline,excerpt,body,cover_image_url,author_id,status,published_at,created_at,updated_at").single();
    if (error) setMessage(`Could not save the article: ${error.message}`);
    else { const saved = data as Post; setPost({ ...saved, cover_image_url: saved.cover_image_url ?? "", author_id: saved.author_id ?? "" }); await load(); setMessage(status === "published" ? "Article published." : "Draft saved."); }
    setBusy(false);
  }

  function editPost(item: Post) {
    setPost({ ...item, cover_image_url: item.cover_image_url ?? "", author_id: item.author_id ?? "" });
    setPreview(false); setMessage("");
    document.getElementById("article-editor")?.scrollIntoView({ behavior: "smooth" });
  }

  const selectedAuthor = authors.find((item) => item.id === post.author_id);
  if (checking || !allowed) return <main className="adminProducts"><nav className="shopNav"><Link className="brand" href="/">TRIMEX <small>INC.</small></Link><Link href="/auth">Account</Link></nav><div className="adminAccess"><p className="eyebrow">Journal administration</p><h1>Journal manager</h1><p role="status">{checking ? "Checking access…" : message}</p>{!checking && <Link className="button dark" href="/auth">Sign in ↗</Link>}</div></main>;

  return <main className="adminProducts">
    <nav className="shopNav"><Link className="brand" href="/">TRIMEX <small>INC.</small></Link><div><Link href="/admin/products">Products</Link><Link href="/admin/journal">Journal</Link></div><Link className="navButton darkNav" href="/blog">View journal ↗</Link></nav>
    <header><p className="eyebrow">Journal administration</p><h1>Tell the stories that matter.</h1><p>Manage authors and articles, preview drafts, and publish when they are ready.</p></header>
    <div className={styles.content}>
      {message && <p className={styles.message} role="status">{message}</p>}
      <section className={styles.section} aria-labelledby="article-editor">
        <div className={styles.heading}><div><p className="eyebrow">Articles</p><h2 id="article-editor">{post.id ? "Edit article" : "New article"}</h2></div><button type="button" className="productButton secondary" disabled={!!uploading} onClick={() => { setPost(emptyPost); setPreview(false); setMessage(""); }}>New article</button></div>
        <div className={styles.grid}><div className="productForm">
          <label>Headline<input value={post.headline} onChange={(e) => setPost({ ...post, headline: e.target.value })} /></label>
          <label>URL slug<input value={post.slug} onChange={(e) => setPost({ ...post, slug: e.target.value })} placeholder="Automatically generated from headline if left blank" /><small>Use letters, numbers and hyphens.</small></label>
          <label>Excerpt<textarea value={post.excerpt} onChange={(e) => setPost({ ...post, excerpt: e.target.value })} /></label>
          <label>Author<select value={post.author_id} onChange={(e) => setPost({ ...post, author_id: e.target.value })}><option value="">Select an author</option>{authors.map((item) => <option key={item.id} value={item.id}>{item.full_name} · {item.professional_title}</option>)}</select><small>An author is required to publish.</small></label>
          <label>Upload cover image<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || !!uploading} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; void uploadImage(file, "cover"); }} /><small>{uploading === "cover" ? "Uploading photo…" : "Choose a JPG, PNG or WebP image up to 5 MB."}</small></label>
          <details><summary>Use an image link instead</summary><label>Cover image link<input type="url" value={post.cover_image_url} onChange={(e) => setPost({ ...post, cover_image_url: e.target.value })} placeholder="https://… (optional)" /></label></details>{post.cover_image_url && <div><img src={post.cover_image_url} alt="Cover image preview" style={{ maxWidth: "200px", maxHeight: "140px", objectFit: "cover" }} /><button type="button" className="productButton secondary" disabled={busy || !!uploading} onClick={() => setPost((current) => ({ ...current, cover_image_url: "" }))}>Remove cover image</button></div>}
          <label>Article body<textarea className={styles.bodyInput} value={post.body} onChange={(e) => setPost({ ...post, body: e.target.value })} /><small>Use blank lines to separate paragraphs.</small></label>
          <p>Current status: <strong>{post.status === "published" ? "Published" : "Draft"}</strong></p>
          <div className={styles.actions}><button type="button" className="button dark" onClick={() => setPreview(!preview)}>{preview ? "Hide preview" : "Preview draft"}</button><button type="button" className="button dark" disabled={busy || !!uploading} onClick={() => void savePost("draft")}>{post.status === "published" ? "Unpublish and save draft" : "Save draft"}</button><button type="button" className="button lime" disabled={busy || !!uploading} onClick={() => void savePost("published")}>{post.status === "published" ? "Update published article" : "Publish article"}</button></div>
          {preview && <article className={styles.preview}><p className="eyebrow">Draft preview</p><h3>{post.headline || "Untitled article"}</h3>{selectedAuthor && <p>By {selectedAuthor.full_name} · {selectedAuthor.professional_title}</p>}{post.cover_image_url && <img src={post.cover_image_url} alt="" />}<p>{post.excerpt}</p>{post.body.split(/\n\s*\n/).filter(Boolean).map((paragraph, i) => <p key={i}>{paragraph}</p>)}{selectedAuthor?.bio && <aside><strong>About {selectedAuthor.full_name}</strong><p>{selectedAuthor.bio}</p></aside>}</article>}
        </div><aside className={styles.list}><h3>Articles</h3>{!posts.length && <p>No articles yet.</p>}{posts.map((item) => <article key={item.id}><div><strong>{item.headline}</strong><small>{item.status === "published" ? "Published" : "Draft"} · {authors.find((a) => a.id === item.author_id)?.full_name || "No author"}</small></div><button type="button" disabled={!!uploading} onClick={() => editPost(item)}>Edit</button></article>)}</aside></div>
      </section>
      <section className={styles.section} aria-labelledby="author-editor"><div className={styles.heading}><div><p className="eyebrow">People</p><h2 id="author-editor">{author.id ? "Edit author" : "Add an author"}</h2></div><button type="button" className="productButton secondary" disabled={!!uploading} onClick={() => setAuthor(emptyAuthor)}>New author</button></div><div className={styles.grid}><form className="productForm" onSubmit={saveAuthor}><label>Full name<input required value={author.full_name} onChange={(e) => setAuthor({ ...author, full_name: e.target.value })} /></label><label>Professional title<input required value={author.professional_title} onChange={(e) => setAuthor({ ...author, professional_title: e.target.value })} placeholder="e.g. Founder & CEO, Trimex" /></label><label>Upload author photo<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || !!uploading} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; void uploadImage(file, "author"); }} /><small>{uploading === "author" ? "Uploading photo…" : "Choose a JPG, PNG or WebP image up to 5 MB."}</small></label><details><summary>Use a photo link instead</summary><label>Author photo link<input type="url" value={author.photo_url} onChange={(e) => setAuthor({ ...author, photo_url: e.target.value })} placeholder="https://… (optional)" /></label></details>{author.photo_url && <div><img src={author.photo_url} alt="Author photo preview" style={{ maxWidth: "120px", maxHeight: "120px", objectFit: "cover" }} /><button type="button" className="productButton secondary" disabled={busy || !!uploading} onClick={() => setAuthor((current) => ({ ...current, photo_url: "" }))}>Remove author photo</button></div>}<label>Short bio<textarea value={author.bio} onChange={(e) => setAuthor({ ...author, bio: e.target.value })} /></label><button className="button lime" disabled={busy || !!uploading}>{author.id ? "Save author" : "Add author"}</button></form><aside className={styles.list}><h3>Authors</h3>{!authors.length && <p>No authors yet.</p>}{authors.map((item) => <article key={item.id}><div><strong>{item.full_name}</strong><small>{item.professional_title}</small></div><button type="button" disabled={!!uploading} onClick={() => { setAuthor({ ...item, photo_url: item.photo_url ?? "", bio: item.bio ?? "" }); document.getElementById("author-editor")?.scrollIntoView({ behavior: "smooth" }); }}>Edit</button></article>)}</aside></div></section>
    </div>
  </main>;
}
