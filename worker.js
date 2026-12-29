const ADDON_VERSION = "1.0.8";
const ADDON_ID = "com.miremuh.canlispor";
const ADDON_NAME = "MİREMUH CANLI SPOR";

const DEFAULT_EXTERNAL_ADDONS = [
  { id: "anthology", name: "Anthology", baseUrl: "https://falsisdev.github.io/anthology/stremio" },
  { id: "nuvio-sports", name: "NuvioSports", baseUrl: "https://nuviosports.example" },
  { id: "nuvio-tr", name: "Nuvio TR", baseUrl: "https://raw.githubusercontent.com/example/nuvio-tr/main" }
];

const STREAM_TYPES = ["tv", "channel", "live", "events", "sports"];

const CHANNELS = [
  {
    id: "bein-1",
    name: "beIN SPORTS 1",
    aliases: ["bein sports 1", "bein 1", "beinsports1"],
    externalIds: ["bein-1", "bein1", "tr-bein-1", "bein-sports-1-tr"]
  },
  {
    id: "ssport-1",
    name: "S Sport 1",
    aliases: ["s sport 1", "ssport 1", "ssport1"],
    externalIds: ["ssport-1", "ssport1", "s-sport-1"]
  },
  {
    id: "trt-spor",
    name: "TRT Spor",
    aliases: ["trt spor", "trtspor"],
    externalIds: ["trt-spor", "trtspor"]
  }
];

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

function getExternalAddons(env) {
  const list = [...DEFAULT_EXTERNAL_ADDONS];
  if (env?.XPERIENCE_BASE_URL) {
    list.push({
      id: "xperience",
      name: "Xperience",
      baseUrl: String(env.XPERIENCE_BASE_URL).replace(/\/+$/, "").replace(/\/manifest\.json$/i, "")
    });
  }
  if (env?.HIGHFLY_BASE_URL) {
    list.push({
      id: "highfly",
      name: "Sport Streams (Highfly)",
      baseUrl: String(env.HIGHFLY_BASE_URL).replace(/\/+$/, "").replace(/\/manifest\.json$/i, "")
    });
  }
  return list;
}

function buildCandidateIds(channel, rawId) {
  const clean = String(rawId || "").replace(/^miremuh:/i, "").trim();
  const set = new Set([clean, rawId]);
  if (channel) {
    set.add(channel.id);
    for (const a of channel.aliases || []) set.add(a);
    for (const e of channel.externalIds || []) set.add(e);
  }
  return [...set].filter(Boolean);
}

async function fetchWithTimeout(url, ms = 5500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function queryAddonWithReport(addon, candidateIds) {
  const base = String(addon.baseUrl || "").replace(/\/+$/, "").replace(/\/manifest\.json$/i, "");
  const report = {
    id: addon.id,
    name: addon.name,
    streamCount: 0,
    hits: [],
    errors: [],
    streams: []
  };

  if (!base || base.includes(".example")) {
    report.errors.push("placeholder-url");
    return report;
  }

  for (const type of STREAM_TYPES) {
    for (const cid of candidateIds.slice(0, 6)) {
      const url = `${base}/stream/${encodeURIComponent(type)}/${encodeURIComponent(cid)}.json`;
      try {
        const res = await fetchWithTimeout(url, 5500);
        if (!res.ok) {
          if (report.errors.length < 5) report.errors.push(`${type}/${cid}:${res.status}`);
          continue;
        }
        const data = await res.json();
        const items = Array.isArray(data?.streams) ? data.streams : [];
        if (items.length > 0) {
          report.hits.push(`${type}/${cid}:${items.length}`);
          for (const item of items) {
            report.streams.push({
              ...item,
              name: item?.name || addon.name,
              title: item?.title || item?.name || cid,
              _sourceAddon: addon.name
            });
          }
          report.streamCount = report.streams.length;
          return report;
        }
      } catch (err) {
        if (report.errors.length < 5) {
          report.errors.push(`${type}/${cid}:${err?.name === "AbortError" ? "timeout" : "err"}`);
        }
      }
    }
  }

  return report;
}

function dedupeStreams(streams) {
  const seen = new Set();
  const out = [];
  for (const s of streams) {
    const key = `${s?.url || s?.externalUrl || s?.infoHash || ""}::${s?.title || s?.name || ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const { _sourceAddon, ...clean } = s;
    out.push(clean);
  }
  return out;
}

function buildManifest() {
  return {
    id: ADDON_ID,
    version: ADDON_VERSION,
    name: ADDON_NAME,
    description: `${ADDON_NAME} – Kişisel spor televizyon kanalları kataloğu.`,
    types: ["tv"],
    idPrefixes: ["miremuh:"],
    resources: [
      "catalog",
      { name: "meta", types: ["tv"], idPrefixes: ["miremuh:"] },
      { name: "stream", types: ["tv"], idPrefixes: ["miremuh:"] }
    ],
    catalogs: [
      { type: "tv", id: "spor-genel", name: ADDON_NAME },
      { type: "tv", id: "ucretsiz-spor", name: "Ücretsiz Spor Kanalları" },
      { type: "tv", id: "premium-spor", name: "Premium Spor Kanalları" },
      { type: "tv", id: "kulup-kanallari", name: "Kulüp Kanalları" }
    ]
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const parts = url.pathname.split("/").filter(Boolean);

    const accessKey = env?.ACCESS_KEY;
    const keyIndex = accessKey && parts[0] === accessKey ? 1 : 0;
    if (accessKey && keyIndex === 0) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const route = parts.slice(keyIndex);
    const addons = getExternalAddons(env);

    if (route.length === 0 || route[0] === "manifest.json") {
      return jsonResponse(buildManifest());
    }

    if (route[0] === "health") {
      return jsonResponse({
        ok: true,
        version: ADDON_VERSION,
        externalAddons: addons.map((a) => ({ id: a.id, name: a.name }))
      });
    }

    if (route[0] === "debug" && route[1] === "streams") {
      const targetId = url.searchParams.get("id") || "bein-1";
      const channel = CHANNELS.find((c) => c.id === targetId || `miremuh:${c.id}` === targetId);
      const candidateIds = buildCandidateIds(channel, targetId);
      const reports = await Promise.all(addons.map((a) => queryAddonWithReport(a, candidateIds)));
      return jsonResponse({
        version: ADDON_VERSION,
        targetId,
        candidateIds,
        reports: reports.map(({ streams, ...rest }) => rest)
      });
    }

    if (route[0] === "stream" && route.length >= 3) {
      const rawId = decodeURIComponent(route.slice(2).join("/").replace(/\.json$/i, ""));
      const channel = CHANNELS.find((c) => `miremuh:${c.id}` === rawId || c.id === rawId);
      const candidateIds = buildCandidateIds(channel, rawId);
      const reports = await Promise.all(addons.map((a) => queryAddonWithReport(a, candidateIds)));
      const merged = dedupeStreams(reports.flatMap((r) => r.streams));
      return jsonResponse({ streams: merged });
    }

    return jsonResponse({ error: "Not found" }, 404);
  }
};
