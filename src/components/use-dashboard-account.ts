"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Account =
  | { status: "checking" }
  | { status: "signed-out" }
  | { status: "error" }
  | { status: "ready"; name: string; role: string; approvedAgent: boolean; approvedRole: boolean };

/** Private data still needs database-level authorization. */
export function useDashboardAccount(): Account {
  const [account, setAccount] = useState<Account>({ status: "checking" });

  useEffect(() => {
    let active = true;
    let request = 0;

    async function load() {
      const currentRequest = ++request;
      setAccount({ status: "checking" });
      const { data, error } = await supabase.auth.getUser();
      if (!active || currentRequest !== request) return;
      if (error || !data.user) {
        setAccount({ status: error && error.name !== "AuthSessionMissingError" ? "error" : "signed-out" });
        return;
      }
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name,role")
        .eq("id", data.user.id)
        .maybeSingle();
      if (!active || currentRequest !== request) return;
      if (profileError || !profile || typeof profile.role !== "string") {
        setAccount({ status: "error" });
        return;
      }
      let approvedRole = false;
      if (["AGENT", "SUPPLIER", "BUYER"].includes(profile.role)) {
        const { data: approval, error: approvalError } = await supabase
          .from("role_requests")
          .select("id")
          .eq("user_id", data.user.id)
          .eq("requested_role", profile.role)
          .eq("status", "APPROVED")
          .limit(1);
        if (!active || currentRequest !== request) return;
        approvedRole = !approvalError && !!approval?.length;
      }
      setAccount({ status: "ready", name: profile.full_name?.trim() || "your account", role: profile.role, approvedAgent: profile.role === "AGENT" && approvedRole, approvedRole });
    }

    void load();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        request++;
        setAccount({ status: "signed-out" });
      } else if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        request++;
        setAccount({ status: "checking" });
        // Avoid starting another Supabase request inside its auth callback.
        setTimeout(() => { if (active) void load(); }, 0);
      }
    });
    return () => { active = false; request++; subscription.unsubscribe(); };
  }, []);
  return account;
}
