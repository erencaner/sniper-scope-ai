"use client";

import React, { useState } from "react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from "recharts";
import { ShieldAlert, ShieldCheck, Crosshair, Search, Activity, Fingerprint, Lock, Terminal, AlertTriangle, AlertOctagon, Globe, ChevronDown, CheckCircle, XCircle, Skull, TrendingDown, DollarSign, BarChart3 } from "lucide-react";
import clsx from "clsx";
import { motion, AnimatePresence } from "framer-motion";

// --- TYPES & INTERFACES ---

type ChainId = "1" | "56" | "43114" | "solana" | "42161" | "137";

const CHAINS: { id: ChainId; name: string; label: string }[] = [
  { id: "56", name: "BSC", label: "BNB Chain" },
  { id: "1", name: "ETH", label: "Ethereum" },
  { id: "43114", name: "AVAX", label: "Avalanche" },
  { id: "solana", name: "SOL", label: "Solana" },
  { id: "42161", name: "ARB", label: "Arbitrum" },
  { id: "137", name: "MATIC", label: "Polygon" },
];

type ChecklistItem = {
  id: string;
  label: string;
  status: "SAFE" | "WARNING" | "DANGER" | "UNKNOWN";
  value: string;
};

type AnalysisResult = {
  score: number; // 0-100
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "ZOMBIE";
  headline: string;

  dna: {
    source: string;
    isDirty: boolean;
  };

  checklist: ChecklistItem[];

  invisible: {
    rescueTrap: boolean;
    timeBomb: boolean;
  };

  market: {
    liquidityUsd: number;
    volume24h: number;
    fdv: number;
    isZombie: boolean;
    isIlliquid: boolean;
  };

  metrics: {
    dna: number;
    code: number;
    liquidity: number;
    tax: number;
    holders: number;
  };
};

// --- API LOGIC (GoPlus + DexScreener) ---

