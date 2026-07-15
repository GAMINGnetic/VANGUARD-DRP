"use client";

import { useState, useEffect } from "react";
import CyberGlobe from "./components/CyberGlobe";
import {
  Shield, ShieldAlert, ShieldCheck, Search, AlertTriangle, Radio,
  Server, CheckCircle2, Bug, Eye, Ban, Skull, History, Clock, Zap, ChevronRight, Trash2,
  Globe, CalendarDays, Landmark
} from "lucide-react";

type HistoryItem = {
  url: string;
  is_safe: boolean;
  timestamp: number;
};

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("vanguard_history");
    if (saved) {
      setHistory(JSON.parse(saved));
    }
  }, []);

  const saveToHistory = (targetUrl: string, isSafe: boolean) => {
    setHistory(prev => {
      const filtered = prev.filter(item => item.url !== targetUrl);
      const newHistory = [{ url: targetUrl, is_safe: isSafe, timestamp: Date.now() }, ...filtered].slice(0, 10);
      localStorage.setItem("vanguard_history", JSON.stringify(newHistory));
      return newHistory;
    });
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem("vanguard_history");
  };

  const handleScan = async (scanTarget: string = url) => {
    if (!scanTarget) return;
    setLoading(true);
    setError("");
    setResult(null);
    setUrl(scanTarget);
    const startTime = Date.now();
    
    try {
      // Dynamic IP so it works on your phone over Wi-Fi
      const backendUrl = `http://${window.location.hostname}:8000/api/scan`;
      const response = await fetch(backendUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: scanTarget }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        if (response.status === 429 || response.status === 401) {
          throw new Error("API Rate Limit Exceeded: Vanguard engine cooling down. Wait 60 seconds.");
        }
        throw new Error(errorData.detail || "Sandbox telemetry extraction failed.");
      }

      const data = await response.json();
      const elapsedTime = Date.now() - startTime;
      
      if (elapsedTime < 1500) {
        await new Promise(resolve => setTimeout(resolve, 1500 - elapsedTime));
      }
      
      setResult(data);
      saveToHistory(data.target_url, data.is_safe);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#090d16] text-slate-100 font-sans selection:bg-blue-500/30 overflow-hidden relative">
      <aside className="w-72 bg-slate-950/50 border-r border-slate-800/60 hidden md:flex flex-col z-20 backdrop-blur-xl">
        <div className="p-6 border-b border-slate-800/60 flex items-center gap-3">
          <Shield className="w-6 h-6 text-blue-500" />
          <h2 className="font-black tracking-widest uppercase text-sm text-slate-200">Vanguard Logs</h2>
        </div>
        <div className="p-4 flex items-center justify-between text-xs font-mono text-slate-500">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4" />
            <span>RECENT SCANS</span>
          </div>
          {history.length > 0 && (
            <button onClick={clearHistory} className="hover:text-red-400 transition-colors" title="Clear Logs">
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
          {history.length === 0 ? (
            <div className="text-center p-6 text-slate-600 font-mono text-xs border border-slate-800/50 rounded-xl bg-slate-900/20 border-dashed">
              No telemetry data in local cache.
            </div>
          ) : (
            history.map((item, idx) => (
              <button
                key={idx}
                onClick={() => handleScan(item.url)}
                disabled={loading}
                className="w-full text-left p-3 rounded-xl border border-slate-800/40 bg-slate-900/20 hover:bg-slate-800/40 hover:border-blue-500/30 transition-all group flex items-center justify-between"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${item.is_safe ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]'}`} />
                  <div className="truncate">
                    <p className="text-xs font-mono text-slate-300 truncate">{item.url.replace(/^https?:\/\//, '')}</p>
                    <p className="text-[9px] font-mono text-slate-600 flex items-center gap-1 mt-1">
                      <Clock className="w-3 h-3" /> {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
              </button>
            ))
          )}
        </div>
      </aside>
      
      <main className="flex-1 flex flex-col items-center p-6 md:p-12 overflow-y-auto relative bg-[#090d16]">
        {/* THE 3D CYBER GLOBE BACKGROUND */}
        <CyberGlobe activeCountry={result?.whois_data?.country || null} />
        
        {/* Fade overlay so the globe doesn't make text hard to read */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#090d16]/40 via-[#090d16]/70 to-[#090d16] pointer-events-none z-0"></div>
        
        <div className="w-full max-w-4xl flex justify-between items-center mb-12 text-[10px] tracking-[0.2em] font-mono text-slate-500 uppercase z-10 mt-4 md:mt-0">
          <div className="flex items-center gap-2">
            <Radio className="w-3.5 h-3.5 text-blue-500 animate-pulse" />
            <span>DRP Network: Online</span>
          </div>
          <div className="flex items-center gap-2">
            <Server className="w-3.5 h-3.5 text-emerald-500" />
            <span>Local Core: Port 8000</span>
          </div>
        </div>
        
        <div className="text-center mb-10 z-10 mt-8">
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter bg-gradient-to-r from-slate-100 via-blue-100 to-blue-400 bg-clip-text text-transparent uppercase">
            Vanguard DRP
          </h1>
          <p className="text-slate-400 text-sm tracking-wide max-w-md mx-auto mt-2 font-mono">
            Digital Risk Protection Platform // Link Sandbox Core
          </p>
        </div>
        
        <div className="w-full max-w-3xl flex flex-col sm:flex-row gap-3 mb-10 bg-slate-900/30 p-2.5 rounded-2xl border border-slate-800/80 backdrop-blur-md shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-10">
          <div className="flex-1 flex items-center bg-slate-950/60 border border-slate-800/80 rounded-xl px-4 focus-within:border-blue-500/60 transition-all">
            <Search className="w-5 h-5 text-slate-500 mr-3 shrink-0" />
            <input
              type="text"
              placeholder="Input target URL path structure..."
              className="w-full py-4 bg-transparent text-slate-200 placeholder-slate-600 focus:outline-none text-sm font-mono tracking-wide"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleScan(url)}
              disabled={loading}
            />
          </div>
          <button
            onClick={() => handleScan(url)}
            disabled={loading || !url}
            className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-900 disabled:text-slate-600 px-8 py-4 rounded-xl font-bold tracking-wider text-xs font-mono uppercase transition-all duration-200 shadow-lg border border-blue-400/20 hover:border-blue-400/40 active:scale-[0.98] shrink-0"
          >
            {loading ? "Interrogating..." : "Execute Scan"}
          </button>
        </div>
        
        {loading && (
          <div className="w-full max-w-3xl border border-blue-500/20 bg-slate-900/40 p-8 rounded-2xl backdrop-blur-md flex flex-col items-center justify-center text-center gap-4 z-10 shadow-[0_0_40px_rgba(59,130,246,0.05)]">
            <div className="relative flex items-center justify-center w-16 h-16">
              <div className="absolute inset-0 border-4 border-blue-500/10 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <Shield className="w-6 h-6 text-blue-400 animate-pulse" />
            </div>
            <div className="space-y-1">
              <p className="text-blue-400 font-mono text-xs tracking-[0.15em] uppercase">Sandbox Engine Engaged</p>
              <p className="text-slate-400 font-mono text-[11px]">Analyzing multi-vendor intelligence & infrastructure...</p>
            </div>
          </div>
        )}
        
        {error && (
          <div className="w-full max-w-3xl bg-red-950/20 border border-red-500/30 p-5 rounded-xl text-red-300 text-xs font-mono flex gap-3 items-center z-10 backdrop-blur-md">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
            <span><strong className="text-red-400 font-bold">SYSTEM EXCEPTION:</strong> {error}</span>
          </div>
        )}
        
        {result && (
          <div className="w-full max-w-3xl bg-slate-900/40 border border-slate-800/80 p-6 md:p-8 rounded-2xl shadow-[0_30px_70px_rgba(0,0,0,0.6)] backdrop-blur-xl z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 border-b border-slate-800/60 pb-6 relative">
              {result.cached && (
                <div className="absolute -top-3 md:-top-10 right-0 flex items-center gap-1.5 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 px-3 py-1.5 rounded-full text-[10px] font-mono font-bold tracking-widest uppercase">
                  <Zap className="w-3 h-3 fill-yellow-400" />
                  Local Cache Hit
                </div>
              )}
              <div className="flex items-center gap-4 mt-4 md:mt-0">
                <div className={`p-4 rounded-xl border ${result.is_safe ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-400" : "bg-red-500/5 border-red-500/20 text-red-400"}`}>
                  {result.is_safe ? <ShieldCheck className="w-8 h-8" /> : <ShieldAlert className="w-8 h-8" />}
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500 block mb-0.5">Threat Matrix Verdict</span>
                  <h2 className={`text-xl font-black font-mono tracking-wider uppercase ${result.is_safe ? 'text-emerald-400' : 'text-red-400'}`}>
                    {result.is_safe ? "Baseline Clear" : result.threat_matrix?.phishing?.length > 0 ? "Phishing Payload Detected" : result.threat_matrix?.malware?.length > 0 ? "Malware Signature Match" : "High-Risk Domain Flags"}
                  </h2>
                </div>
              </div>
            </div>
            
            {/* Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-slate-950/60 border border-slate-800/50 p-5 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-slate-500 block mb-2">Threat Score</span>
                <div className="flex items-end justify-between">
                  <span className={`text-3xl font-black font-mono ${result.risk_score > 0 ? 'text-red-500' : 'text-emerald-500'}`}>{result.risk_score}</span>
                  <span className="text-slate-700 font-mono text-xs pb-1">/ 100</span>
                </div>
              </div>
              <div className="bg-slate-950/60 border border-slate-800/50 p-5 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-slate-500 block mb-2">Blacklist Matches</span>
                <div className="flex items-end justify-between">
                  <span className={`text-3xl font-black font-mono ${result.is_safe ? 'text-slate-400' : 'text-red-500'}`}>{result.malicious_hits}</span>
                  <span className="text-slate-700 font-mono text-xs pb-1">/ Engines</span>
                </div>
              </div>
              <div className="bg-slate-950/60 border border-slate-800/50 p-5 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-slate-500 block mb-2">Clean Passports</span>
                <div className="flex items-end justify-between">
                  <span className="text-3xl font-black font-mono text-emerald-500">{result.raw_stats.harmless}</span>
                  <span className="text-slate-700 font-mono text-xs pb-1">/ Engines</span>
                </div>
              </div>
            </div>

            {/* INFRASTRUCTURE ANALYSIS BAR */}
            {result.whois_data && (
              <div className="mb-8 grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-950/60 border border-slate-800/50 rounded-xl p-4">
                <div className="flex items-center gap-3 border-r-0 sm:border-r border-slate-800/50">
                  <Globe className="w-5 h-5 text-slate-500" />
                  <div>
                    <span className="text-[9px] font-mono uppercase tracking-[0.1em] text-slate-500 block">Host Region</span>
                    <span className="text-xs font-bold font-mono text-slate-300">{result.whois_data.country || "Unknown"}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 border-r-0 sm:border-r border-slate-800/50 pl-0 sm:pl-4">
                  <Landmark className="w-5 h-5 text-slate-500" />
                  <div>
                    <span className="text-[9px] font-mono uppercase tracking-[0.1em] text-slate-500 block">Registrar</span>
                    <span className="text-xs font-bold font-mono text-slate-300 truncate max-w-[120px] block" title={result.whois_data.registrar}>{result.whois_data.registrar || "Unknown"}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 pl-0 sm:pl-4">
                  <CalendarDays className="w-5 h-5 text-slate-500" />
                  <div>
                    <span className="text-[9px] font-mono uppercase tracking-[0.1em] text-slate-500 block">Domain Age</span>
                    <span className={`text-xs font-bold font-mono ${result.whois_data.days_old < 30 ? 'text-red-400' : 'text-slate-300'}`}>
                      {result.whois_data.days_old > 0 ? `${result.whois_data.days_old} Days Old` : "Data Obfuscated"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Matrix */}
            <div className="border-t border-slate-800/60 pt-6">
              <h3 className="text-xs font-mono uppercase tracking-[0.15em] text-slate-400 mb-4">Intelligence Categorization</h3>
              {!result.is_safe && result.threat_matrix ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className={`p-4 rounded-xl border ${result.threat_matrix.malware.length > 0 ? 'bg-red-950/20 border-red-900/50' : 'bg-slate-950/60 border-slate-800/50'}`}>
                    <div className="flex items-center gap-2 mb-3">
                      <Bug className={`w-4 h-4 ${result.threat_matrix.malware.length > 0 ? 'text-red-500' : 'text-slate-600'}`} />
                      <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-300">Malware / Trojans</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {result.threat_matrix.malware.length > 0 ? result.threat_matrix.malware.map((e: string, i: number) => (
                        <span key={i} className="text-[10px] font-mono px-2 py-1 bg-red-500/10 text-red-400 rounded-md border border-red-500/20">{e}</span>
                      )) : <span className="text-[10px] font-mono text-slate-600">No signatures detected.</span>}
                    </div>
                  </div>
                  
                  <div className={`p-4 rounded-xl border ${result.threat_matrix.phishing.length > 0 ? 'bg-orange-950/20 border-orange-900/50' : 'bg-slate-950/60 border-slate-800/50'}`}>
                    <div className="flex items-center gap-2 mb-3">
                      <Skull className={`w-4 h-4 ${result.threat_matrix.phishing.length > 0 ? 'text-orange-500' : 'text-slate-600'}`} />
                      <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-300">Phishing / Deception</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {result.threat_matrix.phishing.length > 0 ? result.threat_matrix.phishing.map((e: string, i: number) => (
                        <span key={i} className="text-[10px] font-mono px-2 py-1 bg-orange-500/10 text-orange-400 rounded-md border border-orange-500/20">{e}</span>
                      )) : <span className="text-[10px] font-mono text-slate-600">No signatures detected.</span>}
                    </div>
                  </div>
                  
                  <div className={`p-4 rounded-xl border ${result.threat_matrix.tracking.length > 0 ? 'bg-yellow-950/20 border-yellow-900/50' : 'bg-slate-950/60 border-slate-800/50'}`}>
                    <div className="flex items-center gap-2 mb-3">
                      <Eye className={`w-4 h-4 ${result.threat_matrix.tracking.length > 0 ? 'text-yellow-500' : 'text-slate-600'}`} />
                      <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-300">IP Trackers / Spyware</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {result.threat_matrix.tracking.length > 0 ? result.threat_matrix.tracking.map((e: string, i: number) => (
                        <span key={i} className="text-[10px] font-mono px-2 py-1 bg-yellow-500/10 text-yellow-400 rounded-md border border-yellow-500/20">{e}</span>
                      )) : <span className="text-[10px] font-mono text-slate-600">No signatures detected.</span>}
                    </div>
                  </div>
                  
                  <div className={`p-4 rounded-xl border ${result.threat_matrix.blacklist.length > 0 ? 'bg-blue-950/20 border-blue-900/50' : 'bg-slate-950/60 border-slate-800/50'}`}>
                    <div className="flex items-center gap-2 mb-3">
                      <Ban className={`w-4 h-4 ${result.threat_matrix.blacklist.length > 0 ? 'text-blue-500' : 'text-slate-600'}`} />
                      <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-300">General Blacklist</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {result.threat_matrix.blacklist.length > 0 ? result.threat_matrix.blacklist.map((e: string, i: number) => (
                        <span key={i} className="text-[10px] font-mono px-2 py-1 bg-blue-500/10 text-blue-400 rounded-md border border-blue-500/20">{e}</span>
                      )) : <span className="text-[10px] font-mono text-slate-600">No signatures detected.</span>}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 text-xs font-mono text-emerald-400 bg-emerald-950/10 border border-emerald-900/30 p-4 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Integrated scans returned absolute zero payload hazards. Matrix classification bypassed.</span>
                </div>
              )}
            </div>
          </div>
        )}
        
        <div className="mt-16 pb-8 z-10 font-mono text-[11px] tracking-widest text-slate-600 hover:text-slate-400 transition-colors duration-300 text-center">
          <span>// CORE ENGINE V1.4.2 // </span>
          <a href="https://www.instagram.com/4rithv1/" target="_blank" rel="noopener noreferrer" className="text-blue-500/80 hover:text-pink-400 font-bold underline decoration-blue-500/20 hover:decoration-pink-500/50 transition-all duration-200">
            MADE BY 4RITHV1
          </a>
        </div>
      </main>
    </div>
  );
}