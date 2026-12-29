import { getStore } from "@netlify/blobs";

export default async (req) => {
  const store = getStore({ name: "bantay-baha", consistency: "strong" });
  const log = (await store.get("log", { type: "json" })) ?? [];

  if (req.method === "GET")
    return Response.json(log, { headers: { "cache-control": "no-store" } });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!process.env.DEVICE_KEY || req.headers.get("x-api-key") !== process.env.DEVICE_KEY)
    return new Response("Unauthorized", { status: 401 });

  const f = new URLSearchParams(await req.text());
  const depth = Number(f.get("depth") || NaN);
  const test = f.get("test") === "1";
  const status = test ? (depth >= 20 ? "CRITICAL" : depth >= 15 ? "WARNING" : "SAFE") : f.get("status");
  if (!Number.isFinite(depth) || !["SAFE", "WARNING", "CRITICAL"].includes(status))
    return new Response("Bad data", { status: 400 });

  log.unshift({ time: new Date().toISOString(), depth, status, path: test ? "Website test" : "4G SIM" });
  await store.setJSON("log", log.slice(0, 30));
  return new Response("OK");
};

export const config = { path: "/api/reading" };