async function fetchTokenSecurity(chainId: string, address: string): Promise<AnalysisResult> {
  try {
    // PARALLEL API CALLS
    const [securityRes, marketRes] = await Promise.all([
      fetch(`https://api.gopluslabs.io/api/v1/token_security/${chainId}?contract_addresses=${address}`),
      fetch(`https://api.dexscreener.com/latest/dex/tokens/${address}`)
    ]);

    const securityData = await securityRes.json();
    const marketData = await marketRes.json();

    // 1. SECURITY ANALYSIS (GoPlus)
    if (!securityData.result || !securityData.result[address.toLowerCase()]) {
      throw new Error("No security data found");
    }
    const s = securityData.result[address.toLowerCase()];

    const isHoneypot = s.is_honeypot === "1";
    const cannotMint = s.cannot_mint === "1";
    const buyTax = parseFloat(s.buy_tax || "0") * 100;
    const sellTax = parseFloat(s.sell_tax || "0") * 100;
    const isProxy = s.is_proxy === "1";
    const isRenounced = !s.owner_address || s.owner_address === "0x0000000000000000000000000000000000000000" || s.owner_address === "0x000000000000000000000000000000000000dead";
    const mixerInteraction = s.mixer_interaction === "1";
    const rescueTrap = s.can_take_back_ownership === "1";
    const timeBomb = s.hidden_owner === "1";

    // 2. MARKET VITALS (DexScreener)
    const pair = marketData.pairs ? marketData.pairs[0] : null;
    const liquidityUsd = pair ? pair.liquidity?.usd || 0 : 0;
    const volume24h = pair ? pair.volume?.h24 || 0 : 0;
    const fdv = pair ? pair.fdv || 0 : 0;

    // --- ZOMBIE FILTERS ---
    const isZombie = liquidityUsd < 5000;
    const isIlliquid = volume24h < 500;

    // 3. SCORING ENGINE
    let score = 0;
    if (isHoneypot) score += 100;
    if (!cannotMint) score += 20;
    if (sellTax > 10) score += 20;
    if (buyTax > 10) score += 10;
    if (isProxy) score += 10;
    if (rescueTrap) score += 30;
    if (timeBomb) score += 30;
    if (mixerInteraction) score = 100;

    // Zombie Penalties (Override)
    if (isZombie) score = Math.max(85, score);
    else if (isIlliquid) score = Math.max(85, score);

    score = Math.min(100, Math.max(0, score));

    // 4. METRIC CALCULATION (Weighted)
    const liquidityScore = isZombie ? 0 : Math.min(100, (liquidityUsd / 100000) * 100);

    // 5. RESULT CONSTRUCTION
    // Determine Headline / Risk Level
    let riskLevel: AnalysisResult["riskLevel"] = score > 60 ? "HIGH" : score > 20 ? "MEDIUM" : "LOW";
    let headline = score > 60 ? "⛔ OPERASYON İPTAL" : "✅ ATEŞ SERBEST";

    if (isZombie) {
      riskLevel = "ZOMBIE";
      headline = "💀 ÖLÜ PROJE / ZOMBIE";
    } else if (isIlliquid) {
      riskLevel = "HIGH";
      headline = "💀 HAREKETSİZ / ILLIQUID";
    }


    return {
      score,
      riskLevel,
      headline,
      dna: {
        source: mixerInteraction ? "TORNADO CASH/MIXER" : "Clean Source (Beta)",
        isDirty: mixerInteraction
      },
      invisible: { rescueTrap, timeBomb },
      market: {
        liquidityUsd,
        volume24h,
        fdv,
        isZombie,
        isIlliquid
      },
      metrics: {
        dna: mixerInteraction ? 0 : 90,
        code: isHoneypot ? 0 : 80,
        liquidity: liquidityScore, // Connect to Real Liq
        tax: Math.max(0, 100 - (buyTax + sellTax)),
        holders: 70
      },
      checklist: [
        { id: "honey", label: "Honeypot Check", status: isHoneypot ? "DANGER" : "SAFE", value: isHoneypot ? "DETECTED" : "PASSED" },
        { id: "owner", label: "Ownership", status: isRenounced ? "SAFE" : "WARNING", value: isRenounced ? "RENOUNCED" : "ACTIVE" },
        { id: "proxy", label: "Proxy Contract", status: isProxy ? "WARNING" : "SAFE", value: isProxy ? "YES" : "NO" },
        { id: "mint", label: "Mint Function", status: cannotMint ? "SAFE" : "DANGER", value: cannotMint ? "DISABLED" : "ENABLED" },
        // Use Market Data for Liquidity Check in Checklist too
        { id: "liq", label: "Liquidity Depth", status: isZombie ? "DANGER" : "SAFE", value: isZombie ? "CRITICAL (<$5k)" : "SUFFICIENT" },
        { id: "tax", label: "Tax Analysis", status: (buyTax > 10 || sellTax > 10) ? "DANGER" : "SAFE", value: `Buy: ${buyTax}% / Sell: ${sellTax}%` },
        { id: "trap", label: "Hidden Owner", status: timeBomb ? "DANGER" : "SAFE", value: timeBomb ? "DETECTED" : "NONE" },
        { id: "rescue", label: "Rescue Function", status: rescueTrap ? "DANGER" : "SAFE", value: rescueTrap ? "YES" : "NO" },
        { id: "mix", label: "Mixer Interaction", status: mixerInteraction ? "DANGER" : "SAFE", value: mixerInteraction ? "YES" : "NO" },
        { id: "open", label: "Open Source", status: s.is_open_source === "1" ? "SAFE" : "DANGER", value: s.is_open_source === "1" ? "YES" : "NO" },
      ]
    };

  } catch (error) {
    console.error("Scan Error:", error);
    throw error;
  }
}


// --- THE FACE (UI Components) ---

