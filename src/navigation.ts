import { createSignal, flush } from "solid-js";

export const links = [
  { label: "Projects", href: "/projects" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Contact", href: "/contact" }
];

const locationPath = () => location.pathname.replace(/\/$/, "") || "/";
export const [path, setPath] = createSignal(locationPath());
let pageTransition: ViewTransition | undefined;

function setLocation() {
  const next = locationPath();
  pageTransition?.skipTransition();
  if (next === path()) return;

  const updatePage = () => {
    if (next !== locationPath() || next === path()) return;
    setPath(next);
    flush();
    window.scrollTo(0, 0);
  };

  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    updatePage();
    return;
  }

  const root = document.documentElement;
  const fromHome = path() === "/";
  root.classList.toggle("move-home-menu", fromHome || next === "/");
  root.classList.toggle("leaving-home", fromHome && next !== "/admin");
  const transition = document.startViewTransition(updatePage);
  pageTransition = transition;
  // Rapid clicks can skip a snapshot before it is ready. The route still updates.
  void transition.ready.catch(() => {});
  void transition.finished.finally(() => {
    if (pageTransition !== transition) return;
    root.classList.remove("move-home-menu", "leaving-home");
    pageTransition = undefined;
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
