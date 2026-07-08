import { auth } from "@/auth";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session?.accessToken) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { urls } = await request.json();

  if (!urls || !Array.isArray(urls) || urls.length === 0) {
    return Response.json({ error: "No URLs provided" }, { status: 400 });
  }

  const results = await Promise.allSettled(
    urls.map(async (url: string) => {
      const res = await fetch("https://indexing.googleapis.com/v3/urlNotifications:publish", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url,
          type: "URL_UPDATED",
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || `HTTP ${res.status}`);
      }

      const data = await res.json();
      return {
        url,
        notifyTime: data.urlNotificationMetadata?.latestUpdate?.notifyTime ?? null,
        success: true,
      };
    })
  );

  const output = results.map((result, i) => {
    if (result.status === "fulfilled") {
      return result.value;
    } else {
      return {
        url: urls[i],
        success: false,
        notifyTime: null,
        error: result.reason?.message || "Unknown error",
      };
    }
  });

  return Response.json({ results: output });
}
