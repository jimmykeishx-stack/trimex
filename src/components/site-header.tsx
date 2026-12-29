"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import styles from "./site-header.module.css";

const mainLinks = [
  { href: "/marketplace", label: "Marketplace" },
  { href: "/#categories", label: "Categories" },
  { href: "/#business", label: "For Businesses" },
  { href: "/partner", label: "Sell on Trimex" },
  { href: "/about", label: "About Us" },
  { href: "/blog", label: "Journal" },
];

const moreLinks = [
  { href: "/platform", label: "Platform" },
  { href: "/farmers", label: "For Farmers" },
  { href: "/agents", label: "For Agents" },
  { href: "/markets", label: "Markets" },
  { href: "/procurement", label: "Procurement" },
  { href: "/access", label: "Portals" },
  { href: "/ai", label: "Trimex AI" },
];

/** Shared public navigation; dashboard and administration pages retain their own navigation. */
export function SiteHeader() {
  const pathname = usePathname();
  const isPrivatePage = /^\/(?:admin|farmer|agent|supplier|buyer)(?:\/|$)/.test(pathname ?? "");
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath !== null && menuPath === pathname;
  const [accountHref, setAccountHref] = useState("/auth");

  useEffect(() => {
    if (isPrivatePage) return;
    let active = true;
    let revision = 0;
    let unsubscribe: (() => void) | undefined;

    async function initialise() {
      // The public site remains usable even if authentication is unavailable.
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return;
      try {
        const { supabase } = await import("@/lib/supabase");
        if (!active) return;
        async function refresh() {
          const current = ++revision;
          const { data: { user }, error } = await supabase.auth.getUser();
          if (!active || current !== revision) return;
          if (error || !user) { setAccountHref("/auth"); return; }
          const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
          if (!active || current !== revision) return;
          const destinations: Record<string, string> = { FARMER: "/farmer", AGENT: "/agent", ADMIN: "/admin/products" };
          setAccountHref(destinations[profile?.role ?? ""] ?? "/access");
        }
        void refresh();
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
          if (event === "SIGNED_OUT") { revision++; setAccountHref("/auth"); }
          else if (event === "SIGNED_IN" || event === "USER_UPDATED") {
            revision++;
            // Supabase callbacks must finish before another auth request starts.
            setTimeout(() => { if (active) void refresh(); }, 0);
          }
        });
        unsubscribe = () => subscription.unsubscribe();
      } catch {
        if (active) setAccountHref("/auth");
      }
    }

    void initialise();
    return () => { active = false; revision++; unsubscribe?.(); };
  }, [isPrivatePage]);

  if (isPrivatePage) return null;

  return (
    <header className={styles.header} onKeyDown={(event) => { if (event.key === "Escape") setMenuPath(null); }}>
      <div className={styles.inner}>
        <Link className={styles.logo} href="/" aria-label="Trimex home">
          <Image src="/trimex-logo.png" alt="Trimex" width={2172} height={724} priority />
        </Link>
        <nav className={styles.desktopNav} aria-label="Main navigation">
          {mainLinks.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}
        </nav>
        <div className={styles.actions}>
          {pathname === "/marketplace" && <div className={styles.cartSlot} id="site-cart-slot" />}
          {pathname !== "/marketplace" && <Link className={styles.cartLink} href="/marketplace">Cart</Link>}
          <Link className={styles.account} href={accountHref}>Account</Link>
          <button className={styles.menuButton} type="button" aria-expanded={menuOpen} aria-controls="site-menu" aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} onClick={() => setMenuPath(menuOpen ? null : pathname ?? "/")}>
            <span aria-hidden="true" /> <span aria-hidden="true" /> <span aria-hidden="true" />
          </button>
        </div>
      </div>
      {menuOpen && <nav className={styles.menu} id="site-menu" aria-label="More navigation">
        <div className={styles.mobileLinks}>{mainLinks.map((link) => <Link key={link.href} href={link.href} onClick={() => setMenuPath(null)}>{link.label}</Link>)}</div>
        {moreLinks.map((link) => <Link key={link.href} href={link.href} onClick={() => setMenuPath(null)}>{link.label}</Link>)}
      </nav>}
    </header>
  );
}
