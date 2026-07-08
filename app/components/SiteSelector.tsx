"use client";

import { RefreshCw, Globe, Loader2 } from "lucide-react";
import { useSite } from "./SiteContext";

export default function SiteSelector() {
  const { sites, selectedSite, setSelectedSite, loadingSites, sitesLoaded, sitesError, loadSites } = useSite();

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-gray-300 flex items-center gap-2">
          <Globe className="w-4 h-4 text-blue-400" />
          Search Console Property
        </h2>
        {!sitesLoaded ? (
          <button
            onClick={loadSites}
            disabled={loadingSites}
            className="flex items-center gap-2 text-sm px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg transition-colors"
          >
            {loadingSites ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            Load Properties
          </button>
        ) : (
          <button
            onClick={loadSites}
            disabled={loadingSites}
            className="flex items-center gap-2 text-xs px-2.5 py-1 text-gray-400 hover:text-gray-200 border border-gray-700 rounded-lg transition-colors"
          >
            {loadingSites ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
            Refresh
          </button>
        )}
      </div>

      {sitesError && (
        <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{sitesError}</p>
      )}
      {sitesLoaded && sites.length === 0 && (
        <p className="text-sm text-gray-500">No verified properties found.</p>
      )}
      {sitesLoaded && sites.length > 0 && (
        <select
          value={selectedSite}
          onChange={(e) => setSelectedSite(e.target.value)}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {sites.map((s) => (
            <option key={s.siteUrl} value={s.siteUrl}>
              {s.siteUrl} ({s.permissionLevel})
            </option>
          ))}
        </select>
      )}
      {!sitesLoaded && !loadingSites && !sitesError && (
        <p className="text-sm text-gray-500">Click &ldquo;Load Properties&rdquo; to get started.</p>
      )}
    </div>
  );
}
