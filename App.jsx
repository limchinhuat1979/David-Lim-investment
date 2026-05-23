import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, XAxis, YAxis,
  BarChart, Bar, Legend
} from "recharts";
import { INIT_BROKERS, INIT_HISTORY, FX as INIT_FX, PIE_PALETTE, BROKER_COLORS } from "./data.js";

/* ─── THEME ─────────────────────────────────────────────────────────────── */
const T = {
  bg:"#070b14", surface:"#0d1321", card:"#111827", border:"#1a2744",
  accent:"#38bdf8", green:"#34d399", red:"#f87171", gold:"#fbbf24",
  purple:"#a78bfa", orange:"#fb923c", pink:"#f472b6",
  text:"#f1f5f9", muted:"#64748b", dim:"#1e3a5f",
};

/* ─── HELPERS ────────────────────────────────────────────────────────────── */
const toSGD   = (val, cur, fx) => val * (fx[cur] ?? 1);
const fmt     = n => "S$" + Math.round(n).toLocaleString();
const fmtRaw  = (n, cur) => {
  const sym = cur === "SGD" ? "S$" : cur === "HKD" ? "HK$" : cur === "GBP" ? "£" : cur === "GBp" ? "p" : "US$";
  return sym + Number(n).toFixed(3);
};
const hVal    = (h, fx) => toSGD(h.units * h.currentPrice, h.currency, fx);
const bTotal  = (b, fx) => b.holdings.reduce((s, h) => s + hVal(h, fx), 0);
const uid     = () => Math.random().toString(36).slice(2, 9);

/* ─── LSE / EXCHANGE NORMALISATION ──────────────────────────────────────── */
// Yahoo Finance uses different suffixes for exchanges.
// LSE stocks trade in GBp (pence) → divide by 100 → GBP, then convert.
// We detect LSE by .L suffix and auto-set currency to GBp.
const LSE_SUFFIX   = /\.L$/i;
const normaliseSymbol = sym => {
  // VWRA, CSPX etc on LSE → append .L if user typed without it and it's a known LSE ETF
  return sym.trim().toUpperCase();
};

