"use client";

import { useState } from "react";
import { Link2, Loader2, Send, CheckCircle, XCircle, Trash2, RefreshCw } from "lucide-react";

interface Row {
  url: string;
  status: "idle" | "requesting" | "success" | "error";
  error?: string;
  notifyTime?: string;
}

export default function BacklinkIndexer() {
  const [input, setInput] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [isRequesting, setIsRequesting] = useState(false);

  const addUrls = () => {
    const parsed = input.split(/[\n,]+/).map(u => u.trim()).filter(u => u.startsWith("http"));
    const existing = new Set(rows.map(r => r.url));
    const newRows: Row[] = parsed.filter(u => !existing.has(u)).map(url => ({ url, status: "idle" as const }));
    setRows(prev => [...prev, ...newRows]);
    setInput("");
  };

  const requestAll = async () => {
    const urlsToRequest = rows.map(r => r.url);
    if (urlsToRequest.length === 0) return;

    setIsRequesting(true);
    setRows(prev => prev.map(r => ({ ...r, status: "requesting", error: undefined })));

    try {
      const res = await fetch("/api/indexing/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: urlsToRequest }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Indexing request failed");

      setRows(prev =>
        prev.map((row) => {
          const result = data.results.find((r: { url: string; success: boolean; notifyTime: string; error: string }) => r.url === row.url);
          return result
            ? { ...row, status: result.success ? "success" : "error", error: result.error, notifyTime: result.notifyTime }
            : row;
        })
      );
    } catch (err: unknown) {
      setRows(prev => prev.map(r => ({ ...r, status: "error", error: err instanceof Error ? err.message : "Failed" })));
    } finally {
      setIsRequesting(false);
    }
  };

  const requestSingle = async (url: string, index: number) => {
    setRows(prev => prev.map((r, i) => i === index ? { ...r, status: "requesting", error: undefined } : r));

    try {
      const res = await fetch("/api/indexing/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: [url] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const result = data.results[0];
      setRows(prev => prev.map((r, i) =>
        i === index
          ? { ...r, status: result.success ? "success" : "error", error: result.error, notifyTime: result.notifyTime }
          : r
      ));
    } catch (err: unknown) {
      setRows(prev => prev.map((r, i) =>
        i === index ? { ...r, status: "error", error: err instanceof Error ? err.message : "Failed" } : r
      ));
    }
  };

  const successCount = rows.filter(r => r.status === "success").length;
  const errorCount = rows.filter(r => r.status === "error").length;

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 text-sm text-blue-300 flex gap-2">
        <Link2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <div>Submit backlinks or external URLs for indexing via Google&apos;s Indexing API. No GSC verification required for the target domains.</div>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-3">Add Backlink URLs</h3>
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={"https://example.com/page\nhttps://another-site.com/article"}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y min-h-[100px] font-mono"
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
              {successCount > 0 && <span className="text-emerald-400">· {successCount} submitted</span>}
              {errorCount > 0 && <span className="text-red-400">· {errorCount} failed</span>}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={requestAll} disabled={isRequesting} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors">
                {isRequesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {isRequesting ? "Submitting..." : "Submit All"}
              </button>
            </div>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="divide-y divide-gray-800">
              {rows.map((row, i) => (
                <div key={row.url} className="p-4 flex items-center gap-3">
                  <div className="flex-shrink-0">
                    {row.status === "requesting" ? <Loader2 className="w-4 h-4 text-blue-400 animate-spin" /> :
                     row.status === "success" ? <CheckCircle className="w-4 h-4 text-emerald-400" /> :
                     row.status === "error" ? <XCircle className="w-4 h-4 text-red-400" /> :
                     <div className="w-4 h-4 rounded-full border border-gray-600" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-mono text-gray-200 truncate">{row.url}</p>
                    {row.error && <p className="text-xs text-red-400 mt-0.5">{row.error}</p>}
                    {row.notifyTime && <p className="text-xs text-emerald-400 mt-0.5">Notified at {new Date(row.notifyTime).toLocaleString()}</p>}
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => requestSingle(row.url, i)} disabled={row.status === "requesting"} className="p-1.5 text-gray-500 hover:text-blue-400 rounded-md hover:bg-gray-700 disabled:opacity-40 transition-colors" title="Resubmit">
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setRows(prev => prev.filter((_, j) => j !== i))} className="p-1.5 text-gray-500 hover:text-red-400 rounded-md hover:bg-gray-700 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
          <p className="text-gray-500 text-sm">Paste backlink URLs above to submit them for indexing.</p>
        </div>
      )}
    </div>
  );
}
