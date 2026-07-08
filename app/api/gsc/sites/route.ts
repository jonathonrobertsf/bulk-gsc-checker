import { auth } from "@/auth";

export async function GET() {
  const session = await auth();

  if (!session?.accessToken) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const res = await fetch(
    "https://www.googleapis.com/webmasters/v3/sites",
    {
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
      },
    }
  );

  if (!res.ok) {
    const err = await res.json();
    return Response.json(
      { error: err.error?.message || `HTTP ${res.status}` },
      { status: res.status }
    );
  }

  const data = await res.json();
  return Response.json({ sites: data.siteEntry ?? [] });
}