export default function SniperScope() {
  const [address, setAddress] = useState("");
  const [chainId, setChainId] = useState<ChainId>("56");
  const [scanState, setScanState] = useState<"IDLE" | "SCANNING" | "COMPLETE" | "ERROR">("IDLE");
  const [scanStep, setScanStep] = useState<string>("");
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const handleScan = async () => {
    if (!address) return;
    setScanState("SCANNING");
    setResult(null);

    // Animation Steps
    setScanStep("🛰️ Connecting to GoPlus Nodes...");
    await new Promise(r => setTimeout(r, 800));
    setScanStep(`🔍 Scanning Chain ID: ${chainId}...`);
    await new Promise(r => setTimeout(r, 800));
    setScanStep("⚡ Checking Vital Signs (DexScreener)...");

    try {
      const data = await fetchTokenSecurity(chainId, address);
      await new Promise(r => setTimeout(r, 800));
      setResult(data);
      setScanState("COMPLETE");
    } catch (e) {
      setScanState("ERROR");
    }
  };

  const radarData = result ? [
    { subject: "DNA", A: result.metrics.dna, fullMark: 100 },
    { subject: "Code", A: result.metrics.code, fullMark: 100 },
    { subject: "Liquidity", A: result.metrics.liquidity, fullMark: 100 },
    { subject: "Tax", A: result.metrics.tax, fullMark: 100 },
    { subject: "Holders", A: result.metrics.holders, fullMark: 100 },
  ] : [];

  const themeColor = result?.riskLevel === 'ZOMBIE' ? 'text-gray-500' : result?.riskLevel === 'HIGH' ? 'text-neon-red' : result?.riskLevel === 'MEDIUM' ? 'text-neon-yellow' : 'text-neon-green';
  const borderColor = result?.riskLevel === 'ZOMBIE' ? 'border-gray-500' : result?.riskLevel === 'HIGH' ? 'border-[#FF3333]' : result?.riskLevel === 'MEDIUM' ? 'border-[#FFC300]' : 'border-[#00FF41]';

  return (
    <main className="min-h-screen p-4 md:p-8 flex flex-col font-mono relative overflow-hidden text-[#00FF41] selection:bg-[#00FF41] selection:text-black">

      {/* Background */}
      <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-green-900 via-black to-black"></div>
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(0,255,65,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,65,0.02)_1px,transparent_1px)] bg-[size:20px_20px]"></div>

      {/* Navbar */}
      <nav className="flex justify-between items-center mb-8 border-b border-[#00FF41]/20 pb-4 z-10">
        <div className="flex items-center gap-3">
          <Crosshair className="w-6 h-6 animate-spin-slow" />
          <h1 className="text-xl font-bold tracking-[0.2em] text-neon-green">SNIPER SCOPE AI <span className="text-xs opacity-50 ml-2">LIVE</span></h1>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold tracking-widest bg-[#00FF41]/5 px-4 py-2 rounded border border-[#00FF41]/20 text-[#00FF41]">
          <Globe className="w-4 h-4" /> CONNECTED
        </div>
      </nav>

      {/* Hero Section (Input) */}
      <AnimatePresence mode="wait">
        {scanState !== "COMPLETE" && scanState !== "ERROR" && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="flex flex-col items-center justify-center flex-1 z-10 min-h-[60vh]"
          >
            <div className="w-full max-w-4xl relative">
              <div className="absolute -inset-1 bg-[#00FF41] rounded opacity-10 blur-xl"></div>
              <div className="relative bg-black border border-[#00FF41]/50 p-2 flex flex-col md:flex-row items-center shadow-[0_0_50px_rgba(0,255,65,0.1)] gap-2">

                {/* Chain Selector */}
                <div className="relative w-full md:w-48 h-16 bg-black border border-[#00FF41]/20 flex items-center px-4 cursor-pointer group">
                  <select
                    value={chainId}
                    onChange={(e) => setChainId(e.target.value as ChainId)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  >
                    {CHAINS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                  <div className="flex items-center justify-between w-full">
                    <span className="font-bold">{CHAINS.find(c => c.id === chainId)?.name}</span>
                    <ChevronDown className="w-4 h-4 opacity-50" />
                  </div>
                </div>

                {/* Input */}
                <div className="flex-1 flex items-center w-full bg-black border border-[#00FF41]/20 h-16 px-4">
                  <Search className="w-5 h-5 opacity-50 mr-2" />
                  <input
                    className="w-full bg-transparent border-none outline-none text-[#00FF41] placeholder-[#00FF41]/30 font-bold tracking-widest uppercase"
                    placeholder="ENTER CONTRACT ADDRESS..."
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    disabled={scanState === "SCANNING"}
                  />
                </div>

                {/* Button */}
                <button
                  onClick={handleScan}
                  disabled={scanState === "SCANNING" || !address}
                  className="bg-[#00FF41] text-black font-black px-8 h-16 hover:bg-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap w-full md:w-auto"
                >
                  {scanState === "SCANNING" ? "SCANNING..." : "SCAN TARGET"}
                </button>
              </div>
            </div>

            {/* Scan Text Animation */}
            {scanState === "SCANNING" && (
              <motion.div
                key={scanStep}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-12 text-2xl font-bold tracking-[0.2em] text-neon-green crt-flicker"
              >
                {scanStep}
              </motion.div>
            )}
          </motion.section>
        )}
      </AnimatePresence>


      {/* ERROR STATE */}
      {scanState === "ERROR" && (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 z-20">
          <div className="text-neon-red text-6xl mb-4"><AlertOctagon className="w-24 h-24" /></div>
          <h2 className="text-3xl font-bold text-neon-red tracking-widest mb-2">CONNECTION ERROR</h2>
          <p className="opacity-70 mb-8 max-w-md">Target unreachable. Verify Chain ID and Contract Address. The signal was lost in the void.</p>
          <button
            onClick={() => setScanState("IDLE")}
            className="border border-[#FF3333] text-[#FF3333] px-8 py-3 hover:bg-[#FF3333] hover:text-black font-bold transition-all"
          >
            RETRY CONNECTION
          </button>
        </div>
      )}


      {/* RESULTS DISPLAY */}
      {result && scanState === "COMPLETE" && (
        <motion.section
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-7xl mx-auto w-full z-10 pb-8"
        >
          {/* LEFT PANEL */}
          <div className="flex flex-col gap-6">
            <div className="bg-black/90 border border-[#00FF41]/20 p-6 relative h-[400px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid stroke="#00FF41" strokeOpacity={0.2} />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#00FF41', fontSize: 11, fontFamily: 'monospace' }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar name="Metrics" dataKey="A" stroke="#00FF41" strokeWidth={2} fill="#00FF41" fillOpacity={0.3} />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {/* MARKET VITALS (NEW) */}
            <div className="bg-black/80 border border-white/10 p-6">
              <span className="text-xs uppercase opacity-50 mb-4 block">Market Vitals (DexScreener)</span>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="flex flex-col items-center">
                  <TrendingDown className={clsx("w-5 h-5 mb-2", result.market.isZombie ? "text-red-500" : "text-green-500")} />
                  <span className="text-[10px] opacity-70">LIQUIDITY</span>
                  <span className={clsx("font-bold", result.market.isZombie ? "text-red-500" : "text-white")}>
                    ${result.market.liquidityUsd.toLocaleString()}
                  </span>
                </div>
                <div className="flex flex-col items-center">
                  <BarChart3 className={clsx("w-5 h-5 mb-2", result.market.isIlliquid ? "text-red-500" : "text-green-500")} />
                  <span className="text-[10px] opacity-70">24H VOL</span>
                  <span className={clsx("font-bold", result.market.isIlliquid ? "text-red-500" : "text-white")}>
                    ${result.market.volume24h.toLocaleString()}
                  </span>
                </div>
                <div className="flex flex-col items-center">
                  <DollarSign className="w-5 h-5 mb-2 text-white" />
                  <span className="text-[10px] opacity-70">MKT CAP</span>
                  <span className="font-bold text-white">
                    ${result.market.fdv.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL */}
          <div className="flex flex-col gap-6 h-[600px]">
            <div className={clsx("p-8 border-l-4 bg-gradient-to-r from-white/5 to-transparent shrink-0", borderColor)}>
              <h2 className={clsx("text-4xl font-black tracking-tighter mb-2", themeColor)}>
                {result.headline}
              </h2>
              <div className="flex items-center gap-2 opacity-80 text-xs tracking-widest uppercase font-bold">
                <Terminal className="w-4 h-4" /> Result for: {address.slice(0, 6)}...{address.slice(-4)}
              </div>
            </div>

            <div className="flex-1 bg-black border border-white/10 overflow-hidden flex flex-col">
              <div className="p-3 border-b border-white/10 bg-white/5 text-xs font-bold uppercase tracking-widest flex justify-between">
                <span>Live Security Checklist</span>
                <span className="opacity-50">GoPlus API</span>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 font-mono text-sm leading-relaxed custom-scrollbar">
                {result.checklist.map((item) => (
                  <div key={item.id} className="flex justify-between items-center border-b border-white/5 pb-2 last:border-0 last:pb-0">
                    <div className="flex items-center gap-2">
                      <span className={clsx(
                        "font-bold",
                        item.status === "SAFE" ? "text-green-500" : item.status === "WARNING" ? "text-yellow-500" : "text-red-500"
                      )}>
                        [{item.status === "SAFE" ? "OK" : "ERR"}]
                      </span>
                      <span className="opacity-70">{item.label}</span>
                    </div>
                    <span className="font-bold text-white text-right max-w-[150px] truncate" title={item.value}>
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </motion.section>
      )}

    </main>
  );
}
