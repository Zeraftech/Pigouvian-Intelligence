import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32,
};

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0f1a24",
          color: "#f4f7f9",
          fontSize: 16,
          fontWeight: 600,
          letterSpacing: "-0.04em",
        }}
      >
        PI
      </div>
    ),
    {
      ...size,
    },
  );
}
