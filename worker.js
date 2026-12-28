const LOGO_BASE = "https://raw.githubusercontent.com/Mehmetozturkedb/miremuh-canli-spor/main/logos/";

const EXTERNAL_ADDONS = [
  {
    name: "Anthology",
    baseUrl: "https://falsisdev.github.io/anthology/stremio"
  },
  {
    name: "Xperience",
    baseUrl: "https://xperience-app.com/manifest/01573205-a586-465e-abd1-22fe538a569a/eyJhbGciOiJIUzI1NiJ9.eyJwaWQiOiIwMTU3MzIwNS1hNTg2LTQ2NWUtYWJkMS0yMmZlNTM4YTU2OWEiLCJraWQiOiIwM2MyY2YzYi1iODgwLTQxZjEtOWUyNy03Mzg5OTY5M2ViMzMiLCJzY29wZSI6Im1hbmlmZXN0Iiwic3ViIjoiODI4NWE1MGQtZDZhYS00ZTA0LTk3ZDYtMWY4MGIwZWQxMmY4IiwiaWF0IjowfQ.7n-_YcEYfAG6g9IqJu6SXEsLFnXS4EnPiPCT9iTkpKM"
  },
  {
    name: "Sport Streams",
    baseUrl: "https://sports.highfly.to/2f73c19e-3e58-4f8b-80b9-da957c984212.87822840136345cf"
  },
  {
    name: "NuvioSports",
    baseUrl: "https://nuviosports.xyz/eyJyZXBsYXlTb3VyY2VzIjoic29jY2VyZnVsbCxsaXZldHYiLCJzcG9ydHMiOiJmb290YmFsbCIsInRpbWV6b25lIjoiRXVyb3BlL0lzdGFuYnVsIn0"
  },
  {
    name: "Nuvio TR",
    baseUrl: "https://raw.githubusercontent.com/onrcvndev/nuvio-plugin-tr/main"
  }
];

const CHANNELS = [
  { id: "miremuh-canli-spor", name: "MİREMUH CANLI SPOR", group: "Ana Yayın", logoFile: "miremuh canli spor.jpg", streamUrl: "", proxy: false, aliases: ["MİREMUH CANLI SPOR"] },
  { id: "trt-spor", name: "TRT Spor", group: "Ücretsiz Spor", logoFile: "trt spor.jpg", streamUrl: "", proxy: true, aliases: ["TRT Spor", "TRT SPOR", "trtspor"] },
  { id: "trt-spor-yildiz", name: "TRT Spor Yıldız", group: "Ücretsiz Spor", logoFile: "trt spor yildiz.jpg", streamUrl: "", proxy: true, aliases: ["TRT Spor Yıldız", "TRT Spor Yildiz", "trtsporyildiz"] },
  { id: "a-spor", name: "A Spor", group: "Ücretsiz Spor", logoFile: "a spor.jpg", streamUrl: "", proxy: true, aliases: ["A Spor", "A SPOR", "aspor"] },
  { id: "ht-spor", name: "HT Spor", group: "Ücretsiz Spor", logoFile: "ht spor.jpg", streamUrl: "", proxy: true, aliases: ["HT Spor", "HT SPOR", "htspor"] },
  { id: "fb-tv", name: "FB TV", group: "Kulüp Kanalları", logoFile: "fb tv.jpg", streamUrl: "", proxy: true, aliases: ["FB TV", "Fenerbahçe TV", "fbtv"] },
  { id: "bein-1", name: "beIN SPORTS 1", group: "Premium Spor", logoFile: "bein sport 1.png", streamUrl: "", proxy: true, aliases: ["beIN SPORTS 1", "beIN Sport 1", "Bein Sports 1", "beIN Sports 1 HD", "beinsports1"] },
  { id: "bein-2", name: "beIN SPORTS 2", group: "Premium Spor", logoFile: "bein sport 2.png", streamUrl: "", proxy: true, aliases: ["beIN SPORTS 2", "beIN Sport 2", "Bein Sports 2", "beinsports2"] },
  { id: "bein-3", name: "beIN SPORTS 3", group: "Premium Spor", logoFile: "bein sport 3.png", streamUrl: "", proxy: true, aliases: ["beIN SPORTS 3", "beIN Sport 3", "Bein Sports 3", "beinsports3"] },
  { id: "bein-4", name: "beIN SPORTS 4", group: "Premium Spor", logoFile: "bein sport 4.png", streamUrl: "", proxy: true, aliases: ["beIN SPORTS 4", "beIN Sport 4", "Bein Sports 4", "beinsports4"] },
  { id: "ssport-1", name: "S Sport", group: "Premium Spor", logoFile: "s sport.png", streamUrl: "", proxy: true, aliases: ["S Sport", "S SPORT", "S Sport 1", "ssport1"] },
  { id: "ssport-2", name: "S Sport 2", group: "Premium Spor", logoFile: "s sport 2.webp", streamUrl: "", proxy: true, aliases: ["S Sport 2", "S SPORT 2", "ssport2"] },
  { id: "ssport-plus", name: "S Sport Plus", group: "Premium Spor", logoFile: "s sport plus.png", streamUrl: "", proxy: true, aliases: ["S Sport Plus", "S Sport+", "ssportplus"] }
];

