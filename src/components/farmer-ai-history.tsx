"use client";

import { useEffect, useRef, useState } from "react";
import { type AIAnalysis } from "@/lib/ai-shared";
import { AnalysisFields } from "@/components/ai-analyzer";
import { supabase } from "@/lib/supabase";
import styles from "./farmer-ai-history.module.css";

type Entry = { id: string; result: AIAnalysis; created_at: string };

/** History is optional, text-only and protected by Supabase RLS. */
export function FarmerAiHistory({ currentAnalysis }: { currentAnalysis: AIAnalysis | null }) {
  const [owner, setOwner] = useState<string | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [savedAnalysis, setSavedAnalysis] = useState<AIAnalysis | null>(null);
  const generation = useRef(0);

  useEffect(() => {
    let active = true;
    const generationRef = generation;
    async function load() {
      const version = ++generation.current;
      setOwner(null); setEntries([]); setMessage(""); setSavedAnalysis(null); setBusy(false); setHasMore(false);
      const { data: { user }, error } = await supabase.auth.getUser();
      if (!active || version !== generation.current || error || !user) return;
      const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
      if (!active || version !== generation.current || profileError || profile?.role !== "FARMER") return;
      setOwner(user.id);
      const { data, error: historyError } = await supabase.from("farmer_ai_analyses").select("id,result,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).order("id", { ascending: false }).range(0, 24);
      if (!active || version !== generation.current) return;
      if (historyError) setMessage("Saved analyses are unavailable right now. Please try again later.");
      else { setEntries((data ?? []) as Entry[]); setHasMore((data ?? []).length === 25); }
    }
    void load();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" || event === "SIGNED_IN" || event === "USER_UPDATED") {
        generation.current++;
        setOwner(null); setEntries([]); setMessage(""); setSavedAnalysis(null); setBusy(false); setHasMore(false);
        if (event !== "SIGNED_OUT") setTimeout(() => { if (active) void load(); }, 0);
      }
    });
    return () => { active = false; generationRef.current++; subscription.unsubscribe(); };
  }, []);

  async function save() {
    if (!owner || !currentAnalysis || busy) return;
    const version = generation.current;
    setBusy(true); setMessage("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (version !== generation.current) return;
      if (authError || user?.id !== owner) { setMessage("Please sign in again to save this analysis."); return; }
      const { data, error } = await supabase.from("farmer_ai_analyses").insert({ user_id: owner, result: currentAnalysis }).select("id,result,created_at").single();
      if (version !== generation.current) return;
      if (error || !data) setMessage("This analysis could not be saved. Please try again.");
      else { setEntries((previous) => [data as Entry, ...previous]); setSavedAnalysis(currentAnalysis); setMessage("Analysis saved to your account."); }
    } catch { if (version === generation.current) setMessage("This analysis could not be saved. Please try again."); }
    finally { if (version === generation.current) setBusy(false); }
  }

  async function remove(id: string) {
    if (!owner || busy) return;
    const version = generation.current;
    setBusy(true); setMessage("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (version !== generation.current) return;
      if (authError || user?.id !== owner) { setMessage("Please sign in again to manage your history."); return; }
      const { data, error } = await supabase.from("farmer_ai_analyses").delete().eq("id", id).eq("user_id", owner).select("id");
      if (version !== generation.current) return;
      if (error || !data?.length) setMessage("This analysis could not be deleted. Please try again.");
      else { setEntries((previous) => previous.filter((entry) => entry.id !== id)); setMessage("Analysis deleted."); }
    } catch { if (version === generation.current) setMessage("This analysis could not be deleted. Please try again."); }
    finally { if (version === generation.current) setBusy(false); }
  }

  async function loadMore() {
    if (!owner || busy || !hasMore) return;
    const version = generation.current;
    setBusy(true); setMessage("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (version !== generation.current) return;
      if (authError || user?.id !== owner) { setMessage("Please sign in again to view your history."); return; }
      const { data, error } = await supabase.from("farmer_ai_analyses").select("id,result,created_at").eq("user_id", owner).order("created_at", { ascending: false }).order("id", { ascending: false }).range(entries.length, entries.length + 24);
      if (version !== generation.current) return;
      if (error) setMessage("More analyses could not be loaded. Please try again.");
      else {
        setEntries((previous) => [...previous, ...((data ?? []) as Entry[]).filter((item) => !previous.some((existing) => existing.id === item.id))]);
        setHasMore((data ?? []).length === 25);
      }
    } catch { if (version === generation.current) setMessage("More analyses could not be loaded. Please try again."); }
    finally { if (version === generation.current) setBusy(false); }
  }

  if (!owner) return null;
  return <section className={styles.history} aria-labelledby="saved-analyses-title">
    <div className={styles.heading}><div><p className={styles.eyebrow}>Your account</p><h2 id="saved-analyses-title">Saved analyses</h2><p>Only the written results are saved to your account, not your photos.</p></div>
      {currentAnalysis && <button type="button" disabled={busy || savedAnalysis === currentAnalysis} onClick={save}>{savedAnalysis === currentAnalysis ? "Saved" : "Save this analysis"}</button>}
    </div>
    {message && <p role="status">{message}</p>}
    {entries.length === 0 ? <p>You have no saved analyses yet.</p> : entries.map((entry) => <details key={entry.id} className={styles.entry}>
      <summary><strong>{entry.result.common_name || "Analysis"}</strong><span>{new Date(entry.created_at).toLocaleDateString()}</span></summary>
      <AnalysisFields analysis={entry.result} />
      <button type="button" disabled={busy} onClick={() => void remove(entry.id)}>Delete analysis</button>
    </details>)}
    {hasMore && <button type="button" disabled={busy} onClick={() => void loadMore()}>Load more analyses</button>}
  </section>;
}
