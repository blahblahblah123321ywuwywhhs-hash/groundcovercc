import { ImageResponse } from "next/og";
import { BRAND_NAME } from "@/lib/constants";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${BRAND_NAME} rapper memecoin terminal`;

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 64,
          background: "linear-gradient(135deg, #030305 0%, #1e1035 55%, #030305 100%)",
          color: "#f4f4f5",
        }}
      >
        <div style={{ fontSize: 28, color: "#a78bfa", marginBottom: 16 }}>Solana · Jupiter · Vault</div>
        <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.05 }}>{BRAND_NAME}</div>
        <div style={{ fontSize: 32, marginTop: 20, color: "#d4d4d8" }}>
          Rapper memecoin terminal — trade, hoard, launch.
        </div>
      </div>
    ),
    size,
  );
}
