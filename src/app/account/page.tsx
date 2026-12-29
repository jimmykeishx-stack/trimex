"use client";

import { FormEvent, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Profile = { full_name: string; phone: string; location: string; role: string };

export default function AccountPage() {
  const [profile, setProfile] = useState<Profile>({ full_name: "", phone: "", location: "", role: "" });
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("Loading your account…");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: session } = await supabase.auth.getSession();
      const user = session.session?.user;
      if (!user) { window.location.replace("/auth"); return; }
      const { data } = await supabase.from("profiles").select("full_name,phone,location,role").eq("id", user.id).maybeSingle();
      if (!active) return;
      setEmail(user.email ?? "");
      setProfile({
        full_name: data?.full_name ?? user.user_metadata?.full_name ?? "",
        phone: data?.phone ?? user.user_metadata?.phone ?? "",
        location: data?.location ?? user.user_metadata?.location ?? "",
        role: data?.role ?? user.user_metadata?.role ?? "",
      });
      setMessage("");
    }
    void load();
    return () => { active = false; };
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage("");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { window.location.replace("/auth"); return; }
    const { error } = await supabase.from("profiles").update({ full_name: profile.full_name.trim(), phone: profile.phone.trim(), location: profile.location.trim() }).eq("id", user.id);
    setMessage(error ? `Could not save changes: ${error.message}` : "Account details saved.");
    setBusy(false);
  }

  return <main className="accountSettings"><header><a className="brand" href="/">TRIMEX <small>INC.</small></a><a className="button outline" href="/farmer">Back to dashboard</a></header><section><p className="eyebrow">Trimex account</p><h1>Account settings</h1><p className="accountLead">Keep your farmer profile and delivery location current so Trimex can tailor recommendations and fulfilment.</p>{message && <p className="authMessage" role="status">{message}</p>}<form className="accountForm" onSubmit={save}><label>Email address<input value={email} readOnly /></label><label>Account type<input value={profile.role || "Farmer"} readOnly /></label><label>Full name<input required value={profile.full_name} onChange={(event) => setProfile({ ...profile, full_name: event.target.value })} /></label><label>Phone number<input required value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} /></label><label>Farm location<input required value={profile.location} onChange={(event) => setProfile({ ...profile, location: event.target.value })} placeholder="County, town or farm location" /></label><button className="button lime" disabled={busy}>{busy ? "Saving…" : "Save account details"}</button></form></section></main>;
}
