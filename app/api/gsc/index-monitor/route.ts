import { auth } from "@/auth";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.accessToken) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { urls, siteUrl } = await request.json();
  if (!urls || !siteUrl) return Response.json({ error: "Missing urls or siteUrl" }, { status: 400 });

  const results = await Promise.allSettled(
    urls.map(async (url: string) => {
      const res = await fetch(
        "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
        {
          method: "POST",
          headers: { Authorization: `Bearer ${session.accessToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({ inspectionUrl: url, siteUrl }),
        }
      );
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || `HTTP ${res.status}`);
      }
      const data = await res.json();
      const verdict = data.inspectionResult?.indexStatusResult?.verdict ?? "UNKNOWN";
      return { url, verdict, error: null };
    })
  );

  return Response.json({
    results: results.map((r, i) =>
      r.status === "fulfilled"
        ? r.value
        : { url: urls[i], verdict: "ERROR", error: r.reason?.message }
    ),
  });
}
