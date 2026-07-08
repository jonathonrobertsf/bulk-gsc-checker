import { auth } from "@/auth";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.accessToken) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const siteUrl = request.nextUrl.searchParams.get("siteUrl");
  if (!siteUrl) return Response.json({ error: "No siteUrl" }, { status: 400 });

  const res = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/sitemaps`,
    { headers: { Authorization: `Bearer ${session.accessToken}` } }
  );
  const data = await res.json();
  if (!res.ok) return Response.json({ error: data.error?.message || `HTTP ${res.status}` }, { status: res.status });
  return Response.json({ sitemaps: data.sitemap ?? [] });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.accessToken) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { siteUrl, feedpath } = await request.json();
  if (!siteUrl || !feedpath) return Response.json({ error: "Missing siteUrl or feedpath" }, { status: 400 });

  const res = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/sitemaps/${encodeURIComponent(feedpath)}`,
    { method: "PUT", headers: { Authorization: `Bearer ${session.accessToken}` } }
  );

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return Response.json({ error: data.error?.message || `HTTP ${res.status}` }, { status: res.status });
  }
  return Response.json({ success: true });
}
