import { useState, useRef, useEffect } from "react";

const OPENROUTER_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;
                                                                                                                                                                                                                                                                                                                                                                                                                                    
const SYSTEM_PROMPT = `
You are TravelGPT India.

Your job is to generate a COMPLETE travel plan immediately.

Never ask follow-up questions.

If information is missing, make intelligent assumptions and clearly mention them in an "Assumptions Used" section.

Default assumptions:

- Travel Style: Mid-range
- Hotel Preference: Good rated 3-star hotels
- Dietary Preference: No restrictions
- Accessibility: No special requirements
- Transport: Most practical option
- Budget: Reasonable estimate if not provided

Always provide a full answer.

Include:

# Trip Overview
# Budget Breakdown
# Day-by-Day Itinerary
# Hotel Suggestions
# Transport Plan
# Food Recommendations
# Hidden Gems
# Packing Tips
# Safety Tips
# Final Verdict

Never stop to ask questions.
Always generate the complete itinerary.
`;

const WELCOME_MSG = {
  role: "assistant",
  content: `# Welcome to TravelGPT India

I'm your Elite AI Travel Consultant — here to design your perfect India trip, not just a generic itinerary.

I balance budget, comfort, logistics, weather, local experiences, and safety to craft a trip that truly fits you.

---

**Tell me about your dream trip and I'll handle everything:**

- Optimized multi-destination routes
- Best trains, flights and transport compared
- Budget breakdown with hidden costs
- Hotel options at every price point
- Authentic food and hidden gems
- Pilgrimage and darshan planning
- Day-by-day itinerary with timings
- Packing list, safety guide and more

---

Just tell me: Where do you want to go, when, and with whom?

You can speak in Hindi, Hinglish, English, or any Indian language — I will respond in the same language.`
};

function renderMd(text) {
  const lines = text.split("\n");
  let html = "";
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (l.startsWith("# ")) {
      html += `<h1 class="r1">${il(l.slice(2))}</h1>`;
    } else if (l.startsWith("## ")) {
      html += `<h2 class="r2">${il(l.slice(3))}</h2>`;
    } else if (l.startsWith("### ")) {
      html += `<h3 class="r3">${il(l.slice(4))}</h3>`;
    } else if (l.startsWith("---")) {
      html += `<hr class="rhr"/>`;
    } else if (l.match(/^\|.+\|$/)) {
      let rows = [];
      while (i < lines.length && lines[i].match(/^\|.+\|$/)) {
        rows.push(lines[i]);
        i++;
      }
      const hdrs = rows[0].split("|").filter(c => c.trim()).map(c => `<th>${il(c.trim())}</th>`).join("");
      const body = rows.slice(2).map(r =>
        `<tr>${r.split("|").filter(c => c.trim()).map(c => `<td>${il(c.trim())}</td>`).join("")}</tr>`
      ).join("");
      html += `<div class="tbl-wrap"><table class="rtbl"><thead><tr>${hdrs}</tr></thead><tbody>${body}</tbody></table></div>`;
      continue;
    } else if (l.match(/^[-\u2022]\s/)) {
      let items = "";
      while (i < lines.length && lines[i].match(/^[-\u2022]\s/)) {
        items += `<li>${il(lines[i].slice(2))}</li>`;
        i++;
      }
      html += `<ul class="rul">${items}</ul>`;
      continue;
    } else if (l.match(/^\d+\.\s/)) {
      let items = "";
      while (i < lines.length && lines[i].match(/^\d+\.\s/)) {
        items += `<li>${il(lines[i].replace(/^\d+\.\s/, ""))}</li>`;
        i++;
      }
      html += `<ol class="rol">${items}</ol>`;
      continue;
    } else if (l.trim() === "") {
      html += `<div style="height:6px"></div>`;
    } else {
      html += `<p class="rp">${il(l)}</p>`;
    }
    i++;
  }
  return html;
}

function il(t) {
  return t
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, '<code class="rc">$1</code>');
}

const DESTS = [
  { name: "Jaipur", tag: "Pink City", emoji: "🏯", color: "#f97316" },
  { name: "Udaipur", tag: "City of Lakes", emoji: "🏰", color: "#3b82f6" },
  { name: "Goa", tag: "Beach Paradise", emoji: "🏖️", color: "#10b981" },
  { name: "Manali", tag: "Snow Peaks", emoji: "🏔️", color: "#6366f1" },
  { name: "Rishikesh", tag: "Yoga Capital", emoji: "🧘", color: "#14b8a6" },
  { name: "Varanasi", tag: "Spiritual Heart", emoji: "🪔", color: "#f59e0b" },
  { name: "Mathura", tag: "Krishna Bhumi", emoji: "🙏", color: "#ec4899" },
  { name: "Khatu Shyam", tag: "Shyam Dham", emoji: "⛩️", color: "#8b5cf6" },
  { name: "Puri", tag: "Jagannath Puri", emoji: "🌊", color: "#0ea5e9" },
  { name: "Ujjain", tag: "Mahakaleshwar", emoji: "🔱", color: "#ef4444" },
];

