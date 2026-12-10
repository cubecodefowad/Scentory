"use client";

import Link from "next/link";
import { CloudSun, Droplets, MapPin, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useScentory } from "@/lib/store";

type Weather = {
  available: boolean;
  city?: string;
  temperature?: number;
  humidity?: number | null;
  condition?: string;
  reason?: string;
  provider?: string;
  fetchedAt?: string;
};

export function WeatherStrip() {
  const { prefs } = useScentory();
  const [weather, setWeather] = useState<Weather | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/weather?city=${encodeURIComponent(prefs.city)}`);
      const data = (await response.json()) as Weather;
      setWeather(data);
    } catch {
      setWeather({ available: false, reason: "Weather provider did not answer." });
    } finally {
      setLoading(false);
    }
  }, [prefs.city]);

  useEffect(() => {
    void load();
  }, [load]);

  const prompt =
    weather?.available && weather.temperature !== undefined
      ? `Suggest a fragrance for ${weather.city} today. It is ${weather.temperature}°C with ${weather.humidity ?? "unknown"}% humidity and ${weather.condition?.toLowerCase()}.`
      : `Suggest a fragrance for ${prefs.city} today.`;

  return (
    <section className="panel overflow-hidden" aria-label="Weather">
      <div className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2 text-ink-soft">
            <CloudSun size={19} strokeWidth={1.7} />
          </span>
          <div>
            <p className="flex items-center gap-1.5 text-[12px] text-ink-soft">
              <MapPin size={12} strokeWidth={1.8} />
              {weather?.city ?? prefs.city}
            </p>
            {loading ? (
              <p className="mt-1 text-[13px] text-ink-soft">Loading conditions…</p>
            ) : weather?.available ? (
              <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span className="num text-[22px] font-semibold tracking-[-0.02em]">
                  {weather.temperature}°C
                </span>
                <span className="text-[13px] text-ink-soft">{weather.condition}</span>
                {weather.humidity !== null ? (
                  <span className="inline-flex items-center gap-1 text-[12px] text-ink-soft">
                    <Droplets size={12} strokeWidth={1.8} /> {weather.humidity}%
                  </span>
                ) : null}
              </p>
            ) : (
              <p className="mt-1 max-w-[42ch] text-[13px] text-ink-soft">
                {weather?.reason ?? "Conditions unavailable."} You can still ask for a
                season-based pick.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void load()}
            className="btn btn-ghost h-8 w-8 px-0"
            aria-label="Refresh weather"
          >
            <RefreshCw size={15} strokeWidth={1.7} className={loading ? "animate-spin" : ""} />
          </button>
          <Link href={`/consultant?q=${encodeURIComponent(prompt)}`} className="btn btn-outline btn-sm">
            Ask for today
          </Link>
        </div>
      </div>
      <p className="border-t border-line px-5 py-2.5 text-[12px] leading-relaxed text-ink-soft">
        {weather?.available
          ? `Weather from ${weather.provider}. Used as guidance for scent direction, not a prediction of how a fragrance performs.`
          : "Weather is guidance only. Scentory does not invent conditions when the provider is offline."}
      </p>
    </section>
  );
}
