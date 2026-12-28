"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AiAnalyzer, type FarmLocation } from "@/components/ai-analyzer";
import { FarmerAiHistory } from "@/components/farmer-ai-history";
import { useDashboardAccount } from "@/components/use-dashboard-account";
import { supabase } from "@/lib/supabase";
import type { AIAnalysis } from "@/lib/ai-shared";
import styles from "@/app/ai/ai.module.css";

function FarmerAiWorkspace() {
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [farms, setFarms] = useState<FarmLocation[]>([]);
  const [owner, setOwner] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let request = 0;
    async function loadFarms() {
      const current = ++request;
      const { data: { user }, error } = await supabase.auth.getUser();
      if (!active || current !== request || error || !user) return;
      const { data, error: farmsError } = await supabase.from("farm_profiles")
        .select("id,name,location").eq("owner_id", user.id).order("name");
      if (!active || current !== request) return;
      setOwner(user.id);
      setFarms(farmsError ? [] : (data ?? []));
    }
    void loadFarms();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" || event === "SIGNED_IN" || event === "USER_UPDATED") {
        request++;
        setOwner(null); setFarms([]); setAnalysis(null);
        if (event !== "SIGNED_OUT") setTimeout(() => { if (active) void loadFarms(); }, 0);
      }
    });
    return () => { active = false; request++; subscription.unsubscribe(); };
  }, []);

  return <><AiAnalyzer key={owner ?? "no-owner"} onAnalysis={setAnalysis} farms={farms} /><FarmerAiHistory currentAnalysis={analysis} /></>;
}

export default function FarmerAiPage() {
  const account = useDashboardAccount();
  return <main className={styles.page}>
    <nav className={styles.nav}><Link href="/">TRIMEX</Link><div><Link href="/farmer">Farmer dashboard</Link><Link href="/marketplace">Marketplace</Link></div></nav>
    <header className={styles.intro}><p className={styles.eyebrow}>Farmer intelligence</p><h1>Trimex AI.</h1><p>Explore an agricultural image and save written results to your account.</p></header>
    {account.status === "checking" ? <div className={styles.intro}><p>Checking your account…</p></div>
      : account.status === "signed-out" ? <div className={styles.intro}><p>Please <Link href="/auth">sign in</Link> to use your farmer workspace.</p></div>
      : account.status === "error" ? <div className={styles.intro}><p>Your account could not be loaded. Please refresh and try again.</p></div>
      : account.status === "ready" ? (account.role !== "FARMER" ? <div className={styles.intro}><p>A farmer account is required to save analyses. You can still use the <Link href="/ai">public demonstration</Link>.</p></div>
        : <FarmerAiWorkspace />) : null}
  </main>;
}