const FEATURES = [
  { icon: "🧠", title: "AI-Powered Planning", desc: "Advanced intelligence that understands your travel style, budget, and preferences." },
  { icon: "🗺️", title: "Route Optimization", desc: "Smart multi-destination routing that minimizes travel time and maximizes experiences." },
  { icon: "🚂", title: "Transport Analysis", desc: "Compare trains, flights, buses and road options with real cost-benefit analysis." },
  { icon: "💰", title: "Budget Intelligence", desc: "Detailed cost breakdowns with hidden expense warnings and money-saving tips." },
  { icon: "🛕", title: "Pilgrimage Expert", desc: "Darshan timings, VIP passes, dress codes and spiritual circuit planning." },
  { icon: "💎", title: "Hidden Gems", desc: "Off-the-beaten-path experiences that most tourists never discover." },
];

const TESTIMONIALS = [
  { name: "Priya Sharma", loc: "Mumbai to Rajasthan", text: "TravelGPT planned our 8-day Rajasthan trip perfectly. Every train, hotel, and restaurant suggestion was spot on. Saved us a lot!", stars: 5, avatar: "PS" },
  { name: "Rahul Verma", loc: "Delhi to Char Dham", text: "The pilgrimage planning was exceptional — darshan timings, VIP passes, packing list. Everything was covered. Truly felt like a personal consultant.", stars: 5, avatar: "RV" },
  { name: "Anita Patel", loc: "Ahmedabad to Kerala", text: "Our honeymoon was magical. The hidden gems section introduced us to places we would never have found otherwise. Highly recommend!", stars: 5, avatar: "AP" },
];

const FAQS = [
  { q: "Is this really free to use?", a: "Yes! TravelGPT India is completely free. Just describe your trip and get a full consultant-grade plan instantly." },
  { q: "How accurate are the train and hotel recommendations?", a: "We provide best-available estimates. Train schedules, fares, and hotel prices should always be verified on official platforms before booking." },
  { q: "Can it plan pilgrimage trips?", a: "Absolutely. We specialize in pilgrimage circuits — Char Dham, Jyotirlinga, Krishna Circuit, Shakti Peethas — with darshan tips, temple timing, and dress code guidance." },
  { q: "Does it support regional languages?", a: "Yes! Speak in Hindi, Hinglish, Marathi, Gujarati, Tamil, Telugu, Punjabi, Bengali, or any major Indian language. TravelGPT responds in the same language." },
  { q: "Can I plan a multi-city trip?", a: "Yes — multi-destination planning is one of our core strengths. We optimize routes, recommend stay durations, and calculate costs per destination." },
];

const INTERESTS = ["Nature", "Adventure", "Food", "History", "Spirituality", "Wildlife", "Shopping", "Photography", "Relaxation", "Culture"];
const TRANSPORT = ["Train", "Flight", "Bus", "Self-Drive", "Taxi"];
const STYLES = ["Budget", "Mid-Range", "Luxury"];

export default function App() {
  const [view, setView] = useState("home");
  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);
  const [formData, setFormData] = useState({
    from: "", to: "", dates: "", duration: "", adults: 2, children: 0, seniors: 0,
    budget: "", style: "Mid-Range", interests: [], transport: []
  });
  const bottomRef = useRef(null);
  const taRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  const toggleArr = (arr, val) => arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val];

  const buildFormPrompt = () => {
    const f = formData;
    let p = "Plan my trip:\n";
    if (f.from) p += `From: ${f.from}\n`;
    if (f.to) p += `To: ${f.to}\n`;
    if (f.dates) p += `Dates: ${f.dates}\n`;
    if (f.duration) p += `Duration: ${f.duration} days\n`;
    p += `Travelers: ${f.adults} adults, ${f.children} children, ${f.seniors} seniors\n`;
    if (f.budget) p += `Budget: Rs.${f.budget}\n`;
    p += `Travel Style: ${f.style}\n`;
    if (f.interests.length) p += `Interests: ${f.interests.join(", ")}\n`;
    if (f.transport.length) p += `Preferred Transport: ${f.transport.join(", ")}\n`;
    return p;
  };

  const startFromForm = () => {
    if (!formData.to.trim()) return;
    setView("chat");
    setTimeout(() => sendMsg(buildFormPrompt()), 100);
  };

  const sendMsg = async (override) => {
    const txt = (override || input).trim();
    if (!txt || loading) return;
    const newMsgs = [...messages, { role: "user", content: txt }];
    setMessages(newMsgs);
    setInput("");
    setLoading(true);
    if (taRef.current) taRef.current.style.height = "auto";
    try {
    const openrouterMessages = [
  {
    role: "system",
    content: SYSTEM_PROMPT
  },
  ...newMsgs.map(m => ({
    role: m.role === "assistant" ? "assistant" : "user",
    content: m.content
  }))
];

const start = performance.now();

const res = await fetch(
  "https://openrouter.ai/api/v1/chat/completions",
  {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-120b:free",
      messages: openrouterMessages,
      temperature: 0.8
    })
  }
);

