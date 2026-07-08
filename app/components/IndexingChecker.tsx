"use client";

import { useState } from "react";
import {
  Search,
  RefreshCw,
  Send,
  CheckCircle,
  XCircle,
  AlertCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  Loader2,
  Trash2,
  Copy,
  Check,
} from "lucide-react";
import { useSite } from "./SiteContext";

interface InspectResult {
  url: string;
  verdict: string;
  coverageState: string | null;
  robotsTxtState: string | null;
  indexingState: string | null;
  lastCrawlTime: string | null;
  pageFetchState: string | null;
  googleCanonical: string | null;
  userCanonical: string | null;
  sitemap: string[];
  referringUrls: string[];
  crawledAs: string | null;
  error: string | null;
}

interface IndexingRequestResult {
  url: string;
  success: boolean;
  notifyTime: string | null;
  error?: string;
}

type RowStatus = "idle" | "checking" | "requesting" | "done_check" | "done_request" | "error";

interface Row {
  url: string;
  status: RowStatus;
  inspectResult: InspectResult | null;
  indexingResult: IndexingRequestResult | null;
}

function VerdictBadge({ verdict }: { verdict: string }) {
  if (verdict === "PASS") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
        <CheckCircle className="w-3 h-3" />
        Indexed
      </span>
    );
  }
  if (verdict === "FAIL") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-500/15 text-red-400 border border-red-500/30">
        <XCircle className="w-3 h-3" />
        Not Indexed
      </span>
    );
  }
  if (verdict === "NEUTRAL") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-yellow-500/15 text-yellow-400 border border-yellow-500/30">
        <AlertCircle className="w-3 h-3" />
        Neutral
      </span>
    );
  }
  if (verdict === "ERROR") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-500/15 text-red-400 border border-red-500/30">
        <XCircle className="w-3 h-3" />
        Error
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-500/15 text-gray-400 border border-gray-600">
      <Clock className="w-3 h-3" />
      Unknown
    </span>
  );
}

