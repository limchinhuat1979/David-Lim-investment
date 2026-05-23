export const FX = { USD: 1.28, HKD: 0.163, SGD: 1.0 };

export const BROKER_COLORS = [
  "#38bdf8","#34d399","#fbbf24","#a78bfa",
  "#f87171","#fb923c","#06b6d4","#ec4899","#84cc16"
];

export const PIE_PALETTE = [
  "#38bdf8","#34d399","#fbbf24","#a78bfa","#f87171","#fb923c",
  "#06b6d4","#ec4899","#84cc16","#f59e0b","#10b981","#8b5cf6",
  "#ef4444","#3b82f6","#14b8a6","#d946ef","#0ea5e9","#22c55e"
];

export const INIT_BROKERS = [
  {
    id:1, name:"Moomoo", color:BROKER_COLORS[0], type:"Margin",
    holdings:[
      {id:"m1", symbol:"", name:"SGD Securities (basket)", units:1, avgPrice:204655, currentPrice:204655, currency:"SGD", type:"Basket"},
      {id:"m2", symbol:"", name:"USD Securities (basket)", units:1, avgPrice:58082, currentPrice:58082, currency:"SGD", type:"Basket"},
    ]
  },
  {
    id:2, name:"Tiger Brokers", color:BROKER_COLORS[1], type:"Margin",
    holdings:[
      {id:"t1", symbol:"", name:"Stocks (mixed)", units:1, avgPrice:39479, currentPrice:39479, currency:"SGD", type:"Basket"},
      {id:"t2", symbol:"", name:"Funds (mixed)", units:1, avgPrice:121297, currentPrice:121297, currency:"SGD", type:"Fund"},
    ]
  },
  {
    id:3, name:"IBKR", color:BROKER_COLORS[2], type:"Cash",
    holdings:[
      {id:"i1", symbol:"ACWD", name:"iShares MSCI ACWI ETF", units:8.9172, avgPrice:314.42, currentPrice:318.95, currency:"USD", type:"ETF"},
      {id:"i2", symbol:"IB01", name:"iShares US Treas 0-1yr", units:366.4027, avgPrice:120.25, currentPrice:120.46, currency:"USD", type:"ETF"},
      {id:"i3", symbol:"SMTCI", name:"Amundi S&P500 Overnight", units:29.2109, avgPrice:1302.14, currentPrice:1305.20, currency:"USD", type:"ETF"},
      {id:"i4", symbol:"IWMO", name:"iShares MSCI World Momentum", units:8.5346, avgPrice:111.75, currentPrice:114.79, currency:"USD", type:"ETF"},
      {id:"i5", symbol:"BRK-B", name:"Berkshire Hathaway Cl B", units:1.2806, avgPrice:469.08, currentPrice:486.38, currency:"USD", type:"Stock"},
      {id:"i6", symbol:"IBM", name:"IBM Corp", units:0.5382, avgPrice:223.67, currentPrice:253.84, currency:"USD", type:"Stock"},
      {id:"i7", symbol:"FUSA", name:"Fidelity US Quality Income", units:38.0912, avgPrice:15.80, currentPrice:16.03, currency:"USD", type:"ETF"},
      {id:"i8", symbol:"IBKR", name:"Interactive Brokers", units:4.3213, avgPrice:78.62, currentPrice:81.35, currency:"USD", type:"Stock"},
    ]
  },
  {
    id:4, name:"Longbridge", color:BROKER_COLORS[3], type:"Margin",
    holdings:[
      {id:"lb1", symbol:"1810.HK", name:"Xiaomi-W", units:300, avgPrice:31.24, currentPrice:29.02, currency:"HKD", type:"Stock"},
      {id:"lb2", symbol:"C6L.SI", name:"Singapore Airlines", units:200, avgPrice:6.40, currentPrice:6.29, currency:"SGD", type:"Stock"},
      {id:"lb3", symbol:"MU", name:"Micron Technology", units:0.35, avgPrice:388.66, currentPrice:518.46, currency:"USD", type:"Stock"},
      {id:"lb4", symbol:"NVDA", name:"NVIDIA", units:0.23, avgPrice:172.87, currentPrice:209.25, currency:"USD", type:"Stock"},
      {id:"lb5", symbol:"", name:"iFAST SGD MMF", units:46146.52, avgPrice:1.0534, currentPrice:1.0534, currency:"SGD", type:"MMF"},
      {id:"lb6", symbol:"", name:"iFAST USD MMF", units:34428.86, avgPrice:1.1385, currentPrice:1.1385, currency:"USD", type:"MMF"},
    ]
  },
  {
    id:5, name:"Webull", color:BROKER_COLORS[4], type:"Margin",
    holdings:[
      {id:"wb1", symbol:"SCHD", name:"Schwab US Dividend ETF", units:13.058, avgPrice:30.59, currentPrice:30.59, currency:"USD", type:"ETF"},
      {id:"wb2", symbol:"SPMO", name:"Invesco S&P500 Momentum", units:1.291, avgPrice:115.25, currentPrice:115.25, currency:"USD", type:"ETF"},
      {id:"wb3", symbol:"SMH", name:"VanEck Semiconductor ETF", units:0.252, avgPrice:394.26, currentPrice:394.26, currency:"USD", type:"ETF"},
      {id:"wb4", symbol:"IOO", name:"iShares Global 100 ETF", units:1.569, avgPrice:132.67, currentPrice:132.67, currency:"USD", type:"ETF"},
      {id:"wb5", symbol:"SPYM", name:"SPDR S&P500 Portfolio ETF", units:2.51, avgPrice:77.56, currentPrice:77.56, currency:"USD", type:"ETF"},
      {id:"wb6", symbol:"VTV", name:"Vanguard Value Index ETF", units:1.588, avgPrice:197.70, currentPrice:197.70, currency:"USD", type:"ETF"},
      {id:"wb7", symbol:"BRK-B", name:"Berkshire Hathaway Cl B", units:1.0, avgPrice:474.52, currentPrice:486.38, currency:"USD", type:"Stock"},
      {id:"wb8", symbol:"SOFI", name:"SoFi Technologies", units:25, avgPrice:15.80, currentPrice:15.80, currency:"USD", type:"Stock"},
      {id:"wb9", symbol:"IWY", name:"iShares Russell Top200 Growth", units:0.593, avgPrice:251.95, currentPrice:251.95, currency:"USD", type:"ETF"},
      {id:"wb10", symbol:"VXUS", name:"Vanguard Total Intl Stock", units:1.275, avgPrice:77.98, currentPrice:77.98, currency:"USD", type:"ETF"},
      {id:"wb11", symbol:"", name:"Moneybull MMF", units:1, avgPrice:38764, currentPrice:38764, currency:"SGD", type:"MMF"},
    ]
  },
  {
    id:6, name:"Endowus", color:BROKER_COLORS[5], type:"SRS/CPF",
    holdings:[
      {id:"e1", symbol:"", name:"Franklin Gold & PM Fund", units:501.577, avgPrice:18.87, currentPrice:25.45, currency:"SGD", type:"Fund"},
      {id:"e2", symbol:"", name:"LionGlobal SGD Enhanced Liquidity", units:7468.40, avgPrice:1.1328, currentPrice:1.1708, currency:"SGD", type:"Fund"},
      {id:"e3", symbol:"", name:"Amundi Index MSCI World", units:34.786, avgPrice:193.48, currentPrice:223.27, currency:"SGD", type:"Fund"},
      {id:"e4", symbol:"", name:"Fullerton SGD Cash Fund", units:5979.72, avgPrice:1.1917, currentPrice:1.2272, currency:"SGD", type:"Fund"},
      {id:"e5", symbol:"", name:"UOBAM United SGD Fund", units:3197.35, avgPrice:2.1303, currentPrice:2.1949, currency:"SGD", type:"Fund"},
      {id:"e6", symbol:"", name:"Amundi Core MSCI EM Fund", units:22.694, avgPrice:160.46, currentPrice:206.05, currency:"SGD", type:"Fund"},
      {id:"e7", symbol:"", name:"Dimensional World Equity Fund", units:87.84, avgPrice:34.52, currentPrice:40.70, currency:"SGD", type:"Fund"},
      {id:"e8", symbol:"", name:"Dimensional US Core Equity Fund", units:87.847, avgPrice:26.30, currentPrice:30.35, currency:"SGD", type:"Fund"},
    ]
  },
  {
    id:7, name:"FSMOne", color:BROKER_COLORS[6], type:"Cash",
    holdings:[
      {id:"f1", symbol:"G3B.SI", name:"Amova STI ETF SGD", units:89, avgPrice:5.10, currentPrice:5.057, currency:"SGD", type:"ETF"},
      {id:"f2", symbol:"IEMM", name:"iShares Core EM IMI UCITS ETF", units:67.465, avgPrice:42.82, currentPrice:51.92, currency:"USD", type:"ETF"},
      {id:"f3", symbol:"EQQQ", name:"Invesco NASDAQ 100 ETF", units:3.977, avgPrice:250.93, currentPrice:274.90, currency:"USD", type:"ETF"},
      {id:"f4", symbol:"SPMO", name:"Invesco S&P500 Momentum ETF", units:8.082, avgPrice:119.72, currentPrice:133.79, currency:"USD", type:"ETF"},
      {id:"f5", symbol:"KWEB", name:"KraneShares CSI China ETF", units:20.14, avgPrice:34.31, currentPrice:28.77, currency:"USD", type:"ETF"},
      {id:"f6", symbol:"0P00000FGF.SI", name:"Lion-OCBC Sec HSTECH S$", units:1350, avgPrice:0.890, currentPrice:0.775, currency:"SGD", type:"ETF"},
      {id:"f7", symbol:"SWRD", name:"SPDR MSCI World UCITS ETF", units:46.804, avgPrice:44.38, currentPrice:50.90, currency:"USD", type:"ETF"},
      {id:"f8", symbol:"CSPX", name:"iShares Core S&P500 UCITS ETF", units:220.73, avgPrice:15.71, currentPrice:17.68, currency:"USD", type:"ETF"},
      {id:"f9", symbol:"GSEM", name:"VanEck Semiconductor UCITS ETF", units:36.296, avgPrice:63.96, currentPrice:89.60, currency:"USD", type:"ETF"},
      {id:"f10", symbol:"VWRA", name:"Vanguard FTSE All-World UCITS", units:19.057, avgPrice:158.71, currentPrice:180.62, currency:"USD", type:"ETF"},
      {id:"f11", symbol:"VHYD", name:"Vanguard FTSE World Hi Div Yld", units:10.051, avgPrice:81.67, currentPrice:88.68, currency:"USD", type:"ETF"},
      {id:"f12", symbol:"VUSD", name:"Vanguard S&P500 UCITS ETF", units:3.9996, avgPrice:132.07, currentPrice:138.14, currency:"USD", type:"ETF"},
    ]
  },
  {
    id:8, name:"IG Markets", color:BROKER_COLORS[7], type:"SGX Stocks",
    holdings:[
      {id:"ig1", symbol:"G3B.SI", name:"AMOVA STI ETF SGD INC", units:150, avgPrice:5.10, currentPrice:5.24, currency:"SGD", type:"ETF"},
      {id:"ig2", symbol:"AWX.SI", name:"AEM Holdings", units:200, avgPrice:9.50, currentPrice:9.51, currency:"SGD", type:"Stock"},
      {id:"ig3", symbol:"9CI.SI", name:"CapitaLand Investment", units:400, avgPrice:2.60, currentPrice:2.64, currency:"SGD", type:"Stock"},
      {id:"ig4", symbol:"A17U.SI", name:"CapitaLand Ascendas REIT", units:300, avgPrice:2.50, currentPrice:2.51, currency:"SGD", type:"REIT"},
      {id:"ig5", symbol:"AJBU.SI", name:"Keppel DC REIT", units:300, avgPrice:2.30, currentPrice:2.29, currency:"SGD", type:"REIT"},
      {id:"ig6", symbol:"ME8U.SI", name:"Mapletree Industrial Trust", units:600, avgPrice:1.95, currentPrice:1.94, currency:"SGD", type:"REIT"},
      {id:"ig7", symbol:"M44U.SI", name:"Mapletree Logistics Trust", units:200, avgPrice:1.20, currentPrice:1.18, currency:"SGD", type:"REIT"},
      {id:"ig8", symbol:"OU8.SI", name:"Centurion Corp", units:700, avgPrice:1.48, currentPrice:1.47, currency:"SGD", type:"Stock"},
      {id:"ig9", symbol:"F9D.SI", name:"Boustead Singapore", units:300, avgPrice:2.39, currentPrice:2.38, currency:"SGD", type:"Stock"},
      {id:"ig10", symbol:"G13.SI", name:"Genting Singapore", units:700, avgPrice:0.60, currentPrice:0.59, currency:"SGD", type:"Stock"},
    ]
  },
  {
    id:9, name:"Syfe Trade", color:BROKER_COLORS[8], type:"US+SG Stocks",
    holdings:[
      {id:"sy1", symbol:"SMH", name:"VanEck Semiconductor ETF", units:1.40, avgPrice:442.93, currentPrice:711.97, currency:"USD", type:"ETF"},
      {id:"sy2", symbol:"SPMO", name:"Invesco S&P500 Momentum ETF", units:1.91, avgPrice:226.93, currentPrice:255.74, currency:"USD", type:"ETF"},
      {id:"sy3", symbol:"VWRA", name:"Vanguard FTSE All-World UCITS", units:6.12, avgPrice:171.56, currentPrice:180.62, currency:"USD", type:"ETF"},
      {id:"sy4", symbol:"XDWL", name:"Xtrackers MSCI World UCITS ETF", units:4.74, avgPrice:118.68, currentPrice:124.71, currency:"USD", type:"ETF"},
      {id:"sy5", symbol:"D05.SI", name:"DBS Group Holdings", units:1, avgPrice:0, currentPrice:58.50, currency:"SGD", type:"Stock"},
      {id:"sy6", symbol:"U11.SI", name:"UOB", units:1, avgPrice:0, currentPrice:36.15, currency:"SGD", type:"Stock"},
      {id:"sy7", symbol:"O39.SI", name:"OCBC Bank", units:1, avgPrice:0, currentPrice:21.90, currency:"SGD", type:"Stock"},
      {id:"sy8", symbol:"CHAT", name:"Roundhill Gen AI & Tech ETF", units:3.20, avgPrice:54.67, currentPrice:77.96, currency:"USD", type:"ETF"},
    ]
  },
];

export const INIT_HISTORY = [
  { month:"Feb 2026", total:820000 },
  { month:"Mar 2026", total:844443 },
  { month:"Apr 2026", total:872559 },
  { month:"May 2026", total:872559 },
];
