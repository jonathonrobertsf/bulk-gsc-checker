"use client";

import { useState } from "react";
import { useSite } from "../SiteContext";
import { TrendingUp, TrendingDown, Minus, Loader2, Download } from "lucide-react";

interface PageRow {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

interface CompareRow {
  url: string;
  currentClicks: number;
  previousClicks: number;
  currentImpressions: number;
  previousImpressions: number;
  currentPosition: number;
  previousPosition: number;
  currentCtr: number;
  previousCtr: number;
  positionDelta: number;
  clicksDelta: number;
}

function exportCSV(rows: CompareRow[]) {
  const header = "URL,Current Position,Previous Position,Delta,Current Clicks,Previous Clicks,Click Delta\n";
  const body = rows.map(r =>
    `"${r.url}",${r.currentPosition.toFixed(1)},${r.previousPosition.toFixed(1)},${r.positionDelta.toFixed(1)},${r.currentClicks},${r.previousClicks},${r.clicksDelta}`
  ).join("\n");
  const blob = new Blob([header + body], { type: "text/csv" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "position-tracking.csv"; a.click();
}

export default function PositionTracking() {
  const { selectedSite, sitesLoaded } = useSite();
  const [rows, setRows] = useState<CompareRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState(28);
  const [filter, setFilter] = useState<"all" | "improved" | "declined">("all");

  const fmt = (d: Date) => d.toISOString().split("T")[0];

  const load = async () => {
    if (!selectedSite) return;
    setLoading(true); setError(null);
    try {
      const now = new Date();
      const currentEnd = new Date(now); currentEnd.setDate(now.getDate() - 1);
      const currentStart = new Date(now); currentStart.setDate(now.getDate() - period);
      const prevEnd = new Date(currentStart); prevEnd.setDate(prevEnd.getDate() - 1);
      const prevStart = new Date(prevEnd); prevStart.setDate(prevEnd.getDate() - period);

      const [currentRes, prevRes] = await Promise.all([
        fetch("/api/gsc/search-analytics", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ siteUrl: selectedSite, startDate: fmt(currentStart), endDate: fmt(currentEnd), dimensions: ["page"], rowLimit: 1000 }),
        }),
        fetch("/api/gsc/search-analytics", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ siteUrl: selectedSite, startDate: fmt(prevStart), endDate: fmt(prevEnd), dimensions: ["page"], rowLimit: 1000 }),
        }),
      ]);

      const [currentData, prevData] = await Promise.all([currentRes.json(), prevRes.json()]);
      if (!currentRes.ok) throw new Error(currentData.error);
      if (!prevRes.ok) throw new Error(prevData.error);

      const prevMap = new Map<string, PageRow>();
      (prevData.rows || []).forEach((r: PageRow) => prevMap.set(r.keys[0], r));

      const compared: CompareRow[] = (currentData.rows || [])
        .filter((r: PageRow) => prevMap.has(r.keys[0]))
        .map((r: PageRow) => {
          const prev = prevMap.get(r.keys[0])!;
          return {
            url: r.keys[0],
            currentClicks: r.clicks, previousClicks: prev.clicks,
            currentImpressions: r.impressions, previousImpressions: prev.impressions,
            currentPosition: r.position, previousPosition: prev.position,
            currentCtr: r.ctr, previousCtr: prev.ctr,
            positionDelta: prev.position - r.position,
            clicksDelta: r.clicks - prev.clicks,
          };
        })
        .sort((a: CompareRow, b: CompareRow) => Math.abs(b.positionDelta) - Math.abs(a.positionDelta));

      setRows(compared);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  const filtered = rows.filter(r =>
    filter === "improved" ? r.positionDelta > 0 :
    filter === "declined" ? r.positionDelta < 0 : true
  );

  if (!sitesLoaded) return <p className="text-gray-500 text-sm">Load a Search Console property above first.</p>;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <select value={period} onChange={e => setPeriod(Number(e.target.value))} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value={7}>7-day vs previous 7</option>
          <option value={28}>28-day vs previous 28</option>
          <option value={90}>90-day vs previous 90</option>
        </select>
        <button onClick={load} disabled={loading} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
          {loading ? "Comparing..." : "Compare Periods"}
        </button>
        {rows.length > 0 && (
          <button onClick={() => exportCSV(rows)} className="flex items-center gap-2 px-3 py-2 border border-gray-700 text-gray-400 hover:text-gray-200 rounded-lg text-sm transition-colors">
            <Download className="w-4 h-4" /> Export CSV
          </button>
        )}
      </div>

      {error && <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>}

      {rows.length > 0 && (
        <>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Improved", value: rows.filter(r => r.positionDelta > 0).length, color: "text-emerald-400" },
              { label: "Declined", value: rows.filter(r => r.positionDelta < 0).length, color: "text-red-400" },
              { label: "Unchanged", value: rows.filter(r => r.positionDelta === 0).length, color: "text-gray-400" },
            ].map(s => (
              <div key={s.label} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                <p className="text-xs text-gray-500 mb-1">{s.label}</p>
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            {(["all", "improved", "declined"] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg text-sm capitalize transition-colors ${filter === f ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-400 hover:text-gray-200"}`}>
                {f}
              </button>
            ))}
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 bg-gray-800/50">
                  <th className="text-left px-4 py-3 text-gray-400 font-medium">Page</th>
                  <th className="text-right px-4 py-3 text-gray-400 font-medium">Current Pos.</th>
                  <th className="text-right px-4 py-3 text-gray-400 font-medium">Previous Pos.</th>
                  <th className="text-right px-4 py-3 text-gray-400 font-medium">Change</th>
                  <th className="text-right px-4 py-3 text-gray-400 font-medium">Click Δ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {filtered.slice(0, 100).map((row, i) => (
                  <tr key={i} className="hover:bg-gray-800/30 transition-colors">
                    <td className="px-4 py-2.5 text-blue-400 font-mono text-xs truncate max-w-xs">{row.url}</td>
                    <td className="px-4 py-2.5 text-right text-gray-200">{row.currentPosition.toFixed(1)}</td>
                    <td className="px-4 py-2.5 text-right text-gray-500">{row.previousPosition.toFixed(1)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <span className={`flex items-center justify-end gap-1 ${row.positionDelta > 0 ? "text-emerald-400" : row.positionDelta < 0 ? "text-red-400" : "text-gray-500"}`}>
                        {row.positionDelta > 0 ? <TrendingUp className="w-3.5 h-3.5" /> : row.positionDelta < 0 ? <TrendingDown className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
                        {row.positionDelta > 0 ? "+" : ""}{row.positionDelta.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <span className={row.clicksDelta > 0 ? "text-emerald-400" : row.clicksDelta < 0 ? "text-red-400" : "text-gray-500"}>
                        {row.clicksDelta > 0 ? "+" : ""}{row.clicksDelta.toLocaleString()}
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
          <TrendingUp className="w-8 h-8 text-gray-700 mb-3" />
          <p className="text-gray-500 text-sm">Compare ranking positions between two time periods.</p>
        </div>
      )}
    </div>
  );
}
