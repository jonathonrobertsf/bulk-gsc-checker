"use client";

import { useState } from "react";
import { useSite } from "../SiteContext";
import { Plus, Trash2, Send, Loader2, CheckCircle, XCircle, RefreshCw, ExternalLink } from "lucide-react";

interface SitemapEntry {
  path: string;
  lastSubmitted?: string;
  isPending?: boolean;
  warnings?: number;
  errors?: number;
  contents?: { type: string; submitted: number; indexed: number }[];
}

interface SubmitRow {
  url: string;
  status: "idle" | "submitting" | "success" | "error";
  error?: string;
}

export default function SitemapSubmitter() {
  const { selectedSite, sitesLoaded } = useSite();
  const [existingSitemaps, setExistingSitemaps] = useState<SitemapEntry[]>([]);
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [existingError, setExistingError] = useState<string | null>(null);

  const [input, setInput] = useState("");
  const [rows, setRows] = useState<SubmitRow[]>([]);

  const loadExisting = async () => {
    if (!selectedSite) return;
    setLoadingExisting(true);
    setExistingError(null);
    try {
      const res = await fetch(`/api/gsc/sitemaps?siteUrl=${encodeURIComponent(selectedSite)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setExistingSitemaps(data.sitemaps);
    } catch (e: unknown) {
      setExistingError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoadingExisting(false);
    }
  };

  const addUrls = () => {
    const parsed = input.split(/[\n,]+/).map(u => u.trim()).filter(u => u.startsWith("http"));
    const existing = new Set(rows.map(r => r.url));
    const newRows = parsed.filter(u => !existing.has(u)).map(url => ({ url, status: "idle" as const }));
    setRows(prev => [...prev, ...newRows]);
    setInput("");
  };

  const submitAll = async () => {
    if (!selectedSite) return;
    setRows(prev => prev.map(r => ({ ...r, status: "submitting", error: undefined })));
    const results = await Promise.allSettled(
      rows.map(async row => {
        const res = await fetch("/api/gsc/sitemaps", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ siteUrl: selectedSite, feedpath: row.url }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed");
        return row.url;
      })
    );
    setRows(prev => prev.map((r, i) => ({
      ...r,
      status: results[i].status === "fulfilled" ? "success" : "error",
      error: results[i].status === "rejected" ? (results[i] as PromiseRejectedResult).reason?.message : undefined,
    })));
  };

  const submitSingle = async (url: string, index: number) => {
    if (!selectedSite) return;
    setRows(prev => prev.map((r, i) => i === index ? { ...r, status: "submitting", error: undefined } : r));
    try {
      const res = await fetch("/api/gsc/sitemaps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteUrl: selectedSite, feedpath: url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setRows(prev => prev.map((r, i) => i === index ? { ...r, status: "success" } : r));
    } catch (e: unknown) {
      setRows(prev => prev.map((r, i) => i === index ? { ...r, status: "error", error: e instanceof Error ? e.message : "Failed" } : r));
    }
  };

  if (!sitesLoaded) {
    return <p className="text-gray-500 text-sm">Load a Search Console property above first.</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Existing Sitemaps */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-300">Existing Sitemaps</h3>
          <button onClick={loadExisting} disabled={loadingExisting} className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-gray-700 text-gray-400 hover:text-gray-200 rounded-lg transition-colors disabled:opacity-50">
            {loadingExisting ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
            Load
          </button>
        </div>
        {existingError && <p className="text-sm text-red-400">{existingError}</p>}
        {existingSitemaps.length === 0 && !loadingExisting && !existingError && (
          <p className="text-sm text-gray-600">Click Load to fetch existing sitemaps.</p>
        )}
        {existingSitemaps.length > 0 && (
          <div className="divide-y divide-gray-800">
            {existingSitemaps.map((s) => (
              <div key={s.path} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-blue-400 font-mono truncate max-w-lg">{s.path}</p>
                  {s.lastSubmitted && (
                    <p className="text-xs text-gray-500 mt-0.5">Submitted: {new Date(s.lastSubmitted).toLocaleDateString()}</p>
                  )}
                </div>
                <div className="flex items-center gap-3 text-xs flex-shrink-0">
                  {s.errors !== undefined && s.errors > 0 && (
                    <span className="text-red-400">{s.errors} errors</span>
                  )}
                  {s.warnings !== undefined && s.warnings > 0 && (
                    <span className="text-yellow-400">{s.warnings} warnings</span>
                  )}
                  {s.contents?.map(c => (
                    <span key={c.type} className="text-gray-500">{c.indexed}/{c.submitted} indexed</span>
                  ))}
                  <a href={s.path} target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-gray-300">
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submit New */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-3">Submit New Sitemaps</h3>
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={"https://example.com/sitemap.xml\nhttps://example.com/sitemap-posts.xml"}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y min-h-[80px] font-mono"
        />
        <div className="flex justify-end mt-3 gap-2">
          <button onClick={addUrls} disabled={!input.trim()} className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:opacity-40 rounded-lg text-sm transition-colors">
            <Plus className="w-4 h-4" /> Add
          </button>
          {rows.length > 0 && (
            <button onClick={submitAll} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-medium transition-colors">
              <Send className="w-4 h-4" /> Submit All
            </button>
          )}
        </div>
      </div>

      {rows.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <div className="divide-y divide-gray-800">
            {rows.map((row, i) => (
              <div key={row.url} className="p-4 flex items-center gap-3">
                <div className="flex-shrink-0">
                  {row.status === "submitting" ? <Loader2 className="w-4 h-4 text-blue-400 animate-spin" /> :
                   row.status === "success" ? <CheckCircle className="w-4 h-4 text-emerald-400" /> :
                   row.status === "error" ? <XCircle className="w-4 h-4 text-red-400" /> :
                   <div className="w-4 h-4 rounded-full border border-gray-600" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-mono text-gray-200 truncate">{row.url}</p>
                  {row.error && <p className="text-xs text-red-400 mt-0.5">{row.error}</p>}
                  {row.status === "success" && <p className="text-xs text-emerald-400 mt-0.5">Submitted successfully</p>}
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => submitSingle(row.url, i)} disabled={row.status === "submitting"} className="p-1.5 text-gray-500 hover:text-blue-400 rounded-md hover:bg-gray-700 disabled:opacity-40 transition-colors" title="Resubmit">
                    <Send className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => setRows(prev => prev.filter((_, j) => j !== i))} className="p-1.5 text-gray-500 hover:text-red-400 rounded-md hover:bg-gray-700 transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
