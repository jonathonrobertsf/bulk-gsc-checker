"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";

interface SiteEntry {
  siteUrl: string;
  permissionLevel: string;
}

interface SiteContextValue {
  sites: SiteEntry[];
  selectedSite: string;
  setSelectedSite: (s: string) => void;
  loadingSites: boolean;
  sitesLoaded: boolean;
  sitesError: string | null;
  loadSites: () => Promise<void>;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProvider({ children }: { children: ReactNode }) {
  const [sites, setSites] = useState<SiteEntry[]>([]);
  const [selectedSite, setSelectedSite] = useState("");
  const [loadingSites, setLoadingSites] = useState(false);
  const [sitesLoaded, setSitesLoaded] = useState(false);
  const [sitesError, setSitesError] = useState<string | null>(null);

  const loadSites = useCallback(async () => {
    setLoadingSites(true);
    setSitesError(null);
    try {
      const res = await fetch("/api/gsc/sites");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load sites");
      setSites(data.sites);
      if (data.sites.length > 0) setSelectedSite(data.sites[0].siteUrl);
      setSitesLoaded(true);
    } catch (err: unknown) {
      setSitesError(err instanceof Error ? err.message : "Failed to load sites");
    } finally {
      setLoadingSites(false);
    }
  }, []);

  return (
    <SiteContext.Provider value={{ sites, selectedSite, setSelectedSite, loadingSites, sitesLoaded, sitesError, loadSites }}>
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used within SiteProvider");
  return ctx;
}
