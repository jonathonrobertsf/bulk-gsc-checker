"use client";

import { useState } from "react";
import { useSite } from "../SiteContext";
import { Search, Loader2, Download, TrendingUp, TrendingDown, Minus } from "lucide-react";

interface KwRow {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

function exportCSV(url: string, rows: KwRow[]) {
  const header = "Keyword,Clicks,Impressions,CTR,Avg Position\n";
  const body = rows.map(r => `"${r.keys[0]}",${r.clicks},${r.impressions},${(r.ctr * 100).toFixed(2)}%,${r.position.toFixed(1)}`).join("\n");
  const blob = new Blob([header + body], { type: "text/csv" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "keywords.csv"; a.click();
}

export default function KeywordRankings() {
  const { selectedSite, sitesLoaded } = useSite();
  const [urlInput, setUrlInput] = useState("");
  const [rows, setRows] = useState<KwRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(90);
  const [queriedUrl, setQueriedUrl] = useState("");
  const [sortKey, setSortKey] = useState<"clicks" | "impressions" | "ctr" | "position">("clicks");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const load = async () => {
    if (!selectedSite || !urlInput.trim()) return;
    setLoading(true); setError(null); setQueriedUrl(urlInput.trim());
    try {
      const end = new Date(); end.setDate(end.getDate() - 1);
      const start = new Date(); start.setDate(start.getDate() - days);
      const fmt = (d: Date) => d.toISOString().split("T")[0];
      const res = await fetch("/api/gsc/search-analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteUrl: selectedSite,
          startDate: fmt(start), endDate: fmt(end),
          dimensions: ["query"],
          dimensionFilterGroups: [{ filters: [{ dimension: "page", operator: "equals", expression: urlInput.trim() }] }],
          rowLimit: 1000,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setRows(data.rows || []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  const toggleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir(d => d === "desc" ? "asc" : "desc");
    else { setSortKey(key); setSortDir(key === "position" ? "asc" : "desc"); }
  };

  const sorted = [...rows].sort((a, b) => {
    const dir = sortDir === "desc" ? -1 : 1;
    return (a[sortKey] - b[sortKey]) * dir;
  });

  const SortIcon = ({ col }: { col: typeof sortKey }) =>
    sortKey === col ? (sortDir === "desc" ? <TrendingDown className="w-3 h-3" /> : <TrendingUp className="w-3 h-3" />) : <Minus className="w-3 h-3 opacity-30" />;

  if (!sitesLoaded) return <p className="text-gray-500 text-sm">Load a Search Console property above first.</p>;

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-3">Enter a page URL to see its keywords</h3>
        <div className="flex gap-2">
          <input
            value={urlInput}
            onChange={e => setUrlInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && load()}
            placeholder="https://example.com/your-page"
            className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
          />
          <select value={days} onChange={e => setDays(Number(e.target.value))} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value={28}>28 days</option>
            <option value={90}>90 days</option>
            <option value={180}>6 months</option>
          </select>
          <button onClick={load} disabled={loading || !urlInput.trim()} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {loading ? "Loading..." : "Search"}
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>}

      {rows.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400"><span className="text-gray-200 font-medium">{rows.length}</span> keywords found for <span className="text-blue-400 font-mono text-xs">{queriedUrl}</span></p>
            <button onClick={() => exportCSV(queriedUrl, rows)} className="flex items-center gap-2 px-3 py-1.5 border border-gray-700 text-gray-400 hover:text-gray-200 rounded-lg text-sm transition-colors">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 bg-gray-800/50">
                  <th className="text-left px-4 py-3 text-gray-400 font-medium">Keyword</th>
                  {(["clicks", "impressions", "ctr", "position"] as const).map(col => (
                    <th key={col} className="text-right px-4 py-3 text-gray-400 font-medium cursor-pointer hover:text-gray-200 select-none" onClick={() => toggleSort(col)}>
                      <span className="flex items-center justify-end gap-1 capitalize">{col} <SortIcon col={col} /></span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {sorted.slice(0, 200).map((row, i) => (
                  <tr key={i} className="hover:bg-gray-800/30 transition-colors">
                    <td className="px-4 py-2.5 text-gray-200">{row.keys[0]}</td>
                    <td className="px-4 py-2.5 text-right text-gray-200">{row.clicks.toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-right text-gray-400">{row.impressions.toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-right text-gray-400">{(row.ctr * 100).toFixed(1)}%</td>
                    <td className="px-4 py-2.5 text-right">
                      <span className={row.position <= 3 ? "text-emerald-400" : row.position <= 10 ? "text-yellow-400" : "text-gray-400"}>
                        {row.position.toFixed(1)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {rows.length === 0 && !loading && !error && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Search className="w-8 h-8 text-gray-700 mb-3" />
          <p className="text-gray-500 text-sm">Enter a page URL above to see which keywords it ranks for.</p>
        </div>
      )}
    </div>
  );
}
