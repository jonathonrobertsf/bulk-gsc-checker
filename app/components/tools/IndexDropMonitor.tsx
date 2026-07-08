"use client";

import { useState, useEffect } from "react";
import { useSite } from "../SiteContext";
import { Bell, Loader2, Plus, Trash2, RefreshCw, CheckCircle, XCircle, AlertCircle, Clock } from "lucide-react";

interface MonitoredUrl {
  url: string;
  lastVerdict: string | null;
  lastChecked: string | null;
  previousVerdict: string | null;
  dropped: boolean;
}

const STORAGE_KEY = "gsc-monitor-urls";

function loadStored(siteUrl: string): MonitoredUrl[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}-${siteUrl}`);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveStored(siteUrl: string, urls: MonitoredUrl[]) {
  localStorage.setItem(`${STORAGE_KEY}-${siteUrl}`, JSON.stringify(urls));
}

export default function IndexDropMonitor() {
  const { selectedSite, sitesLoaded } = useSite();
  const [monitored, setMonitored] = useState<MonitoredUrl[]>([]);
  const [input, setInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedSite) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMonitored(() => loadStored(selectedSite));
    }
  }, [selectedSite]);

  const addUrls = () => {
    const parsed = input.split(/[\n,]+/).map(u => u.trim()).filter(u => u.startsWith("http"));
    const existing = new Set(monitored.map(m => m.url));
    const newEntries: MonitoredUrl[] = parsed.filter(u => !existing.has(u)).map(url => ({
      url, lastVerdict: null, lastChecked: null, previousVerdict: null, dropped: false,
    }));
    const updated = [...monitored, ...newEntries];
    setMonitored(updated);
    saveStored(selectedSite, updated);
    setInput("");
  };

  const remove = (url: string) => {
    const updated = monitored.filter(m => m.url !== url);
    setMonitored(updated);
    saveStored(selectedSite, updated);
  };

  const checkAll = async () => {
    if (!selectedSite || monitored.length === 0) return;
    setChecking(true); setError(null);
    try {
      const res = await fetch("/api/gsc/index-monitor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: monitored.map(m => m.url), siteUrl: selectedSite }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const now = new Date().toISOString();
      const updated = monitored.map(m => {
        const result = data.results.find((r: { url: string; verdict: string }) => r.url === m.url);
        if (!result) return m;
        const dropped = m.lastVerdict === "PASS" && result.verdict !== "PASS";
        return { ...m, previousVerdict: m.lastVerdict, lastVerdict: result.verdict, lastChecked: now, dropped };
      });
      setMonitored(updated);
      saveStored(selectedSite, updated);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setChecking(false);
    }
  };

  const droppedCount = monitored.filter(m => m.dropped).length;
  const indexedCount = monitored.filter(m => m.lastVerdict === "PASS").length;

  if (!sitesLoaded) return <p className="text-gray-500 text-sm">Load a Search Console property above first.</p>;

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 text-sm text-blue-300 flex gap-2">
        <Bell className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <div>Add important URLs to monitor. Re-check them periodically to detect if any previously-indexed pages drop out of Google&apos;s index. State is saved locally in your browser.</div>
      </div>

      {droppedCount > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-center gap-3">
          <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <p className="text-sm text-red-300 font-medium">{droppedCount} URL{droppedCount > 1 ? "s have" : " has"} dropped out of the index since last check!</p>
        </div>
      )}

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-3">Add URLs to Monitor</h3>
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={"https://example.com/important-page\nhttps://example.com/another-page"}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y min-h-[80px] font-mono"
        />
        <div className="flex justify-end mt-3">
          <button onClick={addUrls} disabled={!input.trim()} className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:opacity-40 rounded-lg text-sm transition-colors">
            <Plus className="w-4 h-4" /> Add URLs
          </button>
        </div>
      </div>

      {monitored.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-sm text-gray-400">
              <span><span className="text-gray-200 font-medium">{monitored.length}</span> monitored</span>
              {indexedCount > 0 && <span className="text-emerald-400">{indexedCount} indexed</span>}
              {droppedCount > 0 && <span className="text-red-400">{droppedCount} dropped</span>}
            </div>
            <button onClick={checkAll} disabled={checking} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors">
              {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              {checking ? "Checking..." : "Check All Now"}
            </button>
          </div>

          {error && <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>}

          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="divide-y divide-gray-800">
              {monitored.map(m => (
                <div key={m.url} className={`p-4 flex items-center gap-3 ${m.dropped ? "bg-red-500/5" : ""}`}>
                  <div className="flex-shrink-0">
                    {m.lastVerdict === null ? <Clock className="w-4 h-4 text-gray-600" /> :
                     m.lastVerdict === "PASS" ? <CheckCircle className="w-4 h-4 text-emerald-400" /> :
                     m.lastVerdict === "FAIL" ? <XCircle className="w-4 h-4 text-red-400" /> :
                     <AlertCircle className="w-4 h-4 text-yellow-400" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-mono text-gray-200 truncate">{m.url}</p>
                    <div className="flex items-center gap-3 mt-0.5">
                      {m.lastVerdict && (
                        <span className={`text-xs ${m.lastVerdict === "PASS" ? "text-emerald-400" : m.lastVerdict === "FAIL" ? "text-red-400" : "text-yellow-400"}`}>
                          {m.lastVerdict === "PASS" ? "Indexed" : m.lastVerdict === "FAIL" ? "Not Indexed" : m.lastVerdict}
                        </span>
                      )}
                      {m.dropped && <span className="text-xs text-red-400 font-semibold">⚠ Dropped!</span>}
                      {m.lastChecked && (
                        <span className="text-xs text-gray-600">Checked {new Date(m.lastChecked).toLocaleString()}</span>
                      )}
                    </div>
                  </div>
                  <button onClick={() => remove(m.url)} className="p-1.5 text-gray-500 hover:text-red-400 rounded-md hover:bg-gray-700 transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {monitored.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Bell className="w-8 h-8 text-gray-700 mb-3" />
          <p className="text-gray-500 text-sm">No URLs being monitored yet.</p>
        </div>
      )}
    </div>
  );
}