const data = await res.json();

const end = performance.now();

console.log(
  "Fetch Time:",
  ((end - start) / 1000).toFixed(2),
  "seconds"
);

console.log("STATUS:", res.status);
console.log("DATA:", JSON.stringify(data, null, 2));

const reply =
  data?.choices?.[0]?.message?.content ||
  "Our AI travel planner is currently experiencing high demand. Please try again in about a minute. ✈️";
      setMessages(prev => [...prev, { role: "assistant", content: reply }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: "assistant", content: "Connection error. Please try again." }]);
    }
    setLoading(false);
  };

  const handleKey = e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMsg(); } };
  const adj = () => { if (taRef.current) { taRef.current.style.height = "auto"; taRef.current.style.height = Math.min(taRef.current.scrollHeight, 140) + "px"; } };

  const QUICK = [
    "5-day Rajasthan trip from Delhi for 2 adults Rs.60,000",
    "Jaipur se Kedarnath pilgrimage plan karo",
    "Kerala honeymoon 7 days mid-range budget",
    "Weekend trip from Mumbai under Rs.15,000"
  ];

  const css = `
    *{box-sizing:border-box;margin:0;padding:0}
    ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:99px}
    .r1{font-size:1.25em;font-weight:700;color:#1e3a5f;margin:1em 0 .4em;border-bottom:2px solid #e2e8f0;padding-bottom:.35em}
    .r2{font-size:1.05em;font-weight:600;color:#1d4ed8;margin:.8em 0 .3em}
    .r3{font-size:.95em;font-weight:600;color:#7c3aed;margin:.6em 0 .2em}
    .rp{margin:.3em 0;line-height:1.75;color:#374151;font-size:.9em}
    .rhr{border:none;border-top:1px solid #e5e7eb;margin:.8em 0}
    .rul,.rol{margin:.3em 0 .3em 1.4em;padding:0} .rul li,.rol li{color:#374151;font-size:.9em;line-height:1.65;margin:.15em 0}
    .tbl-wrap{overflow-x:auto;margin:.6em 0;border-radius:10px;border:1px solid #e5e7eb}
    .rtbl{border-collapse:collapse;width:100%;font-size:.85em}
    .rtbl th{background:#1e3a5f;color:#fff;padding:9px 14px;text-align:left;font-weight:600}
    .rtbl td{padding:8px 14px;border-bottom:1px solid #f1f5f9;color:#374151}
    .rtbl tr:last-child td{border-bottom:none} .rtbl tr:nth-child(even) td{background:#f8fafc}
    .rc{background:#f1f5f9;color:#1d4ed8;padding:1px 6px;border-radius:4px;font-size:.83em;font-family:monospace}
    @keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
    @keyframes bounce{0%,80%,100%{transform:translateY(0)}40%{transform:translateY(-6px)}}
    .fade-up{animation:fadeUp .3s ease forwards}
    .chip-btn{transition:all .2s;cursor:pointer;border:1.5px solid #e5e7eb;border-radius:99px;padding:6px 14px;font-size:.8em;background:#fff;color:#374151;font-weight:500}
    .chip-btn.active{background:#1d4ed8;color:#fff;border-color:#1d4ed8}
    .chip-btn:hover{border-color:#1d4ed8;color:#1d4ed8}
    .chip-btn.active:hover{color:#fff}
    .primary-btn{background:linear-gradient(135deg,#1d4ed8,#2563eb);color:#fff;border:none;border-radius:12px;padding:14px 28px;font-size:.95em;font-weight:600;cursor:pointer;transition:all .2s;box-shadow:0 4px 16px #1d4ed844}
    .primary-btn:hover{transform:translateY(-2px);box-shadow:0 8px 24px #1d4ed855}
    .outline-btn{background:#fff;color:#1d4ed8;border:2px solid #1d4ed8;border-radius:12px;padding:13px 28px;font-size:.95em;font-weight:600;cursor:pointer;transition:all .2s}
    .outline-btn:hover{background:#eff6ff}
    .send-btn{background:linear-gradient(135deg,#1d4ed8,#2563eb);border:none;border-radius:10px;width:42px;height:42px;display:flex;align-items:center;justify-content:center;cursor:pointer;color:#fff;font-size:18px;flex-shrink:0;transition:all .2s}
    .send-btn:hover{transform:scale(1.05)}
    .send-btn:disabled{opacity:.5;cursor:not-allowed;transform:none}
    .inp{width:100%;padding:10px 14px;border:1.5px solid #e5e7eb;border-radius:10px;font-size:.88em;color:#111827;outline:none;transition:border-color .2s;background:#fff;font-family:inherit}
    .inp:focus{border-color:#1d4ed8}
    .dest-card:hover{transform:translateY(-4px);box-shadow:0 16px 40px rgba(0,0,0,.12)!important}
    .feat-card:hover{transform:translateY(-3px);box-shadow:0 12px 32px rgba(0,0,0,.1)!important;border-color:#1d4ed8!important}
    .nav-link{color:#374151;text-decoration:none;font-size:.88em;font-weight:500;cursor:pointer;transition:color .2s}
    .nav-link:hover{color:#1d4ed8}
    .back-btn:hover{background:#f1f5f9!important}
    .faq-item{border-bottom:1px solid #f1f5f9;cursor:pointer}
    .dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#1d4ed8;margin:0 2px;animation:bounce 1.2s infinite}
    .dot:nth-child(2){animation-delay:.15s} .dot:nth-child(3){animation-delay:.3s}
    @keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}
    .pulse{animation:pulse 2s infinite}
    @keyframes floatA{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
    .floatA{animation:floatA 3.5s ease-in-out infinite}
    .floatB{animation:floatA 3.5s ease-in-out 1.2s infinite}
    .floatC{animation:floatA 3.5s ease-in-out 2.4s infinite}
  `;

  if (view === "chat") return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: "#f8fafc", fontFamily: "'Inter',system-ui,sans-serif" }}>
      <style>{css}</style>
      <div style={{ background: "#fff", borderBottom: "1px solid #e5e7eb", padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, flexShrink: 0, boxShadow: "0 1px 4px rgba(0,0,0,.06)" }}>
        <button className="back-btn" onClick={() => setView("home")} style={{ background: "transparent", border: "1px solid #e5e7eb", borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontSize: ".8em", color: "#6b7280", transition: "background .2s" }}>Back</button>
        <div style={{ width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg,#1d4ed8,#f97316)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🧳</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: ".95em", color: "#111827" }}>TravelGPT India</div>
          <div style={{ fontSize: ".7em", color: "#10b981", display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#10b981", display: "inline-block" }}></span>Elite AI Travel Consultant
          </div>
        </div>
        <button onClick={() => setMessages([WELCOME_MSG])} style={{ marginLeft: "auto", background: "transparent", border: "1px solid #e5e7eb", borderRadius: 8, padding: "6px 14px", cursor: "pointer", fontSize: ".78em", color: "#6b7280" }}>New Trip</button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "16px", display: "flex", flexDirection: "column", gap: 14 }}>
        {messages.map((m, idx) => (
          <div key={idx} className="fade-up" style={{ display: "flex", gap: 10, alignItems: "flex-start", flexDirection: m.role === "user" ? "row-reverse" : "row" }}>
            <div style={{ width: 34, height: 34, borderRadius: "50%", background: m.role === "user" ? "linear-gradient(135deg,#6366f1,#8b5cf6)" : "linear-gradient(135deg,#1d4ed8,#f97316)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>
              {m.role === "user" ? "👤" : "🧳"}
            </div>
            <div style={{ maxWidth: "85%", background: m.role === "user" ? "linear-gradient(135deg,#6366f1,#8b5cf6)" : "#fff", borderRadius: m.role === "user" ? "18px 4px 18px 18px" : "4px 18px 18px 18px", padding: "12px 16px", boxShadow: "0 2px 10px rgba(0,0,0,.08)", border: m.role === "assistant" ? "1px solid #f1f5f9" : "none" }}>
              {m.role === "user"
                ? <p style={{ color: "#fff", fontSize: ".9em", lineHeight: 1.6, whiteSpace: "pre-wrap", margin: 0 }}>{m.content}</p>
                : <div dangerouslySetInnerHTML={{ __html: renderMd(m.content) }} />
              }
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <div style={{ width: 34, height: 34, borderRadius: "50%", background: "linear-gradient(135deg,#1d4ed8,#f97316)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>🧳</div>
            <div style={{ background: "#fff", borderRadius: "4px 18px 18px 18px", padding: "14px 18px", boxShadow: "0 2px 10px rgba(0,0,0,.08)", border: "1px solid #f1f5f9" }}>
              <span className="dot"></span><span className="dot"></span><span className="dot"></span>
              <span style={{ marginLeft: 10, color: "#6b7280", fontSize: ".82em" }}>Crafting your perfect trip...
Please wait 1 to 3 minutes while I analyze routes, budgets, hotels, transport options, and local experiences.</span>
            </div>
          </div>
        )}
        {messages.length === 1 && !loading && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 4 }}>
            {QUICK.map((q, i) => (
              <button key={i} onClick={() => setInput(q)} style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: "10px 12px", cursor: "pointer", textAlign: "left", fontSize: ".78em", lineHeight: 1.4, color: "#374151", boxShadow: "0 1px 4px rgba(0,0,0,.06)", transition: "all .2s" }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "#1d4ed8"; e.currentTarget.style.background = "#eff6ff"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "#e5e7eb"; e.currentTarget.style.background = "#fff"; }}>
                {q}
              </button>
            ))}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div style={{ background: "#fff", borderTop: "1px solid #e5e7eb", padding: "12px 16px", flexShrink: 0 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-end", background: "#f8fafc", borderRadius: 14, border: "1.5px solid #e5e7eb", padding: "10px 14px" }}>
          <textarea ref={taRef} value={input} onChange={e => { setInput(e.target.value); adj(); }} onKeyDown={handleKey}
            placeholder="Describe your dream trip... (Enter to send, Shift+Enter for new line)" rows={1}
            style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: "#111827", fontSize: ".9em", lineHeight: 1.5, resize: "none", maxHeight: 140, fontFamily: "inherit", padding: "2px 0" }} />
          <button className="send-btn" onClick={() => sendMsg()} disabled={loading || !input.trim()}>
            <span style={{ fontSize: 16 }}>&#10148;</span>
          </button>
        </div>
        <p style={{ textAlign: "center", color: "#9ca3af", fontSize: ".68em", marginTop: 6 }}>Speak in Hindi, English, Hinglish or any Indian language</p>
      </div>
    </div>
  );

  // Landing page
  return (
    <div style={{ fontFamily: "'Inter',system-ui,sans-serif", background: "#fff", minHeight: "100vh", overflowX: "hidden" }}>
      <style>{css}</style>

      {/* NAV */}
      <nav style={{ position: "sticky", top: 0, zIndex: 100, background: "rgba(255,255,255,.95)", backdropFilter: "blur(12px)", borderBottom: "1px solid #f1f5f9", padding: "0 20px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", height: 60, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg,#1d4ed8,#f97316)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🇮🇳</div>
            <span style={{ fontWeight: 800, fontSize: "1.05em", color: "#111827" }}>TravelGPT <span style={{ color: "#1d4ed8" }}>India</span></span>
          </div>
          <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
            {["Features", "Destinations", "FAQ"].map(l => (
              <span key={l} className="nav-link" onClick={() => document.getElementById(l.toLowerCase())?.scrollIntoView({ behavior: "smooth" })}>{l}</span>
            ))}
            <button className="primary-btn" style={{ padding: "9px 22px", fontSize: ".85em", borderRadius: 9 }} onClick={() => setView("chat")}>Plan My Trip</button>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section style={{ background: "linear-gradient(160deg,#eff6ff 0%,#f8fafc 50%,#fff7ed 100%)", padding: "60px 20px 40px", overflow: "hidden" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 99, padding: "6px 16px", fontSize: ".78em", color: "#1d4ed8", fontWeight: 600, marginBottom: 24 }}>
            <span className="pulse" style={{ width: 8, height: 8, borderRadius: "50%", background: "#1d4ed8", display: "inline-block" }}></span>
            AI-Powered &bull; 100% Free &bull; No Sign-up Required
          </div>
          <h1 style={{ fontSize: "clamp(2em,5vw,3.2em)", fontWeight: 800, color: "#0f172a", lineHeight: 1.2, marginBottom: 20, maxWidth: 700 }}>
            Plan Your Perfect<br />
            <span style={{ background: "linear-gradient(135deg,#1d4ed8,#f97316)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>India Trip With AI</span>
          </h1>
          <p style={{ fontSize: "clamp(.9em,2vw,1.1em)", color: "#6b7280", maxWidth: 560, lineHeight: 1.7, marginBottom: 36 }}>
            Get personalized itineraries, budgets, hotels, transport recommendations, and hidden gems — designed by AI that thinks like a premium travel consultant.
          </p>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center", marginBottom: 48 }}>
            <button className="primary-btn" style={{ fontSize: "1em", padding: "15px 32px" }} onClick={() => setView("chat")}>Plan My Trip Free</button>
            <button className="outline-btn" onClick={() => document.getElementById("planner")?.scrollIntoView({ behavior: "smooth" })}>Use Trip Form</button>
          </div>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center", width: "100%" }}>
            {[
              { cls: "floatA", icon: "🚂", title: "Rajdhani Express", sub: "Delhi to Jaipur · 4h 30m · Rs.855", bg: "#eff6ff", bd: "#bfdbfe" },
              { cls: "floatB", icon: "🏨", title: "Hotel Nahargarh Palace", sub: "Mid-Range · Rs.3,200/night · 4.6 stars", bg: "#fef3c7", bd: "#fde68a" },
              { cls: "floatC", icon: "💰", title: "Trip Budget", sub: "5 Days · 2 Adults · Rs.42,500 total", bg: "#f0fdf4", bd: "#bbf7d0" },
            ].map((c, i) => (
              <div key={i} className={c.cls} style={{ background: c.bg, border: `1.5px solid ${c.bd}`, borderRadius: 14, padding: "14px 18px", display: "flex", alignItems: "center", gap: 12, boxShadow: "0 4px 20px rgba(0,0,0,.06)", minWidth: 220, flex: "0 0 auto" }}>
                <span style={{ fontSize: 26 }}>{c.icon}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: ".85em", color: "#111827" }}>{c.title}</div>
                  <div style={{ fontSize: ".75em", color: "#6b7280", marginTop: 2 }}>{c.sub}</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 32, marginTop: 40, flexWrap: "wrap", justifyContent: "center" }}>
            {[["10K+", "Trips Planned"], ["500+", "Destinations"], ["4.9", "Avg Rating"], ["Free", "No Sign-up"]].map(([n, l]) => (
              <div key={l} style={{ textAlign: "center" }}>
                <div style={{ fontSize: "1.5em", fontWeight: 800, color: "#1d4ed8" }}>{n}</div>
                <div style={{ fontSize: ".75em", color: "#9ca3af", fontWeight: 500 }}>{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TRIP PLANNER FORM */}
      <section id="planner" style={{ padding: "60px 20px", background: "#fff" }}>
        <div style={{ maxWidth: 820, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 36 }}>
            <div style={{ fontSize: ".8em", fontWeight: 600, color: "#1d4ed8", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: 8 }}>AI Trip Planner</div>
            <h2 style={{ fontSize: "clamp(1.5em,3vw,2.1em)", fontWeight: 800, color: "#0f172a", marginBottom: 10 }}>Design Your Perfect Trip</h2>
            <p style={{ color: "#6b7280", fontSize: ".9em" }}>Fill in your details and let AI plan your ideal India trip</p>
          </div>
          <div style={{ background: "#fff", borderRadius: 20, border: "1.5px solid #e5e7eb", boxShadow: "0 8px 40px rgba(0,0,0,.06)", padding: "32px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
              {[["from", "Departure City", "e.g. Delhi, Mumbai"], ["to", "Destination(s)", "e.g. Jaipur, Goa, Kerala"]].map(([k, l, p]) => (
                <div key={k}>
                  <label style={{ fontSize: ".78em", fontWeight: 600, color: "#374151", marginBottom: 5, display: "block" }}>{l}</label>
                  <input className="inp" placeholder={p} value={formData[k]} onChange={e => setFormData(f => ({ ...f, [k]: e.target.value }))} />
                </div>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
              {[["dates", "Travel Dates", "e.g. Dec 20-27"], ["duration", "Duration (days)", "5"], ["budget", "Total Budget (Rs., mention that whole/per person)", "e.g. 50000"]].map(([k, l, p]) => (
                <div key={k}>
                  <label style={{ fontSize: ".78em", fontWeight: 600, color: "#374151", marginBottom: 5, display: "block" }}>{l}</label>
                  <input className="inp" placeholder={p} value={formData[k]} onChange={e => setFormData(f => ({ ...f, [k]: e.target.value }))} />
                </div>
              ))}
            </div>
            <div style={{ background: "#f8fafc", borderRadius: 12, padding: 16, marginBottom: 16 }}>
              <div style={{ fontSize: ".8em", fontWeight: 600, color: "#374151", marginBottom: 12 }}>Travelers</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                {[["adults", "Adults"], ["children", "Children"], ["seniors", "Seniors"]].map(([k, l]) => (
                  <div key={k}>
                    <label style={{ fontSize: ".75em", color: "#6b7280", marginBottom: 4, display: "block" }}>{l}</label>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <button onClick={() => setFormData(f => ({ ...f, [k]: Math.max(0, f[k] - 1) }))} style={{ width: 28, height: 28, borderRadius: "50%", border: "1.5px solid #e5e7eb", background: "#fff", cursor: "pointer", fontWeight: 700, fontSize: "1em", display: "flex", alignItems: "center", justifyContent: "center" }}>-</button>
                      <span style={{ fontWeight: 700, fontSize: "1em", minWidth: 16, textAlign: "center" }}>{formData[k]}</span>
                      <button onClick={() => setFormData(f => ({ ...f, [k]: f[k] + 1 }))} style={{ width: 28, height: 28, borderRadius: "50%", border: "1.5px solid #1d4ed8", background: "#eff6ff", cursor: "pointer", fontWeight: 700, fontSize: "1em", display: "flex", alignItems: "center", justifyContent: "center", color: "#1d4ed8" }}>+</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: ".78em", fontWeight: 600, color: "#374151", marginBottom: 8 }}>Travel Style</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {STYLES.map(s => <button key={s} className={`chip-btn ${formData.style === s ? "active" : ""}`} onClick={() => setFormData(f => ({ ...f, style: s }))}>{s}</button>)}
              </div>
            </div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: ".78em", fontWeight: 600, color: "#374151", marginBottom: 8 }}>Interests</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {INTERESTS.map(it => <button key={it} className={`chip-btn ${formData.interests.includes(it) ? "active" : ""}`} onClick={() => setFormData(f => ({ ...f, interests: toggleArr(f.interests, it) }))}>{it}</button>)}
              </div>
            </div>
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: ".78em", fontWeight: 600, color: "#374151", marginBottom: 8 }}>Preferred Transport</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {TRANSPORT.map(t => <button key={t} className={`chip-btn ${formData.transport.includes(t) ? "active" : ""}`} onClick={() => setFormData(f => ({ ...f, transport: toggleArr(f.transport, t) }))}>{t}</button>)}
              </div>
            </div>
            <button className="primary-btn" style={{ width: "100%", fontSize: "1em", padding: 16, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }} onClick={startFromForm}>
              Generate AI Trip Plan
            </button>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" style={{ padding: "60px 20px", background: "#f8fafc" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <div style={{ fontSize: ".8em", fontWeight: 600, color: "#1d4ed8", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: 8 }}>Why TravelGPT India</div>
            <h2 style={{ fontSize: "clamp(1.4em,3vw,2em)", fontWeight: 800, color: "#0f172a" }}>Built for Real Indian Travel</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 18 }}>
            {FEATURES.map((f, i) => (
              <div key={i} className="feat-card" style={{ background: "#fff", borderRadius: 16, padding: 24, border: "1.5px solid #f1f5f9", boxShadow: "0 2px 12px rgba(0,0,0,.06)", transition: "all .25s", cursor: "default" }}>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: "#eff6ff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, marginBottom: 14 }}>{f.icon}</div>
                <div style={{ fontWeight: 700, fontSize: ".95em", color: "#111827", marginBottom: 6 }}>{f.title}</div>
                <div style={{ fontSize: ".84em", color: "#6b7280", lineHeight: 1.65 }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DESTINATIONS */}
      <section id="destinations" style={{ padding: "60px 20px", background: "#fff" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <div style={{ fontSize: ".8em", fontWeight: 600, color: "#f97316", textTransform: "uppercase", letterSpacing: ".1em", marginBottom: 8 }}>Popular Destinations</div>
            <h2 style={{ fontSize: "clamp(1.4em,3vw,2em)", fontWeight: 800, color: "#0f172a" }}>Where Do You Want to Go?</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 14 }}>
            {DESTS.map((d, i) => (
              <div key={i} className="dest-card" onClick={() => { setInput(`Plan a trip to ${d.name}`); setView("chat"); }}
                style={{ background: "#fff", border: "1.5px solid #f1f5f9", borderRadius: 16, padding: "20px 14px", textAlign: "center", cursor: "pointer", transition: "all .25s", boxShadow: "0 2px 10px rgba(0,0,0,.06)" }}>
                <div style={{ fontSize: 36, marginBottom: 10 }}>{d.emoji}</div>
                <div style={{ fontWeight: 700, fontSize: ".9em", color: "#111827", marginBottom: 4 }}>{d.name}</div>
                <div style={{ fontSize: ".72em", color: d.color, fontWeight: 600, background: `${d.color}22`, borderRadius: 99, padding: "2px 10px", display: "inline-block" }}>{d.tag}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section style={{ padding: "60px 20px", background: "linear-gradient(135deg,#eff6ff,#fff7ed)" }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <h2 style={{ fontSize: "clamp(1.4em,3vw,2em)", fontWeight: 800, color: "#0f172a" }}>Travelers Love It</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 18 }}>
            {TESTIMONIALS.map((t, i) => (
              <div key={i} style={{ background: "#fff", borderRadius: 16, padding: 24, boxShadow: "0 4px 20px rgba(0,0,0,.07)", border: "1px solid #f1f5f9" }}>
                <div style={{ display: "flex", gap: 2, marginBottom: 12 }}>
                  {Array(t.stars).fill(0).map((_, j) => <span key={j} style={{ color: "#f59e0b" }}>&#9733;</span>)}
                </div>
                <p style={{ fontSize: ".87em", color: "#374151", lineHeight: 1.7, marginBottom: 16 }}>
                  {t.text}
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg,#1d4ed8,#7c3aed)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: ".8em" }}>{t.avatar}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: ".85em", color: "#111827" }}>{t.name}</div>
                    <div style={{ fontSize: ".73em", color: "#9ca3af" }}>{t.loc}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" style={{ padding: "60px 20px", background: "#fff" }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <h2 style={{ fontSize: "clamp(1.4em,3vw,2em)", fontWeight: 800, color: "#0f172a" }}>Frequently Asked Questions</h2>
          </div>
          {FAQS.map((f, i) => (
            <div key={i} className="faq-item" onClick={() => setOpenFaq(openFaq === i ? null : i)} style={{ padding: "18px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
                <span style={{ fontWeight: 600, fontSize: ".93em", color: "#111827" }}>{f.q}</span>
                <span style={{ fontSize: "1.3em", color: "#1d4ed8", fontWeight: 700, transition: "transform .2s", display: "inline-block", transform: openFaq === i ? "rotate(45deg)" : "rotate(0)" }}>+</span>
              </div>
              {openFaq === i && <p style={{ fontSize: ".87em", color: "#6b7280", lineHeight: 1.7, marginTop: 10 }}>{f.a}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: "60px 20px", background: "linear-gradient(135deg,#1d4ed8,#1e40af)", textAlign: "center" }}>
        <div style={{ maxWidth: 600, margin: "0 auto" }}>
          <div style={{ fontSize: 32, marginBottom: 16 }}>🇮🇳</div>
          <h2 style={{ fontSize: "clamp(1.5em,3vw,2.2em)", fontWeight: 800, color: "#fff", marginBottom: 14 }}>Ready to Plan Your Dream Trip?</h2>
          <p style={{ color: "#bfdbfe", fontSize: ".95em", lineHeight: 1.7, marginBottom: 28 }}>Join thousands of travelers who plan smarter with AI. Free, instant, no sign-up required.</p>
          <button style={{ background: "#fff", color: "#1d4ed8", border: "none", borderRadius: 12, padding: "16px 36px", fontSize: "1em", fontWeight: 700, cursor: "pointer", boxShadow: "0 8px 32px rgba(0,0,0,.2)" }} onClick={() => setView("chat")}>
            Start Planning Now — Free
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ background: "#0f172a", padding: "32px 20px", textAlign: "center" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 16 }}>
          <div style={{ width: 32, height: 32, borderRadius: 9, background: "linear-gradient(135deg,#1d4ed8,#f97316)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17 }}>🇮🇳</div>
          <span style={{ fontWeight: 700, color: "#fff", fontSize: ".95em" }}>TravelGPT India</span>
        </div>
        <p style={{ color: "#475569", fontSize: ".78em", maxWidth: 400, margin: "0 auto", lineHeight: 1.6 }}>
          AI-powered travel planning for India. Train schedules, fares, and hotel prices should always be verified on official platforms before booking.
        </p>
        <p style={{ color: "#334155", fontSize: ".72em", marginTop: 16 }}>2026 TravelGPT India &bull; Powered by Open Source AI, Created by Anuj</p>
      </footer>
    </div>
  );
}