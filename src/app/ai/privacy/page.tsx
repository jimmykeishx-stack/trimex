import type { Metadata } from "next";
import Link from "next/link";
import styles from "../ai.module.css";

export const metadata: Metadata = {
  title: "Trimex AI Privacy Notice",
  description: "How Trimex AI handles the information you submit for analysis.",
};

export default function AiPrivacyPage() {
  return <main className={styles.page}>
    <nav className={styles.nav} aria-label="Main navigation">
      <Link className="brand" href="/" aria-label="Trimex home">TRIMEX</Link>
      <div><Link href="/ai">Trimex AI</Link><Link href="/marketplace">Marketplace</Link><Link href="/auth">My account</Link></div>
    </nav>
    <header className={styles.intro}>
      <p className={styles.eyebrow}>Trimex intelligence</p>
      <h1>Trimex AI privacy notice.</h1>
      <p>How information submitted to Trimex AI is handled.</p>
    </header>
    <div className={styles.workspace}>
      <section className={styles.form} aria-labelledby="analysis-privacy">
        <h2 id="analysis-privacy">Photo analysis</h2>
        <p>When you request an analysis, your image is sent to OpenAI for processing. If you provide a location, it is also included to help tailor the analysis.</p>
        <p>Trimex does not save images submitted to Trimex AI. OpenAI processes the request under its own data handling policies. For details, see <a href="https://platform.openai.com/docs/guides/your-data">OpenAI&apos;s data controls documentation</a>.</p>
      </section>
      <section className={styles.results} aria-labelledby="saved-analysis-privacy">
        <h2 id="saved-analysis-privacy">Saved results</h2>
        <p>Farmers who are signed in may choose to save written analysis results to their account. Saved results do not include the uploaded photo.</p>
        <p>This notice describes Trimex AI. It is not a privacy notice for other Trimex services.</p>
      </section>
    </div>
  </main>;
}
