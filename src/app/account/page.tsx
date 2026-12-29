"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const dashboardForRole: Record<string, string> = { FARMER: "/farmer", AGENT: "/agent", SUPPLIER: "/supplier", BUYER: "/buyer" };

export default function AccountPage() {
  const [message, setMessage] = useState("Loading your account…");

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.user) {
        window.location.replace("/auth");
        return;
      }
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", session.session.user.id).maybeSingle();
      const destination = dashboardForRole[profile?.role ?? session.session.user.user_metadata?.role];
      if (destination) {
        window.location.replace(destination);
      } else if (active) {
        setMessage("Your account is awaiting a portal assignment. Please contact Trimex support.");
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  return <main className="accountRedirect"><p className="eyebrow">Trimex account</p><h1>{message}</h1><a className="button dark" href="/auth">Return to sign in</a></main>;
}
