import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";

export const dynamic = "force-static";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Vebox";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.home" });

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background:
          "radial-gradient(900px 460px at 82% -10%, rgba(139,107,245,0.32), transparent 60%), radial-gradient(760px 420px at 8% 110%, rgba(53,230,255,0.22), transparent 60%), #05080f",
        padding: 72,
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div
          style={{
            width: 26,
            height: 26,
            borderRadius: 8,
            background: "#35e6ff",
          }}
        />
        <div
          style={{
            fontSize: 44,
            fontWeight: 700,
            color: "#eaf3ff",
            letterSpacing: -1,
          }}
        >
          Vebox
        </div>
        <div
          style={{
            marginLeft: 18,
            fontSize: 22,
            color: "#35e6ff",
            border: "2px solid rgba(53,230,255,0.4)",
            borderRadius: 999,
            padding: "6px 20px",
          }}
        >
          vebox.uz
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 22,
          maxWidth: 900,
        }}
      >
        <div
          style={{
            fontSize: 66,
            fontWeight: 800,
            color: "#eaf3ff",
            lineHeight: 1.06,
            letterSpacing: -1.5,
          }}
        >
          {t("title")}
        </div>
        <div
          style={{
            fontSize: 27,
            color: "rgba(234,243,255,0.72)",
            lineHeight: 1.35,
          }}
        >
          {t("description").slice(0, 130)}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: "2px solid rgba(234,243,255,0.14)",
          paddingTop: 28,
          fontSize: 22,
          color: "rgba(234,243,255,0.55)",
        }}
      >
        <div>web · bots · saas · games</div>
        <div>Namangan, UZ</div>
      </div>
    </div>,
    { ...size },
  );
}
