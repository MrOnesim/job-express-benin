import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Job Express Bénin — emplois et missions payées en mobile money";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg, #04281b 0%, #0d8452 100%)",
          color: "#ffffff",
        }}
      >
        {/* Bandeau supérieur */}
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              background: "#1fa468",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div style={{ width: 34, height: 26, borderRadius: 6, background: "#ffffff", marginTop: 8 }} />
            <div
              style={{
                width: 14,
                height: 10,
                borderRadius: 3,
                background: "#fcd116",
                marginTop: -8,
                marginLeft: -24,
              }}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: -1 }}>
              Job<span style={{ color: "#7cd9ab" }}>Express</span>
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: "#fcd116", letterSpacing: 4 }}>
              BÉNIN
            </div>
          </div>
        </div>

        {/* Titre central */}
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ display: "flex" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "10px 24px",
                borderRadius: 999,
                background: "rgba(252,209,22,0.16)",
                border: "1px solid rgba(252,209,22,0.5)",
                color: "#fcd116",
                fontSize: 24,
                fontWeight: 700,
              }}
            >
              Paiement mobile money sécurisé par séquestre
            </div>
          </div>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, maxWidth: 940 }}>
            Trouvez un emploi ou une mission payée au Bénin
          </div>
        </div>

        {/* Statistiques */}
        <div style={{ display: "flex", gap: 28 }}>
          {[
            { value: "Offres", label: "emplois salariés" },
            { value: "Missions", label: "payées en FCFA" },
            { value: "Escrow", label: "fonds bloqués avant démarrage" },
          ].map((s) => (
            <div
              key={s.value}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 6,
                padding: "20px 28px",
                borderRadius: 20,
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.18)",
              }}
            >
              <div style={{ fontSize: 30, fontWeight: 800, color: "#7cd9ab" }}>{s.value}</div>
              <div style={{ fontSize: 20, color: "#d6f5e3" }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
