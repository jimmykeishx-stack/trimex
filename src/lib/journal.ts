import { createClient } from "@supabase/supabase-js";
import { cache } from "react";

export type JournalAuthor = {
  id: string;
  full_name: string;
  professional_title: string;
  photo_url: string | null;
  bio: string | null;
};

export type JournalPost = {
  id: string;
  slug: string;
  headline: string;
  excerpt: string;
  body: string;
  cover_image_url: string | null;
  published_at: string;
  updated_at: string;
  author: JournalAuthor;
};

const columns = "id,slug,headline,excerpt,body,cover_image_url,published_at,updated_at,author:journal_authors!inner(id,full_name,professional_title,photo_url,bio)";

// Public pages always use an anonymous client, even when the reader is an editor.
// RLS remains the security boundary and draft content never reaches the browser.
function publicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}

type JournalResult<T> = { data: T; unavailable: boolean };

export const getPublishedPosts = cache(async (): Promise<JournalResult<JournalPost[]>> => {
  const client = publicClient();
  if (!client) return { data: [], unavailable: true };
  try {
    const { data, error } = await client.from("journal_posts").select(columns)
      .eq("status", "published").not("published_at", "is", null)
      .order("published_at", { ascending: false });
    if (error) return { data: [], unavailable: true };
    return { data: (data ?? []) as unknown as JournalPost[], unavailable: false };
  } catch {
    return { data: [], unavailable: true };
  }
});

export const getPublishedPost = cache(async (slug: string): Promise<JournalResult<JournalPost | null>> => {
  const client = publicClient();
  if (!client) return { data: null, unavailable: true };
  try {
    const { data, error } = await client.from("journal_posts").select(columns)
      .eq("status", "published").not("published_at", "is", null)
      .eq("slug", slug).maybeSingle();
    if (error) return { data: null, unavailable: true };
    return { data: data as unknown as JournalPost | null, unavailable: false };
  } catch {
    return { data: null, unavailable: true };
  }
});

export function journalDate(value: string) {
  return new Intl.DateTimeFormat("en-KE", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" }).format(new Date(value));
}

/** Avoid rendering unsafe image URL schemes in public content or metadata. */
export function journalImage(value: string | null): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value, "https://trimex.co.ke");
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}
