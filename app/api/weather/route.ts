import { NextResponse } from "next/server";

type GeoResult = {
  results?: Array<{ latitude: number; longitude: number; name: string; country?: string }>;
};

type Forecast = {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    weather_code?: number;
    is_day?: number;
  };
  timezone?: string;
};

const CONDITIONS: Record<number, string> = {
  0: "Clear",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Riming fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  80: "Rain showers",
  81: "Rain showers",
  82: "Violent showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
  99: "Thunderstorm with hail",
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const city = (searchParams.get("city") ?? "").trim();
  const latitude = searchParams.get("lat");
  const longitude = searchParams.get("lon");

  if (!city && (!latitude || !longitude)) {
    return NextResponse.json({ available: false, reason: "Set a city to see weather." });
  }

  try {
    let lat = latitude ? Number(latitude) : null;
    let lon = longitude ? Number(longitude) : null;
    let resolvedCity = city;

    if ((lat === null || lon === null) && city) {
      const geo = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
        { next: { revalidate: 60 * 60 * 24 } },
      );
      if (!geo.ok) throw new Error("Geocoding failed");
      const geoData = (await geo.json()) as GeoResult;
      const place = geoData.results?.[0];
      if (!place) {
        return NextResponse.json({ available: false, reason: "City not found." });
      }
      lat = place.latitude;
      lon = place.longitude;
      resolvedCity = place.name;
    }

    const forecast = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,is_day&timezone=auto`,
      { next: { revalidate: 900 } },
    );
    if (!forecast.ok) throw new Error("Forecast failed");
    const data = (await forecast.json()) as Forecast;
    const current = data.current;
    if (!current || current.temperature_2m === undefined) {
      return NextResponse.json({ available: false, reason: "No current conditions returned." });
    }

    const code = current.weather_code ?? 0;
    return NextResponse.json({
      available: true,
      city: resolvedCity,
      latitude: lat,
      longitude: lon,
      temperature: Math.round(current.temperature_2m),
      humidity: current.relative_humidity_2m ?? null,
      condition: CONDITIONS[code] ?? "Current conditions",
      isDay: current.is_day === 1,
      provider: "Open-Meteo",
      fetchedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({
      available: false,
      reason: "Weather provider did not answer.",
    });
  }
}
