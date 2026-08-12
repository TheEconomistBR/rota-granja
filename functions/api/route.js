const OSRM_BASE = "https://router.project-osrm.org";

export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const points = body?.points;

    if (!Array.isArray(points) || points.length < 2 || points.length > 25) {
      return json({ error: "Roteiro inválido." }, 400);
    }

    const coordinates = points.map((point) => {
      const lat = Number(point?.lat);
      const lng = Number(point?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        throw new Error("Coordenada inválida.");
      }
      return `${lng},${lat}`;
    }).join(";");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    const response = await fetch(`${OSRM_BASE}/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false`, {
      headers: { "Accept": "application/json", "User-Agent": "RotaGranja/1.0" },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) return json({ error: `Serviço rodoviário indisponível (${response.status}).` }, 502);
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) return json({ error: "Resposta rodoviária inválida." }, 502);

    return new Response(await response.text(), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch (error) {
    return json({ error: error.name === "AbortError" ? "Tempo limite do serviço rodoviário." : error.message }, 502);
  }
}

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
