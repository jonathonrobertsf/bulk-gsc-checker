"use client";

import { useState } from "react";
import { useSite } from "../SiteContext";
import { BarChart2, Loader2, RefreshCw } from "lucide-react";

interface SiteSummary {
  siteUrl: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  pages: number;
  loading: boolean;
  error: string | null;
  loaded: boolean;
}

export default function PropertyComparison() {
  const { sites, sitesLoaded } = useSite();
  const [days, setDays] = useState(28);
  const [summaries, setSummaries] = useState<SiteSummary[]>([]);
  const [loading, setLoading] = useState(false);

  const loadAll = async () => {
    if (sites.length === 0) return;
    setLoading(true);
    const initial: SiteSummary[] = sites.map(s => ({
      siteUrl: s.siteUrl, clicks: 0, impressions: 0, ctr: 0, position: 0, pages: 0,
      loading: true, error: null, loaded: false,
    }));
    setSummaries(initial);

    const end = new Date(); end.setDate(end.getDate() - 1);
    const start = new Date(); start.setDate(start.getDate() - days);
    const fmt = (d: Date) => d.toISOString().split("T")[0];

    await Promise.all(
      sites.map(async (site, i) => {
        try {
          const res = await fetch("/api/gsc/search-analytics", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ siteUrl: site.siteUrl, startDate: fmt(start), endDate: fmt(end), dimensions: ["page"], rowLimit: 1000 }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error);
          const rows = data.rows || [];
          const totals = rows.reduce((acc: { clicks: number; impressions: number; ctr: number; position: number }, r: { clicks: number; impressions: number; ctr: number; position: number }) => ({
            clicks: acc.clicks + r.clicks,
            impressions: acc.impressions + r.impressions,
            ctr: acc.ctr + r.ctr,
            position: acc.position + r.position,
          }), { clicks: 0, impressions: 0, ctr: 0, position: 0 });

          setSummaries(prev => prev.map((s, j) => j !== i ? s : {
            ...s,
            clicks: totals.clicks,
            impressions: totals.impressions,
            ctr: rows.length > 0 ? totals.ctr / rows.length : 0,
            position: rows.length > 0 ? totals.position / rows.length : 0,
            pages: rows.length,
            loading: false,
            loaded: true,
          }));
        } catch (e: unknown) {
          setSummaries(prev => prev.map((s, j) => j !== i ? s : {
            ...s, loading: false, error: e instanceof Error ? e.message : "Failed",
          }));
        }
      })
    );
    setLoading(false);
  };

  if (!sitesLoaded) return <p className="text-gray-500 text-sm">Load a Search Console property above first.</p>;

  if (sites.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <BarChart2 className="w-8 h-8 text-gray-700 mb-3" />
        <p className="text-gray-500 text-sm">You need at least 2 verified Search Console properties to compare.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <select value={days} onChange={e => setDays(Number(e.target.value))} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value={7}>Last 7 days</option>
          <option value={28}>Last 28 days</option>
          <option value={90}>Last 90 days</option>
        </select>
        <button onClick={loadAll} disabled={loading} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          {loading ? "Loading..." : `Compare All ${sites.length} Properties`}
        </button>
      </div>

      {summaries.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-800/50">
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Property</th>
                <th className="text-right px-4 py-3 text-gray-400 font-medium">Clicks</th>
                <th className="text-right px-4 py-3 text-gray-400 font-medium">Impressions</th>
                <th className="text-right px-4 py-3 text-gray-400 font-medium">Avg CTR</th>
                <th className="text-right px-4 py-3 text-gray-400 font-medium">Avg Position</th>
                <th className="text-right px-4 py-3 text-gray-400 font-medium">Pages</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {summaries.sort((a, b) => b.clicks - a.clicks).map((s, i) => (
                <tr key={i} className="hover:bg-gray-800/30 transition-colors">
                  <td className="px-4 py-3 text-blue-400 font-mono text-xs">{s.siteUrl}</td>
                  {s.loading ? (
                    <td colSpan={5} className="px-4 py-3 text-center">
                      <Loader2 className="w-4 h-4 animate-spin text-gray-500 mx-auto" />
                    </td>
                  ) : s.error ? (
                    <td colSpan={5} className="px-4 py-3 text-center text-red-400 text-xs">{s.error}</td>
                  ) : (
                    <>
                      <td className="px-4 py-3 text-right text-gray-200 font-medium">{s.clicks.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right text-gray-400">{s.impressions.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right text-gray-400">{(s.ctr * 100).toFixed(1)}%</td>
                      <td className="px-4 py-3 text-right">
                        <span className={s.position <= 3 ? "text-emerald-400" : s.position <= 10 ? "text-yellow-400" : "text-gray-400"}>
                          {s.position.toFixed(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-gray-400">{s.pages.toLocaleString()}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {summaries.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <BarChart2 className="w-8 h-8 text-gray-700 mb-3" />
          <p className="text-gray-500 text-sm">Compare performance across all {sites.length} of your Search Console properties.</p>
        </div>
      )}
    </div>
  );
}
