import { createSignal } from "solid-js";

export const links = [
  { label: "Projects", href: "/projects" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Contact", href: "/contact" }
];

export const [path, setPath] = createSignal(location.pathname.replace(/\/$/, "") || "/");
export const [loading, setLoading] = createSignal(true);
let transition: ReturnType<typeof setTimeout>;

export function finishLoading(duration = 420, after?: () => void) {
  clearTimeout(transition);
  transition = setTimeout(() => {
    setLoading(false);
    after?.();
  }, duration);
}

function menuPositions(selector: string) {
  return new Map([...document.querySelectorAll<HTMLAnchorElement>(selector)].map(link => [
    link.href, link.getBoundingClientRect()
  ]));
}

function setLocation() {
  const next = location.pathname.replace(/\/$/, "") || "/";
  const previous = path();
  if (next === previous) return;
  const animateMenu = (previous === "/" || next === "/") &&
    matchMedia("(min-width: 701px) and (prefers-reduced-motion: no-preference)").matches;
  const from = animateMenu ? menuPositions(previous === "/" ? ".home-menu > a" : ".desktop-links > a") : null;
  setLoading(true);
  setPath(next);
  window.scrollTo(0, 0);
  finishLoading(400, () => {
    if (!from?.size) return;
    const destination = next === "/" ? ".home-menu > a" : ".desktop-links > a";
    for (const link of document.querySelectorAll<HTMLAnchorElement>(destination)) {
      const old = from.get(link.href);
      if (!old) continue;
      const current = link.getBoundingClientRect();
      link.animate([
        { transform: `translate(${old.left - current.left}px, ${old.top - current.top}px)` },
        { transform: "none" }
      ], { duration: 420, easing: "cubic-bezier(.25,.75,.25,1)" });
    }
  });
}

window.addEventListener("popstate", setLocation);
document.addEventListener("click", event => {
  if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = event.target instanceof Element ? event.target.closest("a[data-route]") : null;
  if (!(anchor instanceof HTMLAnchorElement) || anchor.origin !== location.origin) return;
  event.preventDefault();
  if (anchor.pathname === location.pathname) return;
  history.pushState(null, "", anchor.href);
  setLocation();
});