function ExpandedDetails({ result }: { result: InspectResult }) {
  return (
    <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
      {result.coverageState && (
        <div className="bg-gray-800/60 rounded-lg p-2.5">
          <div className="text-gray-500 mb-0.5">Coverage State</div>
          <div className="text-gray-200">{result.coverageState}</div>
        </div>
      )}
      {result.robotsTxtState && (
        <div className="bg-gray-800/60 rounded-lg p-2.5">
          <div className="text-gray-500 mb-0.5">Robots.txt</div>
          <div className={result.robotsTxtState === "ALLOWED" ? "text-emerald-400" : "text-red-400"}>
            {result.robotsTxtState}
          </div>
        </div>
      )}
      {result.indexingState && (
        <div className="bg-gray-800/60 rounded-lg p-2.5">
          <div className="text-gray-500 mb-0.5">Indexing State</div>
          <div className="text-gray-200">{result.indexingState}</div>
        </div>
      )}
      {result.pageFetchState && (
        <div className="bg-gray-800/60 rounded-lg p-2.5">
          <div className="text-gray-500 mb-0.5">Page Fetch</div>
          <div className={result.pageFetchState === "SUCCESSFUL" ? "text-emerald-400" : "text-red-400"}>
            {result.pageFetchState}
          </div>
        </div>
      )}
      {result.crawledAs && (
        <div className="bg-gray-800/60 rounded-lg p-2.5">
          <div className="text-gray-500 mb-0.5">Crawled As</div>
          <div className="text-gray-200">{result.crawledAs}</div>
        </div>
      )}
      {result.lastCrawlTime && (
        <div className="bg-gray-800/60 rounded-lg p-2.5">
          <div className="text-gray-500 mb-0.5">Last Crawled</div>
          <div className="text-gray-200">
            {new Date(result.lastCrawlTime).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </div>
        </div>
      )}
      {result.googleCanonical && result.googleCanonical !== result.url && (
        <div className="bg-gray-800/60 rounded-lg p-2.5 col-span-2 sm:col-span-3">
          <div className="text-gray-500 mb-0.5">Google Canonical</div>
          <div className="text-blue-400 truncate">{result.googleCanonical}</div>
        </div>
      )}
    </div>
  );
}

export default function IndexingChecker() {
  const { selectedSite, sitesLoaded } = useSite();

  const [urlInput, setUrlInput] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  const [isChecking, setIsChecking] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const parseUrls = (input: string): string[] => {
    return input
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter((u) => u.startsWith("http://") || u.startsWith("https://"));
  };

  const addUrls = () => {
    const parsed = parseUrls(urlInput);
    if (parsed.length === 0) return;
    const existing = new Set(rows.map((r) => r.url));
    const newRows: Row[] = parsed
      .filter((u) => !existing.has(u))
      .map((url) => ({
        url,
        status: "idle",
        inspectResult: null,
        indexingResult: null,
      }));
    setRows((prev) => [...prev, ...newRows]);
    setUrlInput("");
  };

  const removeRow = (index: number) => {
    setRows((prev) => prev.filter((_, i) => i !== index));
    setExpandedRows((prev) => {
      const next = new Set(prev);
      next.delete(index);
      return next;
    });
  };

  const clearAll = () => {
    setRows([]);
    setExpandedRows(new Set());
  };

  const toggleExpand = (index: number) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const copyUrl = async (url: string, index: number) => {
    await navigator.clipboard.writeText(url);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 1500);
  };

  const checkAll = async () => {
    if (!selectedSite) return;
    const urlsToCheck = rows.map((r) => r.url);
    if (urlsToCheck.length === 0) return;

    setIsChecking(true);
    setRows((prev) =>
      prev.map((r) => ({ ...r, status: "checking", inspectResult: null, indexingResult: null }))
    );

    try {
      const res = await fetch("/api/gsc/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: urlsToCheck, siteUrl: selectedSite }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Inspection failed");

      setRows((prev) =>
        prev.map((row) => {
          const result = data.results.find((r: InspectResult) => r.url === row.url);
          return result
            ? { ...row, status: "done_check", inspectResult: result }
            : { ...row, status: "error", inspectResult: null };
        })
      );
    } catch (err: unknown) {
      setRows((prev) =>
        prev.map((r) => ({
          ...r,
          status: "error",
          inspectResult: null,
        }))
      );
    } finally {
      setIsChecking(false);
    }
  };

  const requestIndexingAll = async () => {
    const urlsToRequest = rows.map((r) => r.url);
    if (urlsToRequest.length === 0) return;

    setIsRequesting(true);
    setRows((prev) =>
      prev.map((r) => ({ ...r, status: "requesting", indexingResult: null }))
    );

    try {
      const res = await fetch("/api/indexing/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: urlsToRequest }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Indexing request failed");

      setRows((prev) =>
        prev.map((row) => {
          const result = data.results.find((r: IndexingRequestResult) => r.url === row.url);
          return result
            ? { ...row, status: "done_request", indexingResult: result }
            : row;
        })
      );
    } catch {
      setRows((prev) =>
        prev.map((r) => ({
          ...r,
          status: "error",
        }))
      );
    } finally {
      setIsRequesting(false);
    }
  };

  const requestIndexingSingle = async (url: string, index: number) => {
    setRows((prev) =>
      prev.map((r, i) =>
        i === index ? { ...r, status: "requesting", indexingResult: null } : r
      )
    );

    try {
      const res = await fetch("/api/indexing/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: [url] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");

      const result = data.results[0];
      setRows((prev) =>
        prev.map((r, i) =>
          i === index ? { ...r, status: "done_request", indexingResult: result } : r
        )
      );
    } catch (err: unknown) {
      setRows((prev) =>
        prev.map((r, i) =>
          i === index
            ? {
                ...r,
                status: "error",
                indexingResult: {
                  url,
                  success: false,
                  notifyTime: null,
                  error: err instanceof Error ? err.message : "Unknown error",
                },
              }
            : r
        )
      );
    }
  };

  const checkSingle = async (url: string, index: number) => {
    if (!selectedSite) return;
    setRows((prev) =>
      prev.map((r, i) =>
        i === index ? { ...r, status: "checking", inspectResult: null } : r
      )
    );

    try {
      const res = await fetch("/api/gsc/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: [url], siteUrl: selectedSite }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");

      const result = data.results[0];
      setRows((prev) =>
        prev.map((r, i) =>
          i === index ? { ...r, status: "done_check", inspectResult: result } : r
        )
      );
    } catch (err: unknown) {
      setRows((prev) =>
        prev.map((r, i) =>
          i === index ? { ...r, status: "error" } : r
        )
      );
    }
  };

  const notIndexedCount = rows.filter((r) => r.inspectResult?.verdict === "FAIL").length;
  const indexedCount = rows.filter((r) => r.inspectResult?.verdict === "PASS").length;
  const requestedCount = rows.filter((r) => r.indexingResult?.success).length;

  if (!sitesLoaded) {
    return <p className="text-gray-500 text-sm">Load a Search Console property above first.</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      {/* URL Input */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-gray-300 flex items-center gap-2 mb-3">
          <Search className="w-4 h-4 text-blue-400" />
          Add URLs to Check
        </h2>
        <textarea
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder={"Paste one or more URLs (one per line or comma-separated)\nhttps://example.com/page-1\nhttps://example.com/page-2"}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y min-h-[100px] font-mono"
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.metaKey) {
              e.preventDefault();
              addUrls();
            }
          }}
        />
        <div className="flex items-center justify-between mt-3">
          <p className="text-xs text-gray-600">⌘ + Enter to add</p>
          <button
            onClick={addUrls}
            disabled={!urlInput.trim()}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg text-sm font-medium transition-colors"
          >
            Add URLs
          </button>
        </div>
      </div>

      {/* Action Bar */}
      {rows.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <span className="font-medium text-gray-200">{rows.length}</span> URLs
            {indexedCount > 0 && (
              <span className="text-emerald-400">· {indexedCount} indexed</span>
            )}
            {notIndexedCount > 0 && (
              <span className="text-red-400">· {notIndexedCount} not indexed</span>
            )}
            {requestedCount > 0 && (
              <span className="text-blue-400">· {requestedCount} requested</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={clearAll}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-400 hover:text-red-400 border border-gray-700 hover:border-red-500/40 rounded-lg transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear all
            </button>
            <button
              onClick={checkAll}
              disabled={isChecking || !selectedSite}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-sm font-medium transition-colors"
            >
              {isChecking ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              {isChecking ? "Checking..." : "Check All"}
            </button>
            <button
              onClick={requestIndexingAll}
              disabled={isRequesting || rows.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-sm font-medium transition-colors"
            >
              {isRequesting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {isRequesting ? "Requesting..." : "Request All"}
            </button>
          </div>
        </div>
      )}

      {/* Results Table */}
      {rows.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <div className="divide-y divide-gray-800">
            {rows.map((row, index) => (
              <div key={row.url} className="p-4 hover:bg-gray-800/30 transition-colors">
                <div className="flex items-start gap-3">
                  {/* Status indicator */}
                  <div className="mt-0.5 flex-shrink-0">
                    {row.status === "checking" || row.status === "requesting" ? (
                      <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
                    ) : row.status === "done_check" || row.status === "done_request" ? (
                      row.inspectResult?.verdict === "PASS" ? (
                        <CheckCircle className="w-4 h-4 text-emerald-400" />
                      ) : row.inspectResult?.verdict === "FAIL" ? (
                        <XCircle className="w-4 h-4 text-red-400" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-yellow-400" />
                      )
                    ) : row.status === "error" ? (
                      <XCircle className="w-4 h-4 text-red-400" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-gray-600" />
                    )}
                  </div>

                  {/* URL & details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm text-gray-200 truncate max-w-md font-mono">
                        {row.url}
                      </span>
                      {row.inspectResult && row.inspectResult.verdict !== "ERROR" && (
                        <VerdictBadge verdict={row.inspectResult.verdict} />
                      )}
                      {row.indexingResult?.success && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/30">
                          <Send className="w-3 h-3" />
                          Indexing Requested
                        </span>
                      )}
                      {row.status === "checking" && (
                        <span className="text-xs text-gray-500">Checking...</span>
                      )}
                      {row.status === "requesting" && (
                        <span className="text-xs text-gray-500">Requesting...</span>
                      )}
                    </div>

                    {row.inspectResult?.error && (
                      <p className="mt-1 text-xs text-red-400">{row.inspectResult.error}</p>
                    )}
                    {row.indexingResult?.error && (
                      <p className="mt-1 text-xs text-red-400">
                        Indexing error: {row.indexingResult.error}
                      </p>
                    )}
                    {row.indexingResult?.success && row.indexingResult.notifyTime && (
                      <p className="mt-1 text-xs text-gray-500">
                        Notified at {new Date(row.indexingResult.notifyTime).toLocaleString()}
                      </p>
                    )}

                    {/* Expanded details */}
                    {expandedRows.has(index) && row.inspectResult && !row.inspectResult.error && (
                      <ExpandedDetails result={row.inspectResult} />
                    )}
                  </div>

                  {/* Row actions */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => copyUrl(row.url, index)}
                      className="p-1.5 text-gray-500 hover:text-gray-300 rounded-md hover:bg-gray-700 transition-colors"
                      title="Copy URL"
                    >
                      {copiedIndex === index ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {row.inspectResult && !row.inspectResult.error && (
                      <button
                        onClick={() => toggleExpand(index)}
                        className="p-1.5 text-gray-500 hover:text-gray-300 rounded-md hover:bg-gray-700 transition-colors"
                        title="Toggle details"
                      >
                        {expandedRows.has(index) ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}

                    <button
                      onClick={() => checkSingle(row.url, index)}
                      disabled={row.status === "checking" || row.status === "requesting" || !selectedSite}
                      className="p-1.5 text-gray-500 hover:text-blue-400 rounded-md hover:bg-gray-700 disabled:opacity-40 transition-colors"
                      title="Re-check this URL"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => requestIndexingSingle(row.url, index)}
                      disabled={row.status === "checking" || row.status === "requesting"}
                      className="p-1.5 text-gray-500 hover:text-emerald-400 rounded-md hover:bg-gray-700 disabled:opacity-40 transition-colors"
                      title="Request indexing for this URL"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => removeRow(index)}
                      className="p-1.5 text-gray-500 hover:text-red-400 rounded-md hover:bg-gray-700 transition-colors"
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {rows.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-12 h-12 rounded-full bg-gray-800 flex items-center justify-center mb-4">
            <Search className="w-5 h-5 text-gray-600" />
          </div>
          <p className="text-gray-500 text-sm">No URLs added yet.</p>
          <p className="text-gray-600 text-xs mt-1">Paste URLs above and click &ldquo;Add URLs&rdquo; to get started.</p>
        </div>
      )}
    </div>
  );
}
