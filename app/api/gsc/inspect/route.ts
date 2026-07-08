import { auth } from "@/auth";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session?.accessToken) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { urls, siteUrl } = await request.json();

  if (!urls || !Array.isArray(urls) || urls.length === 0) {
    return Response.json({ error: "No URLs provided" }, { status: 400 });
  }

  if (!siteUrl) {
    return Response.json({ error: "No site URL provided" }, { status: 400 });
  }

  const results = await Promise.allSettled(
    urls.map(async (url: string) => {
      const res = await fetch(
        "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            inspectionUrl: url,
            siteUrl: siteUrl,
          }),
        }
      );

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const result = data.inspectionResult;
      const indexStatus = result?.indexStatusResult;

      return {
        url,
        verdict: indexStatus?.verdict ?? "UNKNOWN",
        coverageState: indexStatus?.coverageState ?? null,
        robotsTxtState: indexStatus?.robotsTxtState ?? null,
        indexingState: indexStatus?.indexingState ?? null,
        lastCrawlTime: indexStatus?.lastCrawlTime ?? null,
        pageFetchState: indexStatus?.pageFetchState ?? null,
        googleCanonical: indexStatus?.googleCanonical ?? null,
        userCanonical: indexStatus?.userCanonical ?? null,
        sitemap: indexStatus?.sitemap ?? [],
        referringUrls: indexStatus?.referringUrls ?? [],
        crawledAs: indexStatus?.crawledAs ?? null,
      };
    })
  );

  const output = results.map((result, i) => {
    if (result.status === "fulfilled") {
      return { ...result.value, error: null };
    } else {
      return {
        url: urls[i],
        verdict: "ERROR",
        error: result.reason?.message || "Unknown error",
        coverageState: null,
        robotsTxtState: null,
        indexingState: null,
        lastCrawlTime: null,
        pageFetchState: null,
        googleCanonical: null,
        userCanonical: null,
        sitemap: [],
        referringUrls: [],
        crawledAs: null,
      };
    }
  });

  return Response.json({ results: output });
}
