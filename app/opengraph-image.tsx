import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "SAFE Africa — Advancing Data-Driven Insights to Improve Livelihoods";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const logoData = await readFile(join(process.cwd(), "public/safe-africa-logo.png"), "base64");
  const logoSrc = `data:image/png;base64,${logoData}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "#faf9f4",
          backgroundImage:
            "linear-gradient(135deg, #faf9f4 0%, #faf9f4 60%, #eef3e9 100%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} width={72} height={72} style={{ borderRadius: 12 }} />
          <span style={{ fontSize: 40, fontWeight: 700, color: "#1c231d" }}>
            SAFE <span style={{ color: "#c2410c" }}>Africa</span>
          </span>
        </div>
        <div
          style={{
            marginTop: 56,
            fontSize: 54,
            fontWeight: 700,
            lineHeight: 1.15,
            color: "#1a5632",
            maxWidth: 980,
          }}
        >
          Advancing Data-Driven Insights to Improve Livelihoods
        </div>
        <div style={{ marginTop: 28, fontSize: 26, color: "#1c231d", opacity: 0.75, maxWidth: 900 }}>
          Research, evaluation, and advisory services across Africa
        </div>
        <div style={{ display: "flex", marginTop: 48, gap: 10 }}>
          <div style={{ width: 64, height: 10, borderRadius: 6, background: "#d9a41b" }} />
          <div style={{ width: 64, height: 10, borderRadius: 6, background: "#e8771d" }} />
          <div style={{ width: 64, height: 10, borderRadius: 6, background: "#4d9a3f" }} />
          <div style={{ width: 64, height: 10, borderRadius: 6, background: "#2a6bb5" }} />
        </div>
      </div>
    ),
    { ...size }
  );
}
