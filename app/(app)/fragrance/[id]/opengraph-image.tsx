import { ImageResponse } from "next/og";
import { getFragrance } from "@/lib/catalogue";

export const alt = "Fragrance details on Scentory";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const fragrance = getFragrance(id);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "#f5f5f7",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "#0071e3" }} />
          <div
            style={{
              fontSize: 34,
              fontWeight: 600,
              letterSpacing: "-0.02em",
              color: "#1d1d1f",
            }}
          >
            Scentory
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div
            style={{
              fontSize: 76,
              fontWeight: 600,
              letterSpacing: "-0.03em",
              lineHeight: 1.05,
              color: "#1d1d1f",
            }}
          >
            {fragrance?.name ?? "Fragrance not found"}
          </div>
          <div style={{ fontSize: 32, color: "#6e6e73" }}>
            {fragrance
              ? `${fragrance.brand} · ${fragrance.family} · ${fragrance.concentration}`
              : "Scentory catalogue"}
          </div>
        </div>
        <div style={{ width: 200, height: 8, borderRadius: 999, background: "#0071e3" }} />
      </div>
    ),
    size,
  );
}
