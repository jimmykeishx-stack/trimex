"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const orderSteps = ["Order received", "Agent assigned", "Preparing your order", "Out for delivery", "Delivered"];

export default function FarmerDashboard() {
  const [name, setName] = useState("Farmer");
  const [location, setLocation] = useState("Add your farm location");

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !active) return;
      const { data: profile } = await supabase.from("profiles").select("full_name,location,onboarding_status").eq("id", user.id).maybeSingle();
      if (!active) return;
      if (profile?.onboarding_status && profile.onboarding_status !== "COMPLETED") { window.location.replace("/farmer/onboarding"); return; }
      if (profile?.full_name) setName(profile.full_name.split(" ")[0]);
      if (profile?.location) setLocation(profile.location);
    }
    void loadProfile();
    return () => { active = false; };
  }, []);

  return <main className="farmer"><aside><Link className="brand" href="/">TRIMEX <small>INC.</small></Link><p>FARMER PORTAL</p><Link className="selected" href="#overview">Dashboard</Link><Link href="/marketplace">Marketplace</Link><Link href="#orders">My orders</Link><Link href="#farm">My farm</Link><Link href="/ai">Trimex AI</Link><Link href="/blog">Journal</Link><footer><strong>{name}</strong><span>Farmer account</span><small>{location}</small><Link href="/account">Account settings</Link></footer></aside><section className="farmerMain" id="overview"><header><div><p className="eyebrow">Farmer dashboard</p><h1>Good morning, {name}.</h1><p>Manage your farm, source inputs and follow fulfilment from one place.</p></div><div className="farmerHeaderActions"><Link className="button lime" href="/marketplace">Shop inputs</Link><Link className="button outline" href="/ai">Ask Trimex AI</Link></div></header><section className="farmerAccountCards" id="farm"><article><p className="eyebrow">My farm</p><h2>{location}</h2><p>Keep your location up to date so recommendations can be tailored to your farm.</p><Link href="/account">Update farm profile</Link></article><article><p className="eyebrow">Crop planning</p><h2>Plan the next field activity.</h2><p>Use Trimex AI for crop identification, health observations and practical next steps.</p><Link href="/ai">Open Trimex AI</Link></article><article><p className="eyebrow">Marketplace</p><h2>Source what you need.</h2><p>Browse seeds, inputs, equipment and commodities available through Trimex.</p><Link href="/marketplace">Browse products</Link></article></section><section className="currentOrder" id="orders"><div className="orderBanner"><div><p className="eyebrow">Current order · demo preview</p><h2>Your inputs are being prepared.</h2><p>This sample order flow will be replaced by your live orders when order tracking is connected.</p></div><span className="deliveryTag">Estimated delivery<br /><strong>Today, by 4:30 PM</strong></span></div><div className="farmerTimeline">{orderSteps.map((step,index)=><div className={index<=2 ? "active" : ""} key={step}><i>{index<2 ? "✓" : index+1}</i><span>{step}</span></div>)}</div><div className="orderSummary"><img src="/white-maize.png" alt="Maize seed" /><div><p>DEMO ORDER</p><h3>Maize Seed H614 × 10</h3><span>KES 6,500 · Delivery to Maseno, Kisumu County</span></div><Link href="/marketplace">Shop again</Link></div></section><section className="farmerGrid"><article className="recommendations"><p className="eyebrow">Recommended for you</p><h2>Green Grams</h2><div><img src="/greengrams.png" alt="Green grams seeds" /><span><b>Seed · KES 420 / kg</b><small>Suitable for your next planting cycle.</small><Link href="/marketplace/seeds">View seeds</Link></span></div></article><article className="marketCard"><p className="eyebrow light">Markets</p><h2>Market opportunity starts with the farm.</h2><p>Explore crop markets, opportunities and produce intelligence as Trimex grows its connected network.</p><Link href="/markets">Explore markets</Link></article></section><section className="history"><div><p className="eyebrow">Order history</p><h2>Your recent activity.</h2></div><div className="historyRow"><span>Sample</span><strong>Maize Seed H614 × 10</strong><span>Demo</span><span>KES 6,500</span></div></section></section></main>;
}
