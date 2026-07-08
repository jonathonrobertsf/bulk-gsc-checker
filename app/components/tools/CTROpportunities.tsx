"use client";

import { useState } from "react";
import { useSite } from "../SiteContext";
import { Zap, Loader2, Download, AlertCircle } from "lucide-react";

interface PageRow {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

interface Opportunity {
  url: string;
  impressions: number;
  clicks: number;
  ctr: number;
  position: number;
  potentialClicks: number;
  opportunityScore: number;
}

function exportCSV(rows: Opportunity[]) {
  const header = "URL,Impressions,Clicks,CTR,Avg Position,Potential Clicks (at 5% CTR),Opportunity Score\n";
  const body = rows.map(r =>
    `"${r.url}",${r.impressions},${r.clicks},${(r.ctr * 100).toFixed(2)}%,${r.position.toFixed(1)},${r.potentialClicks},${r.opportunityScore}`
  ).join("\n");
  const blob = new Blob([header + body], { type: "text/csv" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "ctr-opportunities.csv"; a.click();
}

export default function CTROpportunities() {
  const { selectedSite, sitesLoaded } = useSite();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(90);
  const [minImpressions, setMinImpressions] = useState(100);

  const load = async () => {
    if (!selectedSite) return;
    setLoading(true); setError(null);
    try {
      const end = new Date(); end.setDate(end.getDate() - 1);
      const start = new Date(); start.setDate(start.getDate() - days);
      const fmt = (d: Date) => d.toISOString().split("T")[0];
      const res = await fetch("/api/gsc/search-analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteUrl: selectedSite, startDate: fmt(start), endDate: fmt(end), dimensions: ["page"], rowLimit: 1000 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const rows: PageRow[] = data.rows || [];
      const opps: Opportunity[] = rows
        .filter(r => r.impressions >= minImpressions)
        .map(r => {
          const benchmarkCTR = r.position <= 3 ? 0.15 : r.position <= 5 ? 0.08 : r.position <= 10 ? 0.05 : 0.02;
          const potentialClicks = Math.round(r.impressions * benchmarkCTR);
          const opportunityScore = Math.round((potentialClicks - r.clicks) * (1 / r.position * 10));
          return {
            url: r.keys[0],
            impressions: r.impressions,
            clicks: r.clicks,
            ctr: r.ctr,
            position: r.position,
            potentialClicks,
            opportunityScore: Math.max(0, opportunityScore),
          };
        })
        .filter(r => r.potentialClicks > r.clicks)
        .sort((a, b) => b.opportunityScore - a.opportunityScore);

      setOpportunities(opps);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  if (!sitesLoaded) return <p className="text-gray-500 text-sm">Load a Search Console property above first.</p>;

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 text-sm text-amber-300">
        <div className="flex gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div>Pages with high impressions but low CTR — improving their title tags and meta descriptions could unlock significant traffic without any ranking improvements.</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select value={days} onChange={e => setDays(Number(e.target.value))} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value={28}>Last 28 days</option>
          <option value={90}>Last 90 days</option>
          <option value={180}>Last 6 months</option>
        </select>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-400">Min impressions:</label>
          <input type="number" value={minImpressions} onChange={e => setMinImpressions(Number(e.target.value))} className="w-24 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <button onClick={load} disabled={loading} className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
          {loading ? "Analysing..." : "Find Opportunities"}
        </button>
        {opportunities.length > 0 && (
          <button onClick={() => exportCSV(opportunities)} className="flex items-center gap-2 px-3 py-2 border border-gray-700 text-gray-400 hover:text-gray-200 rounded-lg text-sm transition-colors">
            <Download className="w-4 h-4" /> Export CSV
          </button>
        )}
      </div>

      {error && <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>}

      {opportunities.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-800 bg-gray-800/50">
            <p className="text-sm text-gray-400"><span className="text-gray-200 font-medium">{opportunities.length}</span> CTR opportunities found</p>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Page</th>
                <th className="text-right px-4 py-3 text-gray-400 font-medium">Impressions</th>
                <th className="text-right px-4 py-3 text-gray-400 font-medium">Current CTR</th>
                <th className="text-right px-4 py-3 text-gray-400 font-medium">Position</th>
                <th className="text-right px-4 py-3 text-gray-400 font-medium">Potential Clicks</th>
                <th className="text-right px-4 py-3 text-gray-400 font-medium">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {opportunities.slice(0, 100).map((opp, i) => (
                <tr key={i} className="hover:bg-gray-800/30 transition-colors">
                  <td className="px-4 py-2.5 text-blue-400 font-mono text-xs truncate max-w-xs">{opp.url}</td>
                  <td className="px-4 py-2.5 text-right text-gray-300">{opp.impressions.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right">
                    <span className="text-red-400">{(opp.ctr * 100).toFixed(1)}%</span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <span className={opp.position <= 3 ? "text-emerald-400" : opp.position <= 10 ? "text-yellow-400" : "text-gray-400"}>
                      {opp.position.toFixed(1)}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right text-emerald-400">+{(opp.potentialClicks - opp.clicks).toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${opp.opportunityScore > 500 ? "bg-amber-500/20 text-amber-400" : opp.opportunityScore > 100 ? "bg-yellow-500/20 text-yellow-400" : "bg-gray-700 text-gray-400"}`}>
                      {opp.opportunityScore}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {opportunities.length === 0 && !loading && !error && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Zap className="w-8 h-8 text-gray-700 mb-3" />
          <p className="text-gray-500 text-sm">Click &ldquo;Find Opportunities&rdquo; to identify pages with CTR improvement potential.</p>
        </div>
      )}
    </div>
  );
}