/* ─── LIVE PRICE FETCH ───────────────────────────────────────────────────── */
// Uses allorigins CORS proxy → Yahoo Finance v8 chart endpoint
const fetchPrice = async (symbol) => {
  if (!symbol) return null;
  const sym = normaliseSymbol(symbol);
  try {
    const url   = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=1d&range=1d`;
    const proxy = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
    const res   = await fetch(proxy, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const outer = await res.json();
    const data  = JSON.parse(outer.contents);
    const meta  = data?.chart?.result?.[0]?.meta;
    if (!meta) return null;
    const price    = meta.regularMarketPrice;
    const currency = meta.currency ?? "USD";
    return { price, currency };
  } catch { return null; }
};

/* ─── TOOLTIPS ───────────────────────────────────────────────────────────── */
const PieCT = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0];
  return (
    <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:10, padding:"8px 12px", fontSize:11 }}>
      <div style={{ color:d.payload.color, fontWeight:700 }}>{d.name}</div>
      <div style={{ color:T.text }}>{fmt(d.value)}</div>
      <div style={{ color:T.muted }}>{d.payload.pct?.toFixed(1)}%</div>
    </div>
  );
};
const BarCT = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:10, padding:"8px 12px", fontSize:11 }}>
      {payload.map((p,i) => <div key={i} style={{ color:p.payload?.color || T.accent }}>{p.name}: {fmt(p.value)}</div>)}
    </div>
  );
};

/* ─── TAG / BADGE ────────────────────────────────────────────────────────── */
const typeColor = t => ({
  ETF:T.accent, Stock:T.green, REIT:T.purple, Fund:T.orange,
  MMF:T.gold, Basket:T.muted, Bond:T.pink, "Cash Equiv":T.dim,
}[t] ?? T.muted);

const Tag = ({ label }) => (
  <span style={{
    background: typeColor(label)+"22", color: typeColor(label),
    border:`1px solid ${typeColor(label)}44`,
    borderRadius:5, padding:"2px 6px", fontSize:9, letterSpacing:1,
  }}>{label}</span>
);

/* ─── STATUS DOT ─────────────────────────────────────────────────────────── */
const Dot = ({ status }) => {
  if (!status) return null;
  const c = status==="ok" ? T.green : status==="loading" ? T.gold : T.red;
  const label = status==="ok" ? "LIVE" : status==="loading" ? "..." : "ERR";
  return <span style={{ color:c, fontSize:8, marginLeft:4 }}>●{label}</span>;
};

/* ════════════════════════════════════════════════════════════════════════════
   MAIN APP
═══════════════════════════════════════════════════════════════════════════ */
export default function App() {
  /* ── state ── */
  const [brokers,  setBrokers]  = useState(() => {
    try { const s = localStorage.getItem("lch_brokers"); return s ? JSON.parse(s) : INIT_BROKERS; }
    catch { return INIT_BROKERS; }
  });
  const [history,  setHistory]  = useState(() => {
    try { const s = localStorage.getItem("lch_history"); return s ? JSON.parse(s) : INIT_HISTORY; }
    catch { return INIT_HISTORY; }
  });
  const [fx,       setFx]       = useState(INIT_FX); // live FX rates
  const [liveStatus, setLive]   = useState({});
  const [lastRefresh, setLR]    = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [tab,      setTab]      = useState("overview");
  const [editH,    setEditH]    = useState(null);
  const [editForm, setEditForm] = useState({});
  const [addingTo, setAddingTo] = useState(null);
  const [addForm,  setAddForm]  = useState({ symbol:"", name:"", units:"", avgPrice:"", currency:"USD", type:"ETF" });
  const [fetching, setFetching] = useState(false);
  const [histForm, setHistForm] = useState({ month:"", total:"" });
  const [search,   setSearch]   = useState("");

  /* ── persist to localStorage ── */
  useEffect(() => { try { localStorage.setItem("lch_brokers", JSON.stringify(brokers)); } catch {} }, [brokers]);
  useEffect(() => { try { localStorage.setItem("lch_history", JSON.stringify(history)); } catch {} }, [history]);

  /* ── live price refresh ── */
  const refreshPrices = useCallback(async () => {
    setRefreshing(true);
    // collect unique symbols
    const symbols = [];
    brokers.forEach(b => b.holdings.forEach(h => {
      if (h.symbol && !symbols.includes(h.symbol)) symbols.push(h.symbol);
    }));

    // set all to loading
    const loadingStatus = {};
    symbols.forEach(s => { loadingStatus[s] = "loading"; });
    setLive({ ...loadingStatus });

    // fetch concurrently (batches of 5 to avoid hammering proxy)
    const results = {};
    for (let i = 0; i < symbols.length; i += 5) {
      const batch = symbols.slice(i, i + 5);
      const fetched = await Promise.all(batch.map(async s => ({ s, data: await fetchPrice(s) })));
      fetched.forEach(({ s, data }) => { results[s] = data; });
      // small delay between batches
      if (i + 5 < symbols.length) await new Promise(r => setTimeout(r, 400));
    }

    // build final status + update prices
    const finalStatus = {};
    symbols.forEach(s => { finalStatus[s] = results[s] ? "ok" : "err"; });
    setLive(finalStatus);

    setBrokers(prev => prev.map(b => ({
      ...b,
      holdings: b.holdings.map(h => {
        const r = results[h.symbol];
        if (!r) return h;
        // LSE stocks: Yahoo returns price in GBp (pence) with currency "GBp"
        // We store as GBp and convert via fx["GBp"] = fx["GBP"]/100
        return { ...h, currentPrice: r.price, currency: r.currency === "GBp" ? "GBp" : r.currency };
      })
    })));

    // also try to update FX rates (USD/SGD, GBP/SGD, HKD/SGD)
    try {
      const fxSymbols = { "USDSGD=X":"USD", "GBPSGD=X":"GBP", "HKDSGD=X":"HKD" };
      const fxResults = await Promise.all(
        Object.entries(fxSymbols).map(async ([sym, cur]) => ({ cur, data: await fetchPrice(sym) }))
      );
      const newFx = { ...fx };
      fxResults.forEach(({ cur, data }) => { if (data?.price) newFx[cur] = data.price; });
      newFx["GBp"] = newFx["GBP"] / 100; // pence to pound already, then to SGD
      setFx(newFx);
    } catch {}

    setLR(new Date().toLocaleTimeString("en-SG"));
    setRefreshing(false);
  }, [brokers, fx]);

  /* ── derived totals ── */
  const total = useMemo(() => brokers.reduce((s, b) => s + bTotal(b, fx), 0), [brokers, fx]);

  const brokerSums = useMemo(() =>
    brokers.map(b => ({ ...b, total: bTotal(b, fx) })), [brokers, fx]);

  const assetBreakdown = useMemo(() => {
    const m = {};
    brokers.forEach(b => b.holdings.forEach(h => {
      const k = h.type;
      m[k] = (m[k] || 0) + hVal(h, fx);
    }));
    return Object.entries(m)
      .map(([name, value], i) => ({ name, value, color: PIE_PALETTE[i % PIE_PALETTE.length], pct: (value/total)*100 }))
      .sort((a,b) => b.value - a.value);
  }, [brokers, fx, total]);

  /* per-broker pie data */
  const brokerPies = useMemo(() =>
    brokers.map(b => {
      const bt = bTotal(b, fx);
      return b.holdings
        .map((h, i) => ({ name: h.symbol || h.name.slice(0,18), fullName: h.name, value: hVal(h, fx), color: PIE_PALETTE[i % PIE_PALETTE.length], pct: bt > 0 ? (hVal(h, fx)/bt)*100 : 0 }))
        .filter(x => x.value > 0)
        .sort((a,b) => b.value - a.value);
    }), [brokers, fx]);

  /* ── edit / add / delete ── */
  const startEdit = (bid, hid) => {
    const h = brokers.find(b=>b.id===bid)?.holdings.find(h=>h.id===hid);
    if (!h) return;
    setEditH({ bid, hid });
    setEditForm({ ...h });
  };
  const saveEdit = () => {
    setBrokers(prev => prev.map(b => b.id!==editH.bid ? b : {
      ...b, holdings: b.holdings.map(h => h.id!==editH.hid ? h : {
        ...h, ...editForm,
        units: parseFloat(editForm.units)||0,
        avgPrice: parseFloat(editForm.avgPrice)||0,
        currentPrice: parseFloat(editForm.currentPrice)||0,
      })
    }));
    setEditH(null);
  };
  const delH = (bid, hid) => {
    if (!window.confirm("Delete this position?")) return;
    setBrokers(prev => prev.map(b => b.id!==bid ? b : { ...b, holdings: b.holdings.filter(h=>h.id!==hid) }));
  };
  const addHolding = async () => {
    const newH = {
      id: uid(),
      symbol: normaliseSymbol(addForm.symbol),
      name: addForm.name,
      units: parseFloat(addForm.units)||0,
      avgPrice: parseFloat(addForm.avgPrice)||0,
      currentPrice: parseFloat(addForm.avgPrice)||0,
      currency: addForm.currency,
      type: addForm.type,
    };
    if (newH.symbol) {
      setFetching(true);
      const r = await fetchPrice(newH.symbol);
      if (r) { newH.currentPrice = r.price; newH.currency = r.currency === "GBp" ? "GBp" : r.currency; }
      setFetching(false);
    }
    setBrokers(prev => prev.map(b => b.id!==addingTo ? b : { ...b, holdings: [...b.holdings, newH] }));
    setAddingTo(null);
    setAddForm({ symbol:"", name:"", units:"", avgPrice:"", currency:"USD", type:"ETF" });
  };

  /* ── search filter ── */
  const filteredBrokers = useMemo(() => {
    if (!search) return brokers;
    const q = search.toLowerCase();
    return brokers.map(b => ({
      ...b,
      holdings: b.holdings.filter(h =>
        h.symbol.toLowerCase().includes(q) ||
        h.name.toLowerCase().includes(q) ||
        h.type.toLowerCase().includes(q)
      )
    })).filter(b => b.holdings.length > 0);
  }, [brokers, search]);

  /* ── style helpers ── */
  const S = {
    card: { background:T.card, border:`1px solid ${T.border}`, borderRadius:14, padding:18 },
    label: { fontSize:9, color:T.muted, letterSpacing:2, textTransform:"uppercase", marginBottom:8 },
    inp: { background:T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:"7px 11px", color:T.text, fontSize:12, fontFamily:"'IBM Plex Mono',monospace", width:"100%" },
    btn: (c=T.accent,light=false) => ({
      background:c, border:"none", borderRadius:8, padding:"7px 14px",
      color:light?"#fff":T.bg, cursor:"pointer", fontSize:12, fontWeight:700,
      fontFamily:"'IBM Plex Mono',monospace",
    }),
    grid2: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 },
    grid3: { display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(300px,1fr))", gap:14 },
  };
  const tabBtn = id => ({
    padding:"7px 16px", borderRadius:8, cursor:"pointer", fontSize:11,
    letterSpacing:1, fontFamily:"'IBM Plex Mono',monospace",
    background: tab===id ? T.accent : "transparent",
    color: tab===id ? T.bg : T.muted,
    border: tab===id ? "none" : `1px solid ${T.border}`,
  });

  const TABS = ["overview","brokers","holdings","allocation","history"];

  /* ════════════════════════════ RENDER ════════════════════════════════════ */
  return (
    <div style={{ minHeight:"100vh", background:T.bg, color:T.text, fontFamily:"'IBM Plex Mono',monospace", paddingBottom:80 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600;700&family=Bebas+Neue&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:5px;}
        ::-webkit-scrollbar-track{background:${T.bg};}
        ::-webkit-scrollbar-thumb{background:${T.dim};border-radius:3px;}
        input,select{outline:none;}
        button:hover{opacity:0.85;transition:opacity 0.15s;}
        .hrow:hover{background:${T.surface}!important;}
        .hrow{transition:background 0.15s;}
        @media(max-width:600px){
          .grid2{grid-template-columns:1fr!important;}
          .grid3{grid-template-columns:1fr!important;}
          .hide-mob{display:none!important;}
        }
      `}</style>

      {/* ── HEADER ── */}
      <div style={{ background:T.surface, borderBottom:`1px solid ${T.border}`, padding:"16px 24px", display:"flex", justifyContent:"space-between", alignItems:"center", position:"sticky", top:0, zIndex:200, flexWrap:"wrap", gap:10 }}>
        <div>
          <div style={{ fontSize:9, color:T.accent, letterSpacing:4 }}>PORTFOLIO COMMAND CENTER</div>
          <div style={{ fontSize:22, fontFamily:"'Bebas Neue',cursive", letterSpacing:2 }}>LIM CHIN HUAT</div>
        </div>
        <div style={{ display:"flex", gap:12, alignItems:"center", flexWrap:"wrap" }}>
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:26, fontFamily:"'Bebas Neue',cursive", color:T.accent }}>{fmt(total)}</div>
            <div style={{ fontSize:9, color:T.muted }}>{brokers.length} platforms · {brokers.reduce((s,b)=>s+b.holdings.length,0)} positions</div>
            {lastRefresh && <div style={{ fontSize:9, color:T.green }}>✓ updated {lastRefresh}</div>}
          </div>
          <button onClick={refreshPrices} disabled={refreshing} style={{ ...S.btn(T.green), opacity: refreshing?0.6:1, minWidth:120 }}>
            {refreshing ? "⟳ Refreshing…" : "⟳ Refresh Prices"}
          </button>
        </div>
      </div>

      {/* ── FX BAR ── */}
      <div style={{ background:T.dim+"44", borderBottom:`1px solid ${T.border}`, padding:"5px 24px", display:"flex", gap:20, fontSize:10, color:T.muted, flexWrap:"wrap" }}>
        <span>FX RATES (SGD):</span>
        <span>USD <b style={{ color:T.text }}>{fx.USD.toFixed(4)}</b></span>
        <span>HKD <b style={{ color:T.text }}>{fx.HKD.toFixed(4)}</b></span>
        <span>GBP <b style={{ color:T.text }}>{fx.GBP?.toFixed(4) ?? "1.6800"}</b></span>
        <span style={{ color:T.gold }}>⚡ Refresh prices to update FX live</span>
      </div>

      {/* ── TABS ── */}
      <div style={{ padding:"14px 24px 0", display:"flex", gap:6, flexWrap:"wrap" }}>
        {TABS.map(t => <button key={t} style={tabBtn(t)} onClick={() => setTab(t)}>{t.toUpperCase()}</button>)}
      </div>

      <div style={{ padding:"20px 24px" }}>

        {/* ═══════════ OVERVIEW ═══════════ */}
        {tab==="overview" && (
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            {/* stat cards */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:12 }}>
              {[
                { label:"Total Portfolio",   val:fmt(total), c:T.accent },
                { label:"Equities / ETFs",   val:fmt(assetBreakdown.filter(a=>["ETF","Stock","REIT","Basket"].includes(a.name)).reduce((s,a)=>s+a.value,0)), c:T.green },
                { label:"Cash / MMF Drag",   val:fmt(assetBreakdown.filter(a=>["MMF","Fund","Cash Equiv","Cash"].includes(a.name)).reduce((s,a)=>s+a.value,0)), c:T.gold },
                { label:"Platforms",         val:"9 brokers", c:T.purple },
                { label:"Positions",         val:brokers.reduce((s,b)=>s+b.holdings.length,0)+" total", c:T.orange },
              ].map((c,i) => (
                <div key={i} style={{ ...S.card, borderLeft:`3px solid ${c.c}` }}>
                  <div style={S.label}>{c.label}</div>
                  <div style={{ fontSize:18, fontFamily:"'Bebas Neue',cursive", color:c.c, letterSpacing:1 }}>{c.val}</div>
                </div>
              ))}
            </div>

            {/* platform + asset class pies */}
            <div className="grid2" style={S.grid2}>
              <div style={S.card}>
                <div style={S.label}>By Platform</div>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={brokerSums.map(b=>({ name:b.name, value:b.total, color:b.color, pct:(b.total/total)*100 }))} cx="50%" cy="50%" innerRadius={45} outerRadius={80} paddingAngle={2} dataKey="value">
                      {brokerSums.map((b,i)=><Cell key={i} fill={b.color}/>)}
                    </Pie>
                    <Tooltip content={<PieCT/>}/>
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ display:"flex", flexWrap:"wrap", gap:"4px 12px" }}>
                  {brokerSums.map((b,i)=>(
                    <div key={i} style={{ display:"flex", gap:5, alignItems:"center", fontSize:9, color:T.muted }}>
                      <div style={{ width:7, height:7, borderRadius:2, background:b.color }}/>
                      {b.name} {((b.total/total)*100).toFixed(0)}%
                    </div>
                  ))}
                </div>
              </div>
              <div style={S.card}>
                <div style={S.label}>By Asset Class</div>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={assetBreakdown} cx="50%" cy="50%" innerRadius={45} outerRadius={80} paddingAngle={2} dataKey="value">
                      {assetBreakdown.map((a,i)=><Cell key={i} fill={a.color}/>)}
                    </Pie>
                    <Tooltip content={<PieCT/>}/>
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ display:"flex", flexWrap:"wrap", gap:"4px 12px" }}>
                  {assetBreakdown.map((a,i)=>(
                    <div key={i} style={{ display:"flex", gap:5, alignItems:"center", fontSize:9, color:T.muted }}>
                      <div style={{ width:7, height:7, borderRadius:2, background:a.color }}/>
                      {a.name} {a.pct.toFixed(0)}%
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* bar chart */}
            <div style={S.card}>
              <div style={S.label}>Platform Values (SGD)</div>
              <ResponsiveContainer width="100%" height={150}>
                <BarChart data={brokerSums.map(b=>({ name:b.name, value:b.total, color:b.color }))} margin={{ top:0,right:0,left:10,bottom:0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={T.dim} vertical={false}/>
                  <XAxis dataKey="name" tick={{ fill:T.muted, fontSize:9, fontFamily:"IBM Plex Mono" }} axisLine={false} tickLine={false}/>
                  <YAxis tickFormatter={v=>"S$"+(v/1000).toFixed(0)+"K"} tick={{ fill:T.muted, fontSize:9 }} axisLine={false} tickLine={false}/>
                  <Tooltip content={<BarCT/>}/>
                  <Bar dataKey="value" radius={[5,5,0,0]}>
                    {brokerSums.map((b,i)=><Cell key={i} fill={b.color}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* ═══════════ BROKERS — ALL PIE CHARTS ═══════════ */}
        {tab==="brokers" && (
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <div style={{ fontSize:10, color:T.muted, letterSpacing:2 }}>ALL {brokers.length} BROKER PIE CHARTS — LIVE PRICES WHERE AVAILABLE</div>
            <div className="grid3" style={S.grid3}>
              {brokers.map((b, bi) => {
                const pie   = brokerPies[bi];
                const bt    = bTotal(b, fx);
                const liveCount = b.holdings.filter(h=>h.symbol && liveStatus[h.symbol]==="ok").length;
                const symCount  = b.holdings.filter(h=>h.symbol).length;
                return (
                  <div key={b.id} style={{ ...S.card, borderLeft:`3px solid ${b.color}`, display:"flex", flexDirection:"column", gap:10 }}>
                    {/* broker header */}
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                      <div>
                        <div style={{ fontSize:15, fontFamily:"'Bebas Neue',cursive", color:b.color, letterSpacing:1 }}>{b.name}</div>
                        <div style={{ fontSize:9, color:T.muted }}>{b.type} · {b.holdings.length} positions</div>
                        {symCount > 0 && (
                          <div style={{ fontSize:8, color: liveCount===symCount ? T.green : T.gold, marginTop:2 }}>
                            {liveCount}/{symCount} prices live
                          </div>
                        )}
                      </div>
                      <div style={{ textAlign:"right" }}>
                        <div style={{ fontSize:18, fontFamily:"'Bebas Neue',cursive", color:b.color }}>{fmt(bt)}</div>
                        <div style={{ fontSize:9, color:T.muted }}>{((bt/total)*100).toFixed(1)}% of total</div>
                      </div>
                    </div>

                    {/* pie chart */}
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={pie} cx="50%" cy="50%"
                          innerRadius={50} outerRadius={85}
                          paddingAngle={2} dataKey="value"
                          label={({ cx,cy,midAngle,outerRadius,name,pct }) => {
                            if (pct < 6) return null;
                            const RADIAN = Math.PI/180;
                            const r = outerRadius + 18;
                            const x = cx + r * Math.cos(-midAngle*RADIAN);
                            const y = cy + r * Math.sin(-midAngle*RADIAN);
                            return <text x={x} y={y} fill={T.muted} textAnchor={x>cx?"start":"end"} dominantBaseline="central" fontSize={8}>{name}</text>;
                          }}
                          labelLine={false}
                        >
                          {pie.map((e,i)=><Cell key={i} fill={e.color}/>)}
                        </Pie>
                        <Tooltip content={<PieCT/>}/>
                      </PieChart>
                    </ResponsiveContainer>

                    {/* legend */}
                    <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
                      {pie.map((p,i) => {
                        const holding = b.holdings.find(h => (h.symbol||h.name.slice(0,18)) === p.name || h.name === p.fullName);
                        const status = holding?.symbol ? liveStatus[holding.symbol] : null;
                        return (
                          <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:10 }}>
                            <div style={{ display:"flex", gap:6, alignItems:"center", minWidth:0 }}>
                              <div style={{ width:8, height:8, borderRadius:2, background:p.color, flexShrink:0 }}/>
                              <span style={{ color:T.muted, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", maxWidth:140 }}>
                                {p.name}
                                <Dot status={status}/>
                              </span>
                            </div>
                            <div style={{ display:"flex", gap:8, alignItems:"center", flexShrink:0 }}>
                              <span style={{ color:T.text }}>{fmt(p.value)}</span>
                              <span style={{ color:p.color, minWidth:36, textAlign:"right" }}>{p.pct.toFixed(1)}%</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ═══════════ HOLDINGS ═══════════ */}
        {tab==="holdings" && (
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            {/* search */}
            <input
              value={search} onChange={e=>setSearch(e.target.value)}
              placeholder="🔍 Search symbol, name, type…"
              style={{ ...S.inp, maxWidth:340 }}
            />

            {filteredBrokers.map(b => {
              const bt = bTotal(b, fx);
              return (
                <div key={b.id} style={{ ...S.card, borderLeft:`3px solid ${b.color}` }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14, flexWrap:"wrap", gap:8 }}>
                    <div>
                      <span style={{ fontSize:15, fontFamily:"'Bebas Neue',cursive", color:b.color, letterSpacing:1 }}>{b.name}</span>
                      <span style={{ fontSize:9, color:T.muted, marginLeft:10 }}>{b.type}</span>
                    </div>
                    <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                      <span style={{ fontSize:17, fontFamily:"'Bebas Neue',cursive", color:b.color }}>{fmt(bt)}</span>
                      <button onClick={()=>setAddingTo(b.id)} style={S.btn(b.color)}>+ Add</button>
                    </div>
                  </div>

                  {/* add form */}
                  {addingTo===b.id && (
                    <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:10, padding:14, marginBottom:14 }}>
                      <div style={S.label}>New Position — enter Yahoo Finance ticker (e.g. VWRA.L for LSE, VWRA for US)</div>
                      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))", gap:8, marginBottom:10 }}>
                        {[{k:"symbol",l:"Ticker Symbol"},{k:"name",l:"Full Name"},{k:"units",l:"Units / Qty"},{k:"avgPrice",l:"Avg Cost Price"}].map(f=>(
                          <div key={f.k}>
                            <div style={{ fontSize:8, color:T.muted, marginBottom:3 }}>{f.l}</div>
                            <input style={S.inp} value={addForm[f.k]} onChange={e=>setAddForm(p=>({...p,[f.k]:e.target.value}))} placeholder={f.l}/>
                          </div>
                        ))}
                        <div>
                          <div style={{ fontSize:8, color:T.muted, marginBottom:3 }}>Currency</div>
                          <select style={S.inp} value={addForm.currency} onChange={e=>setAddForm(p=>({...p,currency:e.target.value}))}>
                            {["USD","SGD","HKD","GBP","GBp"].map(c=><option key={c}>{c}</option>)}
                          </select>
                        </div>
                        <div>
                          <div style={{ fontSize:8, color:T.muted, marginBottom:3 }}>Type</div>
                          <select style={S.inp} value={addForm.type} onChange={e=>setAddForm(p=>({...p,type:e.target.value}))}>
                            {["ETF","Stock","REIT","Fund","MMF","Basket","Bond","Cash Equiv"].map(t=><option key={t}>{t}</option>)}
                          </select>
                        </div>
                      </div>
                      <div style={{ fontSize:9, color:T.accent, marginBottom:8 }}>
                        💡 LSE tickers: VWRA.L · CSPX.L · SWRD.L · IEMM.L etc. Will auto-fetch live price.
                      </div>
                      <div style={{ display:"flex", gap:8 }}>
                        <button onClick={addHolding} disabled={fetching} style={S.btn(T.green)}>
                          {fetching ? "Fetching price…" : "✓ Add Position"}
                        </button>
                        <button onClick={()=>setAddingTo(null)} style={S.btn(T.dim, true)}>Cancel</button>
                      </div>
                    </div>
                  )}

                  {/* table */}
                  <div style={{ overflowX:"auto" }}>
                    <table style={{ width:"100%", borderCollapse:"collapse", fontSize:11 }}>
                      <thead>
                        <tr style={{ color:T.muted, fontSize:9 }}>
                          {["SYMBOL","NAME","TYPE","UNITS","AVG COST","LIVE PRICE","VALUE SGD","P&L",""].map((h,i)=>(
                            <th key={i} className={i>3?"hide-mob":""} style={{ padding:"6px 8px", textAlign:"left", fontWeight:400, borderBottom:`1px solid ${T.border}`, whiteSpace:"nowrap" }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {b.holdings.map(h => {
                          const valSGD  = hVal(h, fx);
                          const costSGD = toSGD(h.units * h.avgPrice, h.currency, fx);
                          const pnl     = valSGD - costSGD;
                          const pnlPct  = costSGD > 0 ? (pnl/costSGD)*100 : 0;
                          const status  = h.symbol ? liveStatus[h.symbol] : null;
                          const isEdit  = editH?.hid === h.id;

                          return (
                            <tr key={h.id} className="hrow" style={{ borderBottom:`1px solid ${T.border}22` }}>
                              {isEdit ? (
                                <td colSpan={9} style={{ padding:"10px 8px" }}>
                                  <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))", gap:8, marginBottom:8 }}>
                                    {[{k:"symbol",l:"Symbol"},{k:"name",l:"Name"},{k:"units",l:"Units"},{k:"avgPrice",l:"Avg Cost"},{k:"currentPrice",l:"Current Price"},{k:"currency",l:"Currency"},{k:"type",l:"Type"}].map(f=>(
                                      <div key={f.k}>
                                        <div style={{ fontSize:8, color:T.muted, marginBottom:2 }}>{f.l}</div>
                                        {["currency","type"].includes(f.k) ? (
                                          <select style={S.inp} value={editForm[f.k]||""} onChange={e=>setEditForm(p=>({...p,[f.k]:e.target.value}))}>
                                            {f.k==="currency" ? ["USD","SGD","HKD","GBP","GBp"].map(c=><option key={c}>{c}</option>) : ["ETF","Stock","REIT","Fund","MMF","Basket","Bond","Cash Equiv"].map(t=><option key={t}>{t}</option>)}
                                          </select>
                                        ) : (
                                          <input style={S.inp} value={editForm[f.k]||""} onChange={e=>setEditForm(p=>({...p,[f.k]:e.target.value}))}/>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                  <div style={{ display:"flex", gap:8 }}>
                                    <button onClick={saveEdit} style={S.btn(T.green)}>Save</button>
                                    <button onClick={()=>setEditH(null)} style={S.btn(T.dim,true)}>Cancel</button>
                                  </div>
                                </td>
                              ) : (
                                <>
                                  <td style={{ padding:"7px 8px", fontWeight:600, whiteSpace:"nowrap" }}>
                                    <span style={{ color: status==="ok" ? T.accent : T.text }}>{h.symbol||"—"}</span>
                                    <Dot status={status}/>
                                  </td>
                                  <td style={{ padding:"7px 8px", color:T.muted, maxWidth:180, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{h.name}</td>
                                  <td style={{ padding:"7px 8px" }}><Tag label={h.type}/></td>
                                  <td className="hide-mob" style={{ padding:"7px 8px" }}>{Number(h.units).toLocaleString(undefined,{maximumFractionDigits:4})}</td>
                                  <td className="hide-mob" style={{ padding:"7px 8px", color:T.muted }}>{fmtRaw(h.avgPrice, h.currency)}</td>
                                  <td className="hide-mob" style={{ padding:"7px 8px" }}>
                                    {fmtRaw(h.currentPrice, h.currency)}
                                    {h.currency==="GBp" && <span style={{ fontSize:8, color:T.muted }}> (GBp)</span>}
                                  </td>
                                  <td style={{ padding:"7px 8px", fontWeight:600, whiteSpace:"nowrap" }}>{fmt(valSGD)}</td>
                                  <td className="hide-mob" style={{ padding:"7px 8px", color: pnl>=0 ? T.green : T.red, whiteSpace:"nowrap" }}>
                                    {pnl>=0?"+":""}{fmt(pnl)}<br/>
                                    <span style={{ fontSize:9 }}>({pnlPct>=0?"+":""}{pnlPct.toFixed(1)}%)</span>
                                  </td>
                                  <td style={{ padding:"7px 8px" }}>
                                    <div style={{ display:"flex", gap:4 }}>
                                      <button onClick={()=>startEdit(b.id,h.id)} style={{ background:"transparent", border:`1px solid ${T.border}`, borderRadius:6, padding:"3px 7px", color:T.accent, cursor:"pointer", fontSize:10 }}>✏</button>
                                      <button onClick={()=>delH(b.id,h.id)} style={{ background:"transparent", border:`1px solid ${T.border}`, borderRadius:6, padding:"3px 7px", color:T.red, cursor:"pointer", fontSize:10 }}>✕</button>
                                    </div>
                                  </td>
                                </>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td colSpan={6} style={{ padding:"8px 8px", fontSize:9, color:T.muted, borderTop:`1px solid ${T.border}` }}>TOTAL</td>
                          <td style={{ padding:"8px 8px", fontWeight:700, color:b.color, fontFamily:"'Bebas Neue',cursive", fontSize:16, borderTop:`1px solid ${T.border}` }}>{fmt(bt)}</td>
                          <td colSpan={2} style={{ borderTop:`1px solid ${T.border}` }}/>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ═══════════ ALLOCATION ═══════════ */}
        {tab==="allocation" && (
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <div style={S.card}>
              <div style={S.label}>Target vs Current Allocation</div>
              {[
                { name:"Global Equities (ETF/Fund)", target:55, types:["ETF","Basket","Fund"], color:T.accent },
                { name:"SG Equities / REITs",        target:10, types:["REIT","Stock"],        color:T.green },
                { name:"Fixed Income / MMF",         target:15, types:["MMF","Cash Equiv","Bond"], color:T.gold },
                { name:"Gold / Alternatives",        target:5,  types:["Alternative"],         color:T.purple },
                { name:"Cash",                       target:0,  types:["Cash"],                color:T.muted },
              ].map((row,i) => {
                const cur = assetBreakdown.filter(a=>row.types.includes(a.name)).reduce((s,a)=>s+a.pct,0);
                const diff = cur - row.target;
                return (
                  <div key={i} style={{ marginBottom:16 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                      <span style={{ fontSize:12 }}>{row.name}</span>
                      <span style={{ fontSize:11, color:T.muted }}>
                        <span style={{ color:row.color }}>{cur.toFixed(1)}%</span> · target <span style={{ color:T.dim }}>{row.target}%</span>
                      </span>
                    </div>
                    <div style={{ height:7, background:T.dim, borderRadius:4, position:"relative" }}>
                      <div style={{ height:"100%", width:`${Math.min(cur,100)}%`, background:row.color, borderRadius:4 }}/>
                      {row.target>0 && <div style={{ position:"absolute", height:"160%", top:"-30%", left:`${row.target}%`, width:2, background:"#fff4", borderRadius:1 }}/>}
                    </div>
                    <div style={{ fontSize:9, marginTop:3, color: Math.abs(diff)<2?T.green:diff>0?T.red:T.gold }}>
                      {Math.abs(diff)<2?"✓ On target":diff>0?`▲ ${diff.toFixed(1)}% overweight`:`▼ ${Math.abs(diff).toFixed(1)}% underweight`}
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={S.card}>
              <div style={S.label}>Asset Class Detail</div>
              <table style={{ width:"100%", borderCollapse:"collapse", fontSize:11 }}>
                <thead><tr style={{ color:T.muted, fontSize:9 }}>
                  {["TYPE","VALUE (SGD)","ALLOCATION"].map(h=><th key={h} style={{ padding:"6px 8px", textAlign:"left", fontWeight:400, borderBottom:`1px solid ${T.border}` }}>{h}</th>)}
                </tr></thead>
                <tbody>
                  {assetBreakdown.map((a,i)=>(
                    <tr key={i} className="hrow" style={{ borderBottom:`1px solid ${T.border}22` }}>
                      <td style={{ padding:"7px 8px" }}><Tag label={a.name}/></td>
                      <td style={{ padding:"7px 8px", fontWeight:600 }}>{fmt(a.value)}</td>
                      <td style={{ padding:"7px 8px" }}>
                        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                          <div style={{ width:80, height:5, background:T.dim, borderRadius:3 }}>
                            <div style={{ height:"100%", width:`${Math.min(a.pct,100)}%`, background:a.color, borderRadius:3 }}/>
                          </div>
                          <span style={{ color:a.color }}>{a.pct.toFixed(1)}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═══════════ HISTORY ═══════════ */}
        {tab==="history" && (
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <div style={S.card}>
              <div style={S.label}>Portfolio Growth</div>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={history} margin={{ top:5, right:10, left:10, bottom:5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={T.dim} vertical={false}/>
                  <XAxis dataKey="month" tick={{ fill:T.muted, fontSize:10, fontFamily:"IBM Plex Mono" }} axisLine={false} tickLine={false}/>
                  <YAxis tickFormatter={v=>"S$"+(v/1000).toFixed(0)+"K"} tick={{ fill:T.muted, fontSize:10 }} axisLine={false} tickLine={false}/>
                  <Tooltip content={<BarCT/>}/>
                  <Line type="monotone" dataKey="total" stroke={T.accent} strokeWidth={3} dot={{ fill:T.accent, r:5 }} name="Total Portfolio"/>
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div style={S.card}>
              <div style={S.label}>Monthly Records</div>
              <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:16 }}>
                {history.map((h,i)=>{
                  const prev = history[i-1];
                  const chg  = prev ? ((h.total-prev.total)/prev.total)*100 : null;
                  return (
                    <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"9px 12px", background:T.surface, borderRadius:10 }}>
                      <span style={{ fontSize:12, color:T.muted }}>{h.month}</span>
                      <div style={{ display:"flex", gap:16, alignItems:"center" }}>
                        {chg!==null && <span style={{ fontSize:11, color:chg>=0?T.green:T.red }}>{chg>=0?"▲":"▼"} {Math.abs(chg).toFixed(1)}%</span>}
                        <span style={{ fontSize:14, fontWeight:700 }}>{fmt(h.total)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                <input style={{ ...S.inp, flex:1, minWidth:120 }} value={histForm.month} onChange={e=>setHistForm(p=>({...p,month:e.target.value}))} placeholder="e.g. Jun 2026"/>
                <input style={{ ...S.inp, flex:1, minWidth:140 }} value={histForm.total} onChange={e=>setHistForm(p=>({...p,total:e.target.value}))} placeholder="Total e.g. 900000"/>
                <button onClick={()=>{
                  if(histForm.month&&histForm.total){
                    setHistory(p=>[...p,{month:histForm.month,total:parseFloat(histForm.total.replace(/,/g,""))}]);
                    setHistForm({month:"",total:""});
                  }
                }} style={S.btn(T.accent)}>+ Add Month</button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
