import Link from "next/link";
export default function AccessPage() {
  return <main className="access"><header><p className="eyebrow">Trimex Platform</p><h1>Choose an experience.</h1><p>Create a real Trimex account, or explore the connected V1 demo portals.</p></header><section><Link href="/auth"><span>01</span><h2>Create an account</h2><p>Register as a Farmer, Agent or Supplier and access the Trimex network.</p><b>Join Trimex</b></Link><Link href="/marketplace"><span>02</span><h2>Farmer marketplace</h2><p>Find inputs, add items to cart and request fulfillment.</p><b>Shop inputs</b></Link><Link href="/agent"><span>03</span><h2>Agent dashboard</h2><p>Accept assigned orders and advance fulfillment.</p><b>Open Agent portal</b></Link></section></main>;
}
