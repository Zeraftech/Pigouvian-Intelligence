import { ImageResponse } from "next/og";

export const alt = "Pigouvian Intelligence — Economic policy for the age of automation.";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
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
          background:
            "linear-gradient(165deg, #0f1a24 0%, #1a3340 48%, #243b48 100%)",
          color: "#f4f7f9",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 28,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "#9fc2c8",
          }}
        >
          Pigouvian Intelligence
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              display: "flex",
              fontSize: 64,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
              maxWidth: 900,
            }}
          >
            Economic policy for the age of automation.
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              lineHeight: 1.4,
              color: "rgba(232, 239, 243, 0.84)",
              maxWidth: 820,
            }}
          >
            Models that help institutions compare policy responses to
            labour-displacing automation.
          </div>
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 24,
            color: "#9fc2c8",
          }}
        >
          pigouvianintelligence.com
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
