const CHANNELS = [
  { id: "miremuh-canli-spor", name: "MİREMUH CANLI SPOR", group: "Ana Yayın", url: "https://www.trtspor.com.tr/" },
  { id: "trt-spor", name: "TRT Spor", group: "Ücretsiz Spor", url: "https://www.trtspor.com.tr/" },
  { id: "trt-spor-yildiz", name: "TRT Spor Yıldız", group: "Ücretsiz Spor", url: "https://www.trtspor.com.tr/" },
  { id: "a-spor", name: "A Spor", group: "Ücretsiz Spor", url: "https://www.aspor.com.tr/" },
  { id: "ht-spor", name: "HT Spor", group: "Ücretsiz Spor", url: "https://www.htspor.com/" },
  { id: "fb-tv", name: "FB TV", group: "Kulüp Kanalları", url: "https://www.fenerbahce.org/" },
  { id: "bein-1", name: "beIN SPORTS 1", group: "Premium Spor", url: "https://www.beinsports.com.tr/" },
  { id: "bein-2", name: "beIN SPORTS 2", group: "Premium Spor", url: "https://www.beinsports.com.tr/" },
  { id: "bein-3", name: "beIN SPORTS 3", group: "Premium Spor", url: "https://www.beinsports.com.tr/" },
  { id: "bein-4", name: "beIN SPORTS 4", group: "Premium Spor", url: "https://www.beinsports.com.tr/" },
  { id: "ssport-1", name: "S Sport", group: "Premium Spor", url: "https://www.ssport.tv/" },
  { id: "ssport-2", name: "S Sport 2", group: "Premium Spor", url: "https://www.ssport.tv/" },
  { id: "ssport-plus", name: "S Sport Plus", group: "Premium Spor", url: "https://www.ssportplus.com/" }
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
        version: "1.0.0"
      });
    }

    if (path === "/manifest.json") {
      return json({
        id: "com.miremuh.canlispor",
        version: "1.0.0",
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
      const catalogId = catalogMatch[1];
      const catalog = CATALOGS.find(c => c.id === catalogId);

      if (!catalog) return json({ metas: [] });

      const channels = catalog.group
        ? CHANNELS.filter(c => c.group === catalog.group)
        : CHANNELS;

      return json({
        metas: channels.map(c => ({
          id: "miremuh:" + c.id,
          type: "tv",
          name: c.name,
          poster: "https://placehold.co/300x450/111111/ffffff?text=MİREMUH",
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
          description: channel.group + " kategorisi. Resmî yayın platformuna yönlendirir.",
          poster: "https://placehold.co/300x450/111111/ffffff?text=MİREMUH"
        }
      });
    }

    const streamMatch = path.match(/^\/stream\/tv\/(.+)\.json$/);

    if (streamMatch) {
      const channel = getChannel(streamMatch[1]);
      if (!channel) return json({ streams: [] });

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
