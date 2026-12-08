import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export const alt = "45-Day Shield — Section 43B(h) MSME payment compliance";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        background: "#064e3b",
        color: "#ffffff",
        fontSize: 40,
      }}
    >
      <div style={{ fontSize: 88, fontWeight: 700 }}>45-Day Shield</div>
      <div style={{ marginTop: 24 }}>Never lose a tax deduction on a late MSME payment.</div>
      <div style={{ marginTop: 16, color: "#a7f3d0" }}>
        Section 43B(h) deadlines · Pay-First Plan · Cash forecast · Runs in your browser
      </div>
    </div>,
    size,
  );
}
