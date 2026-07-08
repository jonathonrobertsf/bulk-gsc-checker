"use client";

import { useState } from "react";
import { useSite } from "../SiteContext";
import { Link, Loader2, Search, AlertTriangle, CheckCircle, Download } from "lucide-react";

interface CanonicalResult {
  url: string;
  userCanonical: string | null;
  googleCanonical: string | null;
  mismatch: boolean;
  verdict: string;
  error: string | null;
}

function exportCSV(rows: CanonicalResult[]) {
  const header = "URL,User Canonical,Google Canonical,Mismatch,Verdict\n";
  const body = rows.map(r =>
    `"${r.url}","${r.userCanonical || ""}","${r.googleCanonical || ""}",${r.mismatch},${r.verdict}`
  ).join("\n");
  const blob = new Blob([header + body], { type: "text/csv" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "canonical-check.csv"; a.click();
}

export default function CanonicalChecker() {
  const { selectedSite, sitesLoaded } = useSite();
  const [input, setInput] = useState("");
  const [results, setResults] = useState<CanonicalResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const check = async () => {
    if (!selectedSite) return;
    const urls = input.split(/[\n,]+/).map(u => u.trim()).filter(u => u.startsWith("http"));
    if (urls.length === 0) return;
    setLoading(true); setError(null);
    try {
      const res = await fetch("/api/gsc/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls, siteUrl: selectedSite }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const mapped: CanonicalResult[] = data.results.map((r: {
        url: string; googleCanonical: string | null; userCanonical: string | null; verdict: string; error: string | null;
      }) => ({
        url: r.url,
        userCanonical: r.userCanonical,
        googleCanonical: r.googleCanonical,
        mismatch: !!(r.googleCanonical && r.userCanonical && r.googleCanonical !== r.userCanonical),
        verdict: r.verdict,
        error: r.error,
      }));
      setResults(mapped);
      setInput("");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  const mismatches = results.filter(r => r.mismatch).length;

  if (!sitesLoaded) return <p className="text-gray-500 text-sm">Load a Search Console property above first.</p>;

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-3">Enter URLs to check canonicals</h3>
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={"https://example.com/page-1\nhttps://example.com/page-2"}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y min-h-[100px] font-mono"
        />
        <div className="flex justify-end mt-3">
          <button onClick={check} disabled={loading || !input.trim()} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {loading ? "Checking..." : "Check Canonicals"}
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>}

      {results.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-sm">
              <span className="text-gray-400"><span className="text-gray-200 font-medium">{results.length}</span> URLs checked</span>
              {mismatches > 0 ? (
                <span className="flex items-center gap-1 text-amber-400"><AlertTriangle className="w-3.5 h-3.5" />{mismatches} canonical mismatch{mismatches > 1 ? "es" : ""}</span>
              ) : (
                <span className="flex items-center gap-1 text-emerald-400"><CheckCircle className="w-3.5 h-3.5" />No mismatches found</span>
              )}
            </div>
            <button onClick={() => exportCSV(results)} className="flex items-center gap-2 px-3 py-1.5 border border-gray-700 text-gray-400 hover:text-gray-200 rounded-lg text-sm transition-colors">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="divide-y divide-gray-800">
              {results.map((r, i) => (
                <div key={i} className={`p-4 ${r.mismatch ? "bg-amber-500/5 border-l-2 border-amber-500/50" : ""}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="flex-shrink-0 mt-0.5">
                        {r.error ? <AlertTriangle className="w-4 h-4 text-red-400" /> :
                         r.mismatch ? <AlertTriangle className="w-4 h-4 text-amber-400" /> :
                         <CheckCircle className="w-4 h-4 text-emerald-400" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-mono text-gray-200 truncate">{r.url}</p>
                        {r.error && <p className="text-xs text-red-400 mt-1">{r.error}</p>}
                        <div className="mt-2 flex flex-col gap-1.5">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-gray-500 w-28 flex-shrink-0">Your canonical:</span>
                            <span className="text-gray-300 font-mono truncate">{r.userCanonical || r.url}</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-gray-500 w-28 flex-shrink-0">Google selected:</span>
                            <span className={`font-mono truncate ${r.mismatch ? "text-amber-400" : r.googleCanonical ? "text-emerald-400" : "text-gray-600"}`}>
                              {r.googleCanonical || <span className="text-gray-500">not yet indexed</span>}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      {r.mismatch && (
                        <span className="px-2 py-1 rounded text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                          Mismatch
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {results.length === 0 && !loading && !error && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Link className="w-8 h-8 text-gray-700 mb-3" />
          <p className="text-gray-500 text-sm">Paste URLs to check if Google&apos;s chosen canonical matches yours.</p>
        </div>
      )}
    </div>
  );
}
