import Link from "next/link";
const layers = [
  ["01", "Inputs", "Access agricultural inputs through a connected fulfilment network."],
  ["02", "Services", "Bring practical agricultural services closer to every farm."],
  ["03", "Markets", "Connect production to buyers, demand and market opportunity."],
  ["04", "Trade", "Aggregate and move commodities into larger markets."],
];

export default function AboutPage() {
  return <main>
    <section className="hero" id="top"><video className="video" autoPlay loop muted playsInline aria-hidden="true"><source src="/hero-page.mp4" type="video/mp4" /></video><div className="veil" />

      <div className="heroCopy"><p className="eyebrow light">African agricultural infrastructure</p><h1>Feeding Africa<br />and the World.</h1><p>Trimex connects farmers, suppliers, agents, services and markets through one intelligent agricultural network.</p><div className="actions"><Link className="button lime" href="/platform">Explore the platform</Link><Link className="lineLink" href="/auth">Create account</Link></div></div><div className="heroFoot"><span>SCROLL TO DISCOVER</span><span>NAIROBI · KENYA</span></div>
    </section>
    <section className="section intro" id="platform"><p className="eyebrow">The Trimex platform</p><div className="introGrid"><h2>Building the digital infrastructure for African agriculture.</h2><p>Africa&apos;s agricultural economy is massive. Its infrastructure is fragmented. Trimex is building the connected layer that lets people, products and opportunity move with greater confidence.</p></div><div className="stats"><div><b>One</b><span>connected platform</span></div><div><b>Five</b><span>agricultural layers</span></div><div><b>Built for</b><span>millions of farmers</span></div></div></section>
    <section className="section network" id="network"><p className="eyebrow light">The network</p><h2>One network. Multiple layers of agriculture.</h2><div className="diagram"><span>FARMERS</span><span>AGENTS</span><strong>TRIMEX<small>PLATFORM</small></strong><span>SUPPLIERS</span><span>SERVICES</span><span>MARKETS</span><span>TRADE</span></div><p className="caption">A connected system where every part of agriculture can work more intelligently together.</p></section>
    <section className="section"><div className="heading"><div><p className="eyebrow">Built to connect</p><h2>Technology across the agricultural value chain.</h2></div><p>Designed for the work happening now, and the agricultural economy Africa is building next.</p></div><div className="layers">{layers.map(([number, title, body]) => <article key={title}><span>{number}</span><h3><Link style={{ fontSize: "inherit" }} href={title === "Markets" || title === "Trade" ? "/markets" : "/platform"}>{title}</Link></h3><p>{body}</p></article>)}</div></section>
    <section className="section markets" id="markets"><p className="eyebrow">Markets & trade</p><div className="marketGrid"><div><h2>Connecting agricultural production to opportunity.</h2><p>From the farm gate to larger markets, Trimex enables the movement of produce, information and trust.</p><Link className="button dark" href="/markets">Explore markets</Link></div><div className="flow">Farmer <i>↓</i> Production <i>↓</i> Aggregation <i>↓</i> Trade <i>↓</i> Buyer</div></div></section>
    <section className="section journal" id="journal"><div className="heading"><div><p className="eyebrow">Trimex Journal</p><h2>Ideas, intelligence and stories shaping African agriculture.</h2></div><Link className="lineLink darkLink" href="/blog">Explore the Journal</Link></div></section>
    <section className="final" id="partner"><p className="eyebrow light">Trimex Inc.</p><h2>The future of African agriculture will be connected.</h2><p>Trimex is building the network.</p><Link className="button lime" href="/auth">Create account</Link></section><footer><Link className="brand" href="/">TRIMEX <small>INC.</small></Link><span>© 2026 Trimex Inc.</span><span>Feeding Africa and the World.</span></footer>
  </main>;
}