const CATALOGS = [
  { id: "spor-genel", name: "MİREMUH CANLI SPOR", group: null },
  { id: "ucretsiz-spor", name: "Ücretsiz Spor Kanalları", group: "Ücretsiz Spor" },
  { id: "premium-spor", name: "Premium Spor Kanalları", group: "Premium Spor" },
  { id: "kulup-kanallari", name: "Kulüp Kanalları", group: "Kulüp Kanalları" }
];

const headers = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "no-store"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers });
}

function getChannel(id) {
  return CHANNELS.find(c => c.id === id.replace(/^miremuh:/, ""));
}

function getPoster(channel) {
  if (channel.logo && channel.logo.trim()) return channel.logo.trim();
  if (channel.logoFile && channel.logoFile.trim()) {
    return LOGO_BASE + encodeURIComponent(channel.logoFile.trim());
  }
  return "https://placehold.co/300x450/111111/ffffff?text=" + encodeURIComponent(channel.name);
}

function extractAuthorizedPath(url, env) {
  const secret = env && env.ACCESS_KEY ? String(env.ACCESS_KEY).trim() : "";
  const decodedPath = decodeURIComponent(url.pathname);

  if (!secret) {
    return { ok: false, path: decodedPath, secret: "" };
  }

  const prefix = `/${secret}`;
  if (decodedPath === prefix) {
    return { ok: true, path: "/", secret };
  }
  if (decodedPath.startsWith(`${prefix}/`)) {
    return { ok: true, path: decodedPath.slice(prefix.length) || "/", secret };
  }

  if (url.searchParams.get("key") === secret) {
    return { ok: true, path: decodedPath, secret };
  }

  return { ok: false, path: decodedPath, secret };
}

