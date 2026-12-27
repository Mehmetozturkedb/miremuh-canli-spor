const CHANNELS = [
  { id: "miremuh-canli-spor", name: "MİREMUH CANLI SPOR", group: "Ana Yayın", logo: "https://raw.githubusercontent.com/Mehmetozturkedb/miremuh-canli-spor/main/logos/miremuh.png", url: "https://www.trtspor.com.tr/", streamUrl: "", proxy: false },
  { id: "trt-spor", name: "TRT Spor", group: "Ücretsiz Spor", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/TRT_Spor_logo.svg/512px-TRT_Spor_logo.svg.png", url: "https://www.trtspor.com.tr/", streamUrl: "", proxy: true },
  { id: "trt-spor-yildiz", name: "TRT Spor Yıldız", group: "Ücretsiz Spor", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/TRT_Spor_Y%C4%B1ld%C4%B1z_logo.svg/512px-TRT_Spor_Y%C4%B1ld%C4%B1z_logo.svg.png", url: "https://www.trtspor.com.tr/", streamUrl: "", proxy: true },
  { id: "a-spor", name: "A Spor", group: "Ücretsiz Spor", logo: "https://upload.wikimedia.org/wikipedia/tr/thumb/9/96/A_Spor_logosu.svg/512px-A_Spor_logosu.svg.png", url: "https://www.aspor.com.tr/", streamUrl: "", proxy: true },
  { id: "ht-spor", name: "HT Spor", group: "Ücretsiz Spor", logo: "https://raw.githubusercontent.com/Mehmetozturkedb/miremuh-canli-spor/main/logos/ht-spor.png", url: "https://www.htspor.com/", streamUrl: "", proxy: true },
  { id: "fb-tv", name: "FB TV", group: "Kulüp Kanalları", logo: "https://raw.githubusercontent.com/Mehmetozturkedb/miremuh-canli-spor/main/logos/fb-tv.png", url: "https://www.fenerbahce.org/", streamUrl: "", proxy: true },
  { id: "bein-1", name: "beIN SPORTS 1", group: "Premium Spor", logo: "https://raw.githubusercontent.com/Mehmetozturkedb/miremuh-canli-spor/main/logos/bein-1.png", url: "https://www.beinsports.com.tr/", streamUrl: "", proxy: true },
  { id: "bein-2", name: "beIN SPORTS 2", group: "Premium Spor", logo: "https://raw.githubusercontent.com/Mehmetozturkedb/miremuh-canli-spor/main/logos/bein-2.png", url: "https://www.beinsports.com.tr/", streamUrl: "", proxy: true },
  { id: "bein-3", name: "beIN SPORTS 3", group: "Premium Spor", logo: "https://raw.githubusercontent.com/Mehmetozturkedb/miremuh-canli-spor/main/logos/bein-3.png", url: "https://www.beinsports.com.tr/", streamUrl: "", proxy: true },
  { id: "bein-4", name: "beIN SPORTS 4", group: "Premium Spor", logo: "https://raw.githubusercontent.com/Mehmetozturkedb/miremuh-canli-spor/main/logos/bein-4.png", url: "https://www.beinsports.com.tr/", streamUrl: "", proxy: true },
  { id: "ssport-1", name: "S Sport", group: "Premium Spor", logo: "https://raw.githubusercontent.com/Mehmetozturkedb/miremuh-canli-spor/main/logos/ssport-1.png", url: "https://www.ssport.tv/", streamUrl: "", proxy: true },
  { id: "ssport-2", name: "S Sport 2", group: "Premium Spor", logo: "https://raw.githubusercontent.com/Mehmetozturkedb/miremuh-canli-spor/main/logos/ssport-2.png", url: "https://www.ssport.tv/", streamUrl: "", proxy: true },
  { id: "ssport-plus", name: "S Sport Plus", group: "Premium Spor", logo: "https://raw.githubusercontent.com/Mehmetozturkedb/miremuh-canli-spor/main/logos/ssport-plus.png", url: "https://www.ssportplus.com/", streamUrl: "", proxy: true }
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
  "Cache-Control": "public, max-age=300"
};

function json(data) {
  return new Response(JSON.stringify(data), { headers });
}

function getChannel(id) {
  return CHANNELS.find(c => c.id === id.replace(/^miremuh:/, ""));
}

function getPoster(channel) {
  if (channel.logo && channel.logo.trim()) return channel.logo.trim();
  return "https://placehold.co/300x450/111111/ffffff?text=" + encodeURIComponent(channel.name);
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = decodeURIComponent(url.pathname);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type"
        }
      });
    }

    if (path === "/" || path === "/health") {
      return json({
        addon: "MİREMUH CANLI SPOR",
        status: "Çalışıyor",
        version: "1.0.2"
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
        version: "1.0.2",
        name: "MİREMUH CANLI SPOR",
        description: "MİREMUH CANLI SPOR — Türkçe spor televizyon kanalları kataloğu.",
        types: ["tv"],
        idPrefixes: ["miremuh:"],
        resources: [
          "catalog",
          {
            name: "meta",
            types: ["tv"],
            idPrefixes: ["miremuh:"]
          },
          {
            name: "stream",
            types: ["tv"],
            idPrefixes: ["miremuh:"]
          }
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

      if (channel.streamUrl) {
        const playUrl = channel.proxy
          ? `${url.origin}/proxy?id=${encodeURIComponent(channel.id)}`
          : channel.streamUrl;

        return json({
          streams: [{
            name: "MİREMUH",
            title: `${channel.name} · Canlı Yayın`,
            url: playUrl,
            behaviorHints: { notWebReady: false }
          }]
        });
      }

      return json({
        streams: [{
          name: "Resmî yayın platformu",
          title: channel.name + " · Resmî site",
          externalUrl: channel.url
        }]
      });
    }

    return json({ error: "Bulunamadı" });
  }
};
