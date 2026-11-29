import type { MetadataRoute } from "next";
import { demoCategories } from "@/lib/mock-data";
import { getPublishedPosts } from "@/lib/journal";

const origin = "https://trimex.co.ke";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = ["", "/marketplace", "/procurement", "/about", "/blog", ...demoCategories.map(({ slug }) => `/marketplace/${slug}`)];
  const { data: posts } = await getPublishedPosts();
  return [
    ...paths.map((path) => ({ url: `${origin}${path}` })),
    ...posts.map((post) => ({ url: `${origin}/blog/${encodeURIComponent(post.slug)}`, lastModified: post.updated_at })),
  ];
}
