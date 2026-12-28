"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useDashboardAccount } from "@/components/use-dashboard-account";
import { supabase } from "@/lib/supabase";
import styles from "./farms.module.css";

type Farm = { id: string; name: string; location: string };

function FarmsWorkspace() {
  const [owner, setOwner] = useState<string | null>(null);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const generation = useRef(0);

  useEffect(() => {
    let active = true;
    const generationRef = generation;
    async function load() {
      const version = ++generation.current;
      setOwner(null); setFarms([]); setLoading(true); setMessage(""); setBusy(false); setHasMore(false);
      try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (!active || version !== generation.current) return;
        if (error || !user) { setMessage("Please sign in again to see your farms."); return; }
        setOwner(user.id);
        const { data, error: queryError } = await supabase.from("farm_profiles").select("id,name,location").eq("owner_id", user.id).order("created_at", { ascending: false }).order("id", { ascending: false }).range(0, 24);
        if (!active || version !== generation.current) return;
        if (queryError) setMessage("Your farms could not be loaded. Please try again later.");
        else { setFarms(data ?? []); setHasMore((data ?? []).length === 25); }
      } catch { if (active && version === generation.current) setMessage("Your farms could not be loaded. Please try again later."); }
      finally { if (active && version === generation.current) setLoading(false); }
    }
    void load();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" || event === "SIGNED_IN" || event === "USER_UPDATED") {
        generation.current++; setOwner(null); setFarms([]); setName(""); setLocation(""); setBusy(false); setHasMore(false);
        if (event !== "SIGNED_OUT") setTimeout(() => { if (active) void load(); }, 0);
      }
    });
    return () => { active = false; generationRef.current++; subscription.unsubscribe(); };
  }, []);

  async function addFarm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!owner || busy) return;
    const version = generation.current;
    const farmName = name.trim(); const farmLocation = location.trim();
    if (!farmName || !farmLocation) { setMessage("Enter a farm name and location."); return; }
    setBusy(true); setMessage("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (version !== generation.current) return;
      if (authError || user?.id !== owner) { setMessage("Please sign in again to add a farm."); return; }
      const { data, error } = await supabase.from("farm_profiles").insert({ name: farmName, location: farmLocation }).select("id,name,location").single();
      if (version !== generation.current) return;
      if (error || !data) setMessage("Your farm could not be saved. Please try again.");
      else { setFarms((previous) => [data, ...previous]); setName(""); setLocation(""); setMessage("Farm added to your account."); }
    } catch { if (version === generation.current) setMessage("Your farm could not be saved. Please try again."); }
    finally { if (version === generation.current) setBusy(false); }
  }

  async function loadMore() {
    if (!owner || busy || !hasMore) return;
    const version = generation.current;
    setBusy(true); setMessage("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (version !== generation.current) return;
      if (authError || user?.id !== owner) { setMessage("Please sign in again to view your farms."); return; }
      const { data, error } = await supabase.from("farm_profiles").select("id,name,location").eq("owner_id", owner).order("created_at", { ascending: false }).order("id", { ascending: false }).range(farms.length, farms.length + 24);
      if (version !== generation.current) return;
      if (error) setMessage("More farms could not be loaded. Please try again.");
      else { setFarms((previous) => [...previous, ...(data ?? []).filter((farm) => !previous.some((existing) => existing.id === farm.id))]); setHasMore((data ?? []).length === 25); }
    } catch { if (version === generation.current) setMessage("More farms could not be loaded. Please try again."); }
    finally { if (version === generation.current) setBusy(false); }
  }

  return <section className={styles.layout}>
    <form className={styles.panel} onSubmit={addFarm}>
      <p className={styles.eyebrow}>Farm profile</p><h2>Add a farm</h2><p>Keep your farm name and location in your account.</p>
      <label>Farm name<input required maxLength={140} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Green Valley Farm" /></label>
      <label>Location<input required maxLength={200} value={location} onChange={(event) => setLocation(event.target.value)} placeholder="County, town or village" /></label>
      <button type="submit" disabled={loading || busy || !owner}>{busy ? "Please wait…" : "Add farm"}</button>
    </form>
    <section className={styles.panel} aria-labelledby="your-farms"><p className={styles.eyebrow}>Your account</p><h2 id="your-farms">Your farms</h2>
      {message && <p role="status">{message}</p>}
      {loading ? <p>Loading your farms…</p> : farms.length ? <ul className={styles.list}>{farms.map((farm) => <li key={farm.id}><strong>{farm.name}</strong><span>{farm.location}</span></li>)}</ul> : !message ? <p>No farm profiles yet. Add your first farm to get started.</p> : null}
      {hasMore && <button type="button" disabled={busy} onClick={() => void loadMore()}>Load more farms</button>}
    </section>
  </section>;
}

export default function FarmerFarmsPage() {
  const account = useDashboardAccount();
  return <main className={styles.page}>
    <nav className={styles.nav}><Link href="/">TRIMEX</Link><div><Link href="/farmer">Farmer dashboard</Link><Link href="/marketplace">Marketplace</Link></div></nav>
    <header className={styles.intro}><p className={styles.eyebrow}>Farm management</p><h1>Your farms.</h1><p>Create a profile for each farm you manage.</p></header>
    {account.status === "checking" ? <div className={styles.intro}><p>Checking your account…</p></div>
      : account.status === "signed-out" ? <div className={styles.intro}><p>Please <Link href="/auth">sign in</Link> to manage farms.</p></div>
      : account.status === "error" ? <div className={styles.intro}><p>Your account could not be loaded. Please refresh and try again.</p></div>
      : account.status === "ready" ? (account.role === "FARMER" ? <FarmsWorkspace /> : <div className={styles.intro}><p>A farmer account is required to manage farm profiles.</p></div>) : null}
  </main>;
}
