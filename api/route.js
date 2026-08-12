const OSRM_BASE = "https://router.project-osrm.org";

export async function POST(request) {
  try {
    const body = await request.json();
    const points = body?.points;

    if (!Array.isArray(points) || points.length < 2 || points.length > 25) {
      return Response.json({ error: "Roteiro inválido." }, { status: 400 });
    }

    const coordinates = points.map((point) => {
      const lat = Number(point?.lat);
      const lng = Number(point?.lng);

      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        throw new Error("Coordenada inválida.");
      }

      return `${lng},${lat}`;
    }).join(";");

    const response = await fetch(
      `${OSRM_BASE}/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false`,
      {
        headers: {
          Accept: "application/json",
          "User-Agent": "RotaGranja/1.0",
        },
        signal: AbortSignal.timeout(20000),
      },
    );

    if (!response.ok) {
      console.error("OSRM request failed", { status: response.status });
      return Response.json(
        { error: `Serviço rodoviário indisponível (${response.status}).` },
        { status: 502 },
      );
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      console.error("OSRM returned an unexpected content type", { contentType });
      return Response.json({ error: "Resposta rodoviária inválida." }, { status: 502 });
    }

    return new Response(await response.text(), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Route function failed", error);
    const message = error.name === "TimeoutError"
      ? "Tempo limite do serviço rodoviário."
      : error.message || "Falha ao calcular a rota.";
    return Response.json({ error: message }, { status: 502 });
  }
}

