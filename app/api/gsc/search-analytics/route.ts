import { auth } from "@/auth";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.accessToken) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { siteUrl, startDate, endDate, dimensions, dimensionFilterGroups, rowLimit } = await request.json();
  if (!siteUrl) return Response.json({ error: "No siteUrl" }, { status: 400 });

  const body: Record<string, unknown> = {
    startDate: startDate || getDateDaysAgo(90),
    endDate: endDate || getDateDaysAgo(1),
    dimensions: dimensions || ["page"],
    rowLimit: rowLimit || 1000,
  };
  if (dimensionFilterGroups) body.dimensionFilterGroups = dimensionFilterGroups;

  const res = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${session.accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  );

  const data = await res.json();
  if (!res.ok) return Response.json({ error: data.error?.message || `HTTP ${res.status}` }, { status: res.status });
  return Response.json({ rows: data.rows ?? [], responseAggregationType: data.responseAggregationType });
}

function getDateDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split("T")[0];
}
