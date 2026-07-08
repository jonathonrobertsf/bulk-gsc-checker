"use client";

import { useState } from "react";
import {
  Search,
  Map,
  BarChart2,
  Zap,
  TrendingUp,
  Bell,
  Link,
  GitCompare,
  KeyRound,
  Link2,
} from "lucide-react";
import { SiteProvider } from "./SiteContext";
import SiteSelector from "./SiteSelector";
import IndexingChecker from "./IndexingChecker";
import SitemapSubmitter from "./tools/SitemapSubmitter";
import TopPages from "./tools/TopPages";
import KeywordRankings from "./tools/KeywordRankings";
import CTROpportunities from "./tools/CTROpportunities";
import PositionTracking from "./tools/PositionTracking";
import IndexDropMonitor from "./tools/IndexDropMonitor";
import CanonicalChecker from "./tools/CanonicalChecker";
import PropertyComparison from "./tools/PropertyComparison";
import BacklinkIndexer from "./tools/BacklinkIndexer";
import BacklinkChecker from "./tools/BacklinkChecker";

const TOOLS = [
  {
    id: "indexing",
    label: "Indexing Checker",
    icon: Search,
    description: "Check & request indexing for multiple URLs",
    component: IndexingChecker,
  },
  {
    id: "sitemaps",
    label: "Sitemap Submitter",
    icon: Map,
    description: "Submit and review sitemaps",
    component: SitemapSubmitter,
  },
  {
    id: "top-pages",
    label: "Top Pages",
    icon: BarChart2,
    description: "Clicks, impressions, CTR & position",
    component: TopPages,
  },
  {
    id: "keywords",
    label: "Keyword Rankings",
    icon: KeyRound,
    description: "Keywords driving traffic to any page",
    component: KeywordRankings,
  },
  {
    id: "ctr",
    label: "CTR Opportunities",
    icon: Zap,
    description: "High impressions, low CTR pages",
    component: CTROpportunities,
  },
  {
    id: "position",
    label: "Position Tracking",
    icon: TrendingUp,
    description: "Compare rankings between two periods",
    component: PositionTracking,
  },
  {
    id: "monitor",
    label: "Index Monitor",
    icon: Bell,
    description: "Watch for pages dropping out of index",
    component: IndexDropMonitor,
  },
  {
    id: "canonicals",
    label: "Canonical Checker",
    icon: Link,
    description: "Detect Google canonical mismatches",
    component: CanonicalChecker,
  },
  {
    id: "compare",
    label: "Property Compare",
    icon: GitCompare,
    description: "Compare all your GSC properties",
    component: PropertyComparison,
  },
  {
    id: "backlinks",
    label: "Backlink Indexer",
    icon: Link2,
    description: "Submit external backlinks for indexing",
    component: BacklinkIndexer,
  },
  {
    id: "backlink-check",
    label: "Backlink Checker",
    icon: Link2,
    description: "Check if external backlinks are indexed",
    component: BacklinkChecker,
  },
];

export default function Dashboard() {
  const [activeId, setActiveId] = useState("indexing");
  const active = TOOLS.find((t) => t.id === activeId)!;
  const ActiveComponent = active.component;

  return (
    <SiteProvider>
      <div className="flex gap-6">
        {/* Sidebar */}
        <aside className="w-56 flex-shrink-0 hidden lg:block">
          <div className="sticky top-20 flex flex-col gap-1">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              const isActive = tool.id === activeId;
              return (
                <button
                  key={tool.id}
                  onClick={() => setActiveId(tool.id)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors w-full group ${
                    isActive
                      ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                      : "text-gray-400 hover:text-gray-200 hover:bg-gray-800"
                  }`}
                >
                  <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-blue-400" : "text-gray-500 group-hover:text-gray-300"}`} />
                  <span className="text-sm font-medium truncate">{tool.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 min-w-0 flex flex-col gap-5">
          {/* Mobile tab picker */}
          <div className="lg:hidden">
            <select
              value={activeId}
              onChange={(e) => setActiveId(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {TOOLS.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          </div>

          {/* Page header */}
          <div>
            <h1 className="text-lg font-bold text-gray-100">{active.label}</h1>
            <p className="text-sm text-gray-500 mt-0.5">{active.description}</p>
          </div>

          {/* Shared site selector - only show for GSC-dependent tools */}
          {activeId !== "backlinks" && activeId !== "backlink-check" && <SiteSelector />}

          {/* Active tool */}
          <ActiveComponent />
        </div>
      </div>
    </SiteProvider>
  );
}
