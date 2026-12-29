const ADDON_VERSION = "1.0.11";
const ADDON_ID = "com.miremuh.canlispor";
const ADDON_NAME = "MİREMUH CANLI SPOR";

const DEFAULT_EXTERNAL_ADDONS = [
  { id: "anthology", name: "Anthology", baseUrl: "https://falsisdev.github.io/anthology/stremio" }
];

const STREAM_TYPES = ["tv", "channel", "live", "events", "sports"];

const CHANNELS = [
  {
    id: "bein-1",
    name: "beIN SPORTS 1",
    catalogs: ["spor-genel", "premium-spor"],
    aliases: ["bein sports 1", "bein 1", "beinsports1", "beinsports1.tr"],
    externalIds: ["bein-1", "bein1", "tr-bein-1", "bein-sports-1-tr"]
  },
  {
    id: "ssport-1",
    name: "S Sport 1",
    catalogs: ["spor-genel", "premium-spor"],
    aliases: ["s sport 1", "ssport 1", "ssport1"],
    externalIds: ["ssport-1", "ssport1", "s-sport-1"]
  },
  {
    id: "trt-spor",
    name: "TRT Spor",
    catalogs: ["spor-genel", "ucretsiz-spor"],
    aliases: ["trt spor", "trtspor"],
    externalIds: ["trt-spor", "trtspor"]
  },
  {
    id: "gs-tv",
    name: "GS TV",
    catalogs: ["spor-genel", "kulup-kanallari"],
    aliases: ["gs tv", "galatasaray tv", "gstv"],
    externalIds: ["gs-tv", "gstv"]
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

function normalizeBaseUrl(raw) {
  const s = String(raw || "").trim();
  if (!s || s.endsWith(".jso") || s.includes("/configure")) return "";
  return s
    .replace(/\/+$/, "")
    .replace(/\/manifest\.json$/i, "")
    .replace(/\/nuvio\.json$/i, "");
}

function getExternalAddons(env) {
  const list = [...DEFAULT_EXTERNAL_ADDONS];
  const extras = [
    ["xperience", "Xperience", env?.XPERIENCE_BASE_URL],
    ["highfly", "Sport Streams (Highfly)", env?.HIGHFLY_BASE_URL],
    ["nuvio-sports", "Nuvio Live Sports", env?.NUVIO_SPORTS_BASE_URL],
    ["bigbull-catalog", "BigBullApp Katalog", env?.BIGBULL_CATALOG_URL],
    ["nuvio-tr", "Nuvio TR", env?.NUVIO_TR_BASE_URL]
  ];
  for (const [id, name, val] of extras) {
    const baseUrl = normalizeBaseUrl(val);
    if (baseUrl && !baseUrl.includes(".example")) {
      list.push({ id, name, baseUrl });
    }
  }
  return list;
}

function getExtraJsonSources(env) {
  const raw = String(env?.EXTRA_JSON_SOURCES || "");
  return raw
    .split(",")
    .map((u) => u.trim())
    .filter((u) => /^https?:\/\//i.test(u) && !u.endsWith(".jso"));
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

async function fetchWithTimeout(url, ms = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function discoverAddonCatalogIds(addon, channel) {
  const base = normalizeBaseUrl(addon.baseUrl);
  const discovered = [];
  if (!base || !channel) return discovered;

  try {
    const mRes = await fetchWithTimeout(`${base}/manifest.json`, 4500);
    if (!mRes.ok) return discovered;
    const manifest = await mRes.json();
    const catalogs = Array.isArray(manifest?.catalogs) ? manifest.catalogs : [];
    const terms = [channel.name, ...(channel.aliases || [])]
      .map((t) => String(t).toLowerCase().replace(/[^a-z0-9]/g, ""))
      .filter(Boolean);

    for (const cat of catalogs.slice(0, 8)) {
      const cType = cat?.type || "tv";
      const cId = cat?.id;
      if (!cId) continue;
      const cRes = await fetchWithTimeout(
        `${base}/catalog/${encodeURIComponent(cType)}/${encodeURIComponent(cId)}.json`,
        4500
      );
      if (!cRes.ok) continue;
      const cData = await cRes.json();
      const metas = Array.isArray(cData?.metas) ? cData.metas : [];
      for (const m of metas) {
        const hay = `${m?.name || ""} ${m?.id || ""}`.toLowerCase().replace(/[^a-z0-9]/g, "");
        if (terms.some((t) => hay.includes(t)) && m?.id) {
          discovered.push({ type: m?.type || cType, id: String(m.id) });
        }
      }
    }
  } catch {
    // Keşif başarısızsa adaylara düş
  }

  return discovered.slice(0, 6);
}

async function queryAddonWithReport(addon, channel, candidateIds) {
  const base = normalizeBaseUrl(addon.baseUrl);
  const report = {
    id: addon.id,
    name: addon.name,
    streamCount: 0,
    hits: [],
    discoveredIds: [],
    errors: [],
    streams: []
  };

  if (!base) {
    report.errors.push("missing-or-invalid-url");
    return report;
  }

  const discovered = await discoverAddonCatalogIds(addon, channel);
  report.discoveredIds = discovered.map((d) => `${d.type}/${d.id}`);

  const targets = [
    ...discovered,
    ...STREAM_TYPES.flatMap((type) =>
      candidateIds.slice(0, 5).map((cid) => ({ type, id: cid }))
    )
  ];

  for (const t of targets.slice(0, 20)) {
    const url = `${base}/stream/${encodeURIComponent(t.type)}/${encodeURIComponent(t.id)}.json`;
    try {
      const res = await fetchWithTimeout(url, 6000);
      if (!res.ok) {
        if (report.errors.length < 5) report.errors.push(`${t.type}/${t.id}:${res.status}`);
        continue;
      }
      const data = await res.json();
      const items = Array.isArray(data?.streams) ? data.streams : [];
      if (items.length > 0) {
        report.hits.push(`${t.type}/${t.id}:${items.length}`);
        for (const item of items) {
          report.streams.push({
            ...item,
            name: item?.name || addon.name,
            title: item?.title || item?.name || t.id,
            _sourceAddon: addon.name
          });
        }
        report.streamCount = report.streams.length;
        return report;
      }
    } catch (err) {
      if (report.errors.length < 5) {
        report.errors.push(`${t.type}/${t.id}:${err?.name === "AbortError" ? "timeout" : "err"}`);
      }
    }
  }

  return report;
}

function collectUrlsFromJson(node, terms, out, depth = 0) {
  if (!node || depth > 5 || out.length >= 12) return;
  if (typeof node === "string") {
    if (/^https?:\/\/.+\.(m3u8|mpd|ts)(\?.*)?$/i.test(node)) {
      out.push({ name: "JSON Ek Kaynak", title: "Doğrudan Akış", url: node });
    }
    return;
  }
  if (Array.isArray(node)) {
    for (const item of node) collectUrlsFromJson(item, terms, out, depth + 1);
    return;
  }
  if (typeof node === "object") {
    const label = `${node.name || node.title || node.id || ""}`.toLowerCase();
    const matches = terms.some((t) => label.includes(t));
    const candidateUrl = node.url || node.streamUrl || node.m3u8 || node.link;
    if (matches && typeof candidateUrl === "string" && /^https?:\/\//i.test(candidateUrl)) {
      out.push({
        name: node.name || node.title || "JSON Ek Kaynak",
        title: `${node.title || node.name || "Kanal"} [JSON]`,
        url: candidateUrl
      });
    }
    for (const v of Object.values(node)) collectUrlsFromJson(v, terms, out, depth + 1);
  }
}

async function queryExtraJsonSources(urls, channel) {
  const reports = [];
  if (!urls.length || !channel) return reports;
  const terms = [channel.name, ...(channel.aliases || [])].map((t) => String(t).toLowerCase());

  for (const [idx, u] of urls.slice(0, 6).entries()) {
    const report = {
      id: `json-${idx + 1}`,
      name: `JSON Kaynak #${idx + 1}`,
      url: u,
      streamCount: 0,
      hits: [],
      errors: [],
      streams: []
    };
    try {
      const res = await fetchWithTimeout(u, 5500);
      if (!res.ok) {
        report.errors.push(`http:${res.status}`);
        reports.push(report);
        continue;
      }
      const text = await res.text();
      const parsed = JSON.parse(text);
      const found = [];
      collectUrlsFromJson(parsed, terms, found);
      report.streams = found;
      report.streamCount = found.length;
      if (found.length > 0) report.hits.push(`json:${found.length}`);
    } catch (err) {
      report.errors.push(err?.name === "AbortError" ? "timeout" : "parse-or-err");
    }
    reports.push(report);
  }
  return reports;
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

function buildCatalogMetas(catalogId) {
  const filtered =
    catalogId === "spor-genel"
      ? CHANNELS
      : CHANNELS.filter((c) => Array.isArray(c.catalogs) && c.catalogs.includes(catalogId));

  return filtered.map((c) => ({
    id: `miremuh:${c.id}`,
    type: "tv",
    name: c.name,
    genres: ["Spor", "Canlı TV"]
  }));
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
    const extraJsonUrls = getExtraJsonSources(env);

    if (route.length === 0 || route[0] === "manifest.json") {
      return jsonResponse(buildManifest());
    }

    if (route[0] === "health") {
      return jsonResponse({
        ok: true,
        version: ADDON_VERSION,
        externalAddons: addons.map((a) => ({ id: a.id, name: a.name })),
        extraJsonCount: extraJsonUrls.length
      });
    }

    if (route[0] === "catalog" && route.length >= 3) {
      const catalogId = decodeURIComponent(route[2].replace(/\.json$/i, ""));
      return jsonResponse({ metas: buildCatalogMetas(catalogId) });
    }

    if (route[0] === "meta" && route.length >= 3) {
      const rawId = decodeURIComponent(route.slice(2).join("/").replace(/\.json$/i, ""));
      const channel = CHANNELS.find((c) => `miremuh:${c.id}` === rawId || c.id === rawId);
      if (!channel) return jsonResponse({ meta: null });
      return jsonResponse({
        meta: {
          id: `miremuh:${channel.id}`,
          type: "tv",
          name: channel.name,
          genres: ["Spor", "Canlı TV"]
        }
      });
    }

    if (route[0] === "debug" && route[1] === "streams") {
      const targetId = url.searchParams.get("id") || "bein-1";
      const channel = CHANNELS.find((c) => c.id === targetId || `miremuh:${c.id}` === targetId);
      const candidateIds = buildCandidateIds(channel, targetId);
      const [addonReports, jsonReports] = await Promise.all([
        Promise.all(addons.map((a) => queryAddonWithReport(a, channel, candidateIds))),
        queryExtraJsonSources(extraJsonUrls, channel)
      ]);
      const reports = [...addonReports, ...jsonReports];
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
      const [addonReports, jsonReports] = await Promise.all([
        Promise.all(addons.map((a) => queryAddonWithReport(a, channel, candidateIds))),
        queryExtraJsonSources(extraJsonUrls, channel)
      ]);
      const merged = dedupeStreams([
        ...addonReports.flatMap((r) => r.streams),
        ...jsonReports.flatMap((r) => r.streams)
      ]);
      return jsonResponse({ streams: merged });
    }

    return jsonResponse({ error: "Not found" }, 404);
  }
};
