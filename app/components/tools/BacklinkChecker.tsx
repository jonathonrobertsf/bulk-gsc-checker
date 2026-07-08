"use client";

import { useState } from "react";
import { Link2, Loader2, CheckCircle, XCircle, Trash2, RefreshCw, AlertTriangle } from "lucide-react";

interface Row {
  url: string;
  status: "idle" | "checking" | "indexed" | "not-indexed" | "error";
  verdict?: string;
  coverageState?: string;
  error?: string;
  lastCrawlTime?: string;
}

export default function BacklinkChecker() {
  const [input, setInput] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [isChecking, setIsChecking] = useState(false);

  const addUrls = () => {
    const parsed = input.split(/[\n,]+/).map(u => u.trim()).filter(u => u.startsWith("http"));
    const existing = new Set(rows.map(r => r.url));
    const newRows: Row[] = parsed.filter(u => !existing.has(u)).map(url => ({ url, status: "idle" as const }));
    setRows(prev => [...prev, ...newRows]);
    setInput("");
  };

  const checkAll = async () => {
    const urlsToCheck = rows.map(r => r.url);
    if (urlsToCheck.length === 0) return;

    setIsChecking(true);
    setRows(prev => prev.map(r => ({ ...r, status: "checking", error: undefined })));

    try {
      const res = await fetch("/api/gsc/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: urlsToCheck, siteUrl: "sc-domain:example.com" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Inspection failed");

      setRows(prev =>
        prev.map((row) => {
          const result = data.results.find((r: { url: string; verdict: string; coverageState: string; lastCrawlTime: string }) => r.url === row.url);
          if (!result) return row;
          const isIndexed = result.verdict === "PASS";
          return {
            ...row,
            status: isIndexed ? "indexed" : "not-indexed",
            verdict: result.verdict,
            coverageState: result.coverageState,
            lastCrawlTime: result.lastCrawlTime,
          };
        })
      );
    } catch (err: unknown) {
      setRows(prev => prev.map(r => ({ ...r, status: "error", error: err instanceof Error ? err.message : "Failed" })));
    } finally {
      setIsChecking(false);
    }
  };

  const checkSingle = async (url: string, index: number) => {
    setRows(prev => prev.map((r, i) => i === index ? { ...r, status: "checking", error: undefined } : r));

    try {
      const res = await fetch("/api/gsc/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: [url], siteUrl: "sc-domain:example.com" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const result = data.results[0];
      const isIndexed = result.verdict === "PASS";
      setRows(prev => prev.map((r, i) =>
        i === index
          ? {
              ...r,
              status: isIndexed ? "indexed" : "not-indexed",
              verdict: result.verdict,
              coverageState: result.coverageState,
              lastCrawlTime: result.lastCrawlTime,
            }
          : r
      ));
    } catch (err: unknown) {
      setRows(prev => prev.map((r, i) =>
        i === index ? { ...r, status: "error", error: err instanceof Error ? err.message : "Failed" } : r
      ));
    }
  };

  const indexedCount = rows.filter(r => r.status === "indexed").length;
  const notIndexedCount = rows.filter(r => r.status === "not-indexed").length;
  const errorCount = rows.filter(r => r.status === "error").length;

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-sm text-emerald-300 flex gap-2">
        <Link2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <div>Check if external backlinks are indexed by Google. No domain ownership required — works for any URL.</div>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-3">Add Backlink URLs</h3>
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={"https://example.com/page\nhttps://another-site.com/article"}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-y min-h-[100px] font-mono"
        />
        <div className="flex justify-end mt-3">
          <button onClick={addUrls} disabled={!input.trim()} className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:opacity-40 rounded-lg text-sm transition-colors">
            Add URLs
          </button>
        </div>
      </div>

      {rows.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-sm text-gray-400">
              <span><span className="text-gray-200 font-medium">{rows.length}</span> URLs</span>
              {indexedCount > 0 && <span className="text-emerald-400">· {indexedCount} indexed</span>}
              {notIndexedCount > 0 && <span className="text-amber-400">· {notIndexedCount} not indexed</span>}
              {errorCount > 0 && <span className="text-red-400">· {errorCount} errors</span>}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={checkAll} disabled={isChecking} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors">
                {isChecking ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                {isChecking ? "Checking..." : "Check All"}
              </button>
            </div>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="divide-y divide-gray-800">
              {rows.map((row, i) => (
                <div key={row.url} className={`p-4 ${row.status === "not-indexed" ? "bg-amber-500/5 border-l-2 border-amber-500/50" : ""}`}>
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 mt-0.5">
                      {row.status === "checking" ? <Loader2 className="w-4 h-4 text-blue-400 animate-spin" /> :
                       row.status === "indexed" ? <CheckCircle className="w-4 h-4 text-emerald-400" /> :
                       row.status === "not-indexed" ? <XCircle className="w-4 h-4 text-amber-400" /> :
                       row.status === "error" ? <AlertTriangle className="w-4 h-4 text-red-400" /> :
                       <div className="w-4 h-4 rounded-full border border-gray-600" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-mono text-gray-200 truncate">{row.url}</p>
                      {row.error && <p className="text-xs text-red-400 mt-0.5">{row.error}</p>}
                      {row.coverageState && (
                        <div className="mt-2 flex flex-col gap-1 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="text-gray-500 w-24 flex-shrink-0">Status:</span>
                            <span className={row.status === "indexed" ? "text-emerald-400" : "text-amber-400"}>
                              {row.coverageState}
                            </span>
                          </div>
                          {row.lastCrawlTime && (
                            <div className="flex items-center gap-2">
                              <span className="text-gray-500 w-24 flex-shrink-0">Last crawl:</span>
                              <span className="text-gray-400">{new Date(row.lastCrawlTime).toLocaleString()}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => checkSingle(row.url, i)} disabled={row.status === "checking"} className="p-1.5 text-gray-500 hover:text-emerald-400 rounded-md hover:bg-gray-700 disabled:opacity-40 transition-colors" title="Recheck">
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setRows(prev => prev.filter((_, j) => j !== i))} className="p-1.5 text-gray-500 hover:text-red-400 rounded-md hover:bg-gray-700 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {rows.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Link2 className="w-8 h-8 text-gray-700 mb-3" />
          <p className="text-gray-500 text-sm">Paste backlink URLs above to check if they&apos;re indexed by Google.</p>
        </div>
      )}
    </div>
  );
}
