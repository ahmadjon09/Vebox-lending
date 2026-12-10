import Link from "next/link";
import Script from "next/script";

const REDIRECT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|;\\s*)NEXT_LOCALE=(uz|ru|en)(?:;|$)/);var l=m?m[1]:null;if(!l){var nav=(navigator.language||'').toLowerCase();l=nav.startsWith('ru')?'ru':nav.startsWith('en')?'en':'uz';}if(window.location.pathname==='/'){window.location.replace('/'+l);}}catch(e){window.location.replace('/uz');}})();`;

export default function RootRedirectPage() {
  return (
    <main
      style={{
        minHeight: "100svh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "16px",
        padding: "24px",
        textAlign: "center",
      }}
    >
      <Script id="locale-redirect" strategy="beforeInteractive">
        {REDIRECT_SCRIPT}
      </Script>
      <h1
        style={{
          margin: 0,
          maxWidth: "680px",
          fontSize: "clamp(1.5rem, 3vw, 2.25rem)",
          fontWeight: 600,
          lineHeight: 1.2,
        }}
      >
        Vebox — veb-saytlar, Telegram botlar, SaaS va o‘yinlar
      </h1>
      <p style={{ margin: 0, fontSize: "14px", opacity: 0.72 }}>vebox.uz</p>
      <nav style={{ display: "flex", gap: "12px" }} aria-label="Language">
        <Link
          href="/uz"
          style={{ color: "#35e6ff", textDecoration: "none", fontWeight: 600 }}
        >
          O‘zbekcha
        </Link>
        <Link href="/ru" style={{ color: "#eaf3ff", textDecoration: "none" }}>
          Русский
        </Link>
        <Link href="/en" style={{ color: "#eaf3ff", textDecoration: "none" }}>
          English
        </Link>
      </nav>
    </main>
  );
}
