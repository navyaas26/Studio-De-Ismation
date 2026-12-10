import { createSignal, For } from "solid-js";
import { links, path } from "./navigation";

export function Logo(props: { mark?: boolean; class?: string }) {
  return <span class={`logo ${props.mark ? "logo-mark" : ""} ${props.class || ""}`}>
    <img src="/design/logo.png" width="1246" height="652" alt="Studio De Ismation" />
  </span>;
}

export function SectionLinks(props: { onNavigate?: () => void }) {
  const active = (href: string) => path() === href || path().startsWith(href + "/");
  return <For each={links}>{link =>
    <a data-route href={link.href} class="drawn-link" style={{ "--nav-transition-name": `nav-${link.href.slice(1)}` }}
      aria-current={active(link.href) ? "page" : undefined}
      onClick={props.onNavigate}>{link.label}</a>
  }</For>;
}

export function SiteNav() {
  const [expanded, setExpanded] = createSignal(false);
  const label = () => links.find(link => path() === link.href || path().startsWith(link.href + "/"))?.label || "Home";
  return <nav class={["site-nav paper", { "home-nav": path() === "/" }]} aria-label="Site menu"
    onKeyDown={event => { if (event.key === "Escape") setExpanded(false); }}>
    <div class={["mobile-menu paper", { "mobile-menu-open": expanded() }]} id="mobile-menu" inert={!expanded()}>
      <SectionLinks onNavigate={() => setExpanded(false)} />
    </div>
    <a data-route href="/" class="nav-logo" aria-label="Home" onClick={() => setExpanded(false)}><Logo mark /></a>
    <div class="desktop-links"><SectionLinks /></div>
    <span class="nav-label">{label()}</span>
    <button class="menu-toggle" type="button" aria-label={expanded() ? "Close menu" : "Open menu"}
      aria-controls="mobile-menu" aria-expanded={expanded() ? "true" : "false"}
      onClick={() => setExpanded(!expanded())}>
      <span aria-hidden="true">{expanded() ? "×" : "☰"}</span>
    </button>
  </nav>;
}
