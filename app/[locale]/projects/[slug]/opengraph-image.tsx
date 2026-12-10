import { ImageResponse } from "next/og";
import { routing } from "@/i18n/routing";
import { getProject, getProjectContent, getProjectSlugs } from "@/lib/projects";
import type { SiteLocale } from "@/lib/site";

export const dynamic = "force-static";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Vebox project";

export function generateStaticParams() {
  const slugs = getProjectSlugs();
  return routing.locales.flatMap((locale) =>
    slugs.map((slug) => ({ locale, slug })),
  );
}

export default async function ProjectOgImage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const project = getProject(slug);
  const content = project
    ? getProjectContent(project, locale as SiteLocale)
    : { title: slug, category: "", description: "", stack: [] as string[] };

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background:
          "radial-gradient(880px 460px at 85% -12%, rgba(124,108,240,0.3), transparent 60%), radial-gradient(700px 420px at 10% 112%, rgba(139,107,245,0.28), transparent 60%), #05080f",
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
            fontSize: 40,
            fontWeight: 700,
            color: "#eaf3ff",
            letterSpacing: -1,
          }}
        >
          Vebox
        </div>
        <div
          style={{
            marginLeft: 16,
            fontSize: 21,
            color: "#35e6ff",
            border: "2px solid rgba(53,230,255,0.4)",
            borderRadius: 999,
            padding: "5px 18px",
          }}
        >
          {content.category || "project"}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 20,
          maxWidth: 940,
        }}
      >
        <div
          style={{
            fontSize: 74,
            fontWeight: 800,
            color: "#eaf3ff",
            lineHeight: 1.04,
            letterSpacing: -2,
          }}
        >
          {content.title}
        </div>
        <div
          style={{
            fontSize: 27,
            color: "rgba(234,243,255,0.72)",
            lineHeight: 1.35,
          }}
        >
          {content.description.slice(0, 140)}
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
        <div>{content.stack.slice(0, 4).join(" · ")}</div>
        <div>vebox.uz</div>
      </div>
    </div>,
    { ...size },
  );
}