async function fetchAddonStreams(addon, channel) {
  const candidateIds = [
    encodeURIComponent("miremuh:" + channel.id),
    encodeURIComponent(channel.id),
    ...(channel.aliases || []).map(a => encodeURIComponent(a))
  ];

  const types = ["tv", "channel", "live"];

  for (const type of types) {
    for (const rawId of candidateIds) {
      const endpoint = `${addon.baseUrl}/stream/${type}/${rawId}.json`;
      try {
        const res = await fetch(endpoint, {
          signal: AbortSignal.timeout(5500),
          headers: { "Accept": "application/json" }
        });
        if (!res.ok) continue;

        const data = await res.json();
        if (!Array.isArray(data.streams) || data.streams.length === 0) continue;

        return data.streams.map(s => ({
          ...s,
          name: s.name ? `[${addon.name}] ${s.name}` : addon.name,
          title: s.title || `${channel.name} · ${addon.name}`
        }));
      } catch {
        // Zaman aşımı veya erişim hatasında sıradaki adaya geç
      }
    }
  }

  return [];
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type"
        }
      });
    }

    const auth = extractAuthorizedPath(url, env);
    if (!auth.ok) {
      return json({ error: "Erişim reddedildi" }, 403);
    }

    const path = auth.path;

    if (path === "/" || path === "/health") {
      return json({
        addon: "MİREMUH CANLI SPOR",
        status: "Çalışıyor",
        version: "1.0.7",
        protected: true,
        externalAddons: EXTERNAL_ADDONS.map(a => a.name)
      });
    }

    if (path === "/proxy") {
      const id = url.searchParams.get("id") || "";
      const channel = getChannel(id);
      if (!channel || !channel.streamUrl) {
        return new Response("Yayın bağlantısı tanımlı değil", { status: 404 });
      }

      const upstream = await fetch(channel.streamUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Referer": new URL(channel.streamUrl).origin + "/"
        }
      });

      return new Response(upstream.body, {
        status: upstream.status,
        headers: {
          "Content-Type": upstream.headers.get("Content-Type") || "application/vnd.apple.mpegurl",
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "no-store"
        }
      });
    }

    if (path === "/manifest.json") {
      return json({
        id: "com.miremuh.canlispor",
        version: "1.0.7",
        name: "MİREMUH CANLI SPOR",
        description: "MİREMUH CANLI SPOR — Kişisel spor televizyon kanalları kataloğu.",
        types: ["tv"],
        idPrefixes: ["miremuh:"],
        resources: [
          "catalog",
          { name: "meta", types: ["tv"], idPrefixes: ["miremuh:"] },
          { name: "stream", types: ["tv"], idPrefixes: ["miremuh:"] }
        ],
        catalogs: CATALOGS.map(c => ({
          type: "tv",
          id: c.id,
          name: c.name
        }))
      });
    }

    const catalogMatch = path.match(/^\/catalog\/tv\/([^/]+)\.json$/);
    if (catalogMatch) {
      const catalog = CATALOGS.find(c => c.id === catalogMatch[1]);
      if (!catalog) return json({ metas: [] });

      const channels = catalog.group
        ? CHANNELS.filter(c => c.group === catalog.group)
        : CHANNELS;

      return json({
        metas: channels.map(c => ({
          id: "miremuh:" + c.id,
          type: "tv",
          name: c.name,
          poster: getPoster(c),
          posterShape: "square",
          description: c.group
        }))
      });
    }

    const metaMatch = path.match(/^\/meta\/tv\/(.+)\.json$/);
    if (metaMatch) {
      const channel = getChannel(metaMatch[1]);
      if (!channel) return json({ meta: null });

      return json({
        meta: {
          id: "miremuh:" + channel.id,
          type: "tv",
          name: channel.name,
          description: channel.group + " kategorisi.",
          poster: getPoster(channel)
        }
      });
    }

    const streamMatch = path.match(/^\/stream\/tv\/(.+)\.json$/);
    if (streamMatch) {
      const channel = getChannel(streamMatch[1]);
      if (!channel) return json({ streams: [] });

      const streams = [];

      if (channel.streamUrl) {
        const keyQuery = auth.secret ? `&key=${encodeURIComponent(auth.secret)}` : "";
        const playUrl = channel.proxy
          ? `${url.origin}/proxy?id=${encodeURIComponent(channel.id)}${keyQuery}`
          : channel.streamUrl;

        streams.push({
          name: "MİREMUH",
          title: `${channel.name} · Canlı Yayın`,
          url: playUrl,
          behaviorHints: { notWebReady: false }
        });
      }

      const externalResults = await Promise.all(
        EXTERNAL_ADDONS.map(addon => fetchAddonStreams(addon, channel))
      );

      for (const list of externalResults) {
        streams.push(...list);
      }

      return json({ streams });
    }

    return json({ error: "Bulunamadı" }, 404);
  }
};
