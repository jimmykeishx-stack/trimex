"use client";
/* eslint-disable @next/next/no-img-element -- Local object URLs cannot use the image optimizer. */

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { AI_FIELDS, AI_GROUPS, MAX_AI_IMAGE_BYTES, isAIAnalysis, type AIAnalysis } from "@/lib/ai-shared";
import styles from "@/app/ai/ai.module.css";

export type FarmLocation = { id: string; name: string; location: string };

/** Tolerates earlier saved analyses and hides fields irrelevant to the subject. */
export function AnalysisFields({ analysis }: { analysis: Partial<AIAnalysis> }) {
  return <>{AI_GROUPS.map(({ title, fields }) => {
    const items = fields.flatMap((key) => {
      const value = analysis[key];
      const label = AI_FIELDS.find(([field]) => field === key)?.[1];
      return typeof value === "string" && value.trim() && label ? [{ key, label, value }] : [];
    });
    return items.length ? <section key={title}><h3>{title}</h3><dl>{items.map(({ key, label, value }) => <div key={key}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section> : null;
  })}</>;
}

export function AiAnalyzer({ onAnalysis, farms = [] }: { onAnalysis?: (analysis: AIAnalysis | null) => void; farms?: FarmLocation[] }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedFarm, setSelectedFarm] = useState("");

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    event.target.value = "";
    setAnalysis(null); onAnalysis?.(null);
    if (!selected) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type) || selected.size > MAX_AI_IMAGE_BYTES || !selected.size) {
      setFile(null); setPreview(""); setError("Choose a JPG, PNG or WebP image up to 4 MB."); return;
    }
    setError(""); setFile(selected); setPreview(URL.createObjectURL(selected));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || loading) return;
    setLoading(true); setError(""); setAnalysis(null); onAnalysis?.(null);
    try {
      const form = new FormData(); form.append("image", file);
      const farm = farms.find((item) => item.id === selectedFarm);
      if (farm) form.append("location", farm.location);
      const response = await fetch("/api/ai/analyze", { method: "POST", body: form });
      let data;
      try { data = await response.json(); }
      catch { throw new Error("The analysis service returned an unexpected response. Please try again."); }
      if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Unable to analyze the image.");
      if (!isAIAnalysis(data.analysis)) throw new Error("The analysis was incomplete. Please try again.");
      setAnalysis(data.analysis); onAnalysis?.(data.analysis);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to analyze the image. Please try again."); }
    finally { setLoading(false); }
  }

  return <section className={styles.workspace} aria-label="Analyze an image">
    <form onSubmit={submit} className={styles.form}>
      <p className={styles.eyebrow}>Visual analysis</p><h2>Start with a photo.</h2>
      <p>For the best result, use a well-lit image that shows the subject clearly.</p>
      <div className={styles.uploads}>
        <label className={styles.upload}>Take a photo<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={selectFile} disabled={loading} /></label>
        <label className={styles.upload}>Choose a photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectFile} disabled={loading} /></label>
      </div>
      <p className={styles.hint}>JPG, PNG or WebP, up to 4 MB.</p>
      {preview && <div className={styles.preview}><img src={preview} alt="Your selected agricultural subject" /><span>{file?.name}</span></div>}
      {farms.length > 0 && <label className={styles.location}>Farm location (optional)
        <select value={farms.some((farm) => farm.id === selectedFarm) ? selectedFarm : ""} onChange={(event) => setSelectedFarm(event.target.value)} disabled={loading}>
          <option value="">Do not use a farm location</option>
          {farms.map((farm) => <option key={farm.id} value={farm.id}>{farm.name} — {farm.location}</option>)}
        </select>
      </label>}
      <p className={styles.hint}>Trimex AI will analyze your image and any farm location you choose to include then provide insights. Trimex does not save images submitted here.</p>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <button type="submit" className={styles.submit} disabled={!file || loading}>{loading ? "Analyzing your photo…" : "Analyze photo ↗"}</button>
      <p className={styles.hint}>AI can make mistakes. Use these results as guidance and consult a qualified local expert before making treatment decisions.</p>
    </form>
    <div className={styles.results} aria-live="polite" aria-busy={loading}>
      <p className={styles.eyebrow}>Your analysis</p>
      {loading ? <p>Looking at your photo. This may take a moment.</p> : !analysis ? <p>Your results will appear here after you submit a photo.</p> : <><h2>{analysis.common_name || "Analysis"}</h2><AnalysisFields analysis={analysis} /></>}
    </div>
  </section>;
}
