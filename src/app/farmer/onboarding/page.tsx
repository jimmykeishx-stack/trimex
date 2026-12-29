"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Taxonomy = { id: string; name: string; kind: string; parent_id: string | null };

export default function FarmerOnboarding() {
  const [step, setStep] = useState(1);
  const [userId, setUserId] = useState<string | null>(null);
  const [taxonomy, setTaxonomy] = useState<Taxonomy[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [form, setForm] = useState({ full_name: "", phone: "", country: "Kenya", county: "", sub_county: "", location: "", farm_name: "", size: "", size_unit: "ACRE", production_scale: "SMALL_SCALE", description: "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { window.location.replace("/auth"); return; }
      setUserId(user.id);
      const { data: profile } = await supabase.from("profiles").select("full_name,phone,country,county,sub_county,location").eq("id", user.id).maybeSingle();
      if (profile) setForm((current) => ({ ...current, ...profile }));
      const { data } = await supabase.from("agricultural_taxonomy").select("id,name,kind,parent_id").eq("kind", "ACTIVITY").eq("is_active", true).order("sort_order");
      setTaxonomy((data ?? []) as Taxonomy[]);
    })();
  }, []);

  async function finish() {
    if (!userId) return;
    setBusy(true); setMessage("");
    const { error: profileError } = await supabase.from("profiles").update({ full_name: form.full_name.trim(), phone: form.phone.trim(), country: form.country.trim(), county: form.county.trim(), sub_county: form.sub_county.trim(), location: form.location.trim(), onboarding_status: "COMPLETED", onboarding_step: 5 }).eq("id", userId);
    if (profileError) { setMessage("We could not save your profile. Please try again."); setBusy(false); return; }
    const { data: farm, error: farmError } = await supabase.from("farms").insert({ owner_id: userId, name: form.farm_name.trim() || null, country: form.country.trim(), county: form.county.trim() || null, sub_county: form.sub_county.trim() || null, location: form.location.trim() || null, size: form.size ? Number(form.size) : null, size_unit: form.size_unit, production_scale: form.production_scale, description: form.description.trim() || null }).select("id").single();
    if (farmError || !farm) { setMessage("Your profile was saved, but the farm could not be created. You can retry from your dashboard."); setBusy(false); return; }
    if (selected.length) await supabase.from("farm_activities").insert(selected.map((taxonomy_activity_id) => ({ farm_id: farm.id, taxonomy_activity_id })));
    window.location.replace("/farmer");
  }

  return <main className="onboarding"><header><a className="brand" href="/">TRIMEX <small>INC.</small></a><span>Farmer setup · Step {step} of 3</span></header><section><p className="eyebrow">Personalize your workspace</p><h1>Set up your farm workspace.</h1><p className="onboardingLead">You can change these details later. Trimex only shows management tools relevant to what you grow and keep.</p>{message && <p className="authMessage" role="status">{message}</p>}{step === 1 && <div className="onboardingForm"><h2>Your profile</h2><label>Full name<input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></label><label>Phone number<input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label><div className="formPair"><label>Country<input required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></label><label>County<input required value={form.county} onChange={(e) => setForm({ ...form, county: e.target.value })} /></label></div><label>Sub-county<input value={form.sub_county} onChange={(e) => setForm({ ...form, sub_county: e.target.value })} /></label><label>Farm location<input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label><button className="button lime" onClick={() => setStep(2)}>Continue</button></div>}{step === 2 && <div className="onboardingForm"><h2>Tell us about your farm</h2><label>Farm name<input value={form.farm_name} onChange={(e) => setForm({ ...form, farm_name: e.target.value })} placeholder="Optional" /></label><div className="formPair"><label>Farm size<input type="number" min="0" step="0.01" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} /></label><label>Unit<select value={form.size_unit} onChange={(e) => setForm({ ...form, size_unit: e.target.value })}><option value="ACRE">Acres</option><option value="HECTARE">Hectares</option><option value="SQ_METRE">Square metres</option></select></label></div><label>Production scale<select value={form.production_scale} onChange={(e) => setForm({ ...form, production_scale: e.target.value })}><option value="SUBSISTENCE">Subsistence</option><option value="SMALL_SCALE">Small-scale</option><option value="MEDIUM_SCALE">Medium-scale</option><option value="COMMERCIAL">Commercial</option><option value="LARGE_SCALE">Large-scale</option></select></label><label>Farm description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional" /></label><div className="onboardingActions"><button className="button outline" onClick={() => setStep(1)}>Back</button><button className="button lime" onClick={() => setStep(3)}>Continue</button></div></div>}{step === 3 && <div className="onboardingForm"><h2>What do you grow or keep?</h2><p className="onboardingHint">Select all that apply. We’ll use these activities to configure your workspace.</p>{taxonomy.length ? <div className="taxonomyGrid">{taxonomy.map((item) => <button type="button" className={selected.includes(item.id) ? "selected" : ""} key={item.id} onClick={() => setSelected((current) => current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id])}>{item.name}</button>)}</div> : <p className="emptyState">Agricultural activities are being prepared. You can finish your profile now and add activities later.</p>}<div className="onboardingActions"><button className="button outline" onClick={() => setStep(2)}>Back</button><button className="button lime" disabled={busy} onClick={() => void finish()}>{busy ? "Saving…" : "Finish setup"}</button></div></div>}</section></main>;
}
