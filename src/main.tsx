import { render } from "@solidjs/web";
import { createSignal, onSettled, Show, Switch, Match } from "solid-js";
import { SiteNav } from "./brand";
import { Opening } from "./opening";
import { About, Contact, Home, Projects, ProjectDetail, Services } from "./portfolio";
import { Admin } from "./cms/admin";
import { type Content, request } from "./cms/api";
import { seed } from "./cms/content.mjs";
import { path } from "./navigation";
import "./style.css";

function Missing() {
  return <main id="main" class="editorial"><h1>Page not found</h1><a data-route href="/projects">Browse projects</a></main>;
}

function App() {
  const [content, setContent] = createSignal<Content>(seed);
  const [loadError, setLoadError] = createSignal(false);
  const [contentReady, setContentReady] = createSignal(false);
  const [opening, setOpening] = createSignal(true);
  onSettled(() => {
    request<Content>("/api/content").then(setContent).catch(() => setLoadError(true)).finally(() => setContentReady(true));
  });
  const project = () => path().startsWith("/projects/")
    ? content().projects.find(item => item.slug === path().slice("/projects/".length)) : undefined;
  return <>
    <div class="site-content" inert={opening()}>
      <a class="skip" href="#main">Skip to content</a>
      <Show when={loadError()}><p class="offline-notice" role="status">Showing sample content. Start the local CMS server to load saved edits.</p></Show>
      <Switch fallback={<Missing />}>
        <Match when={path() === "/"}><Home page={content().pages.home} contact={content().pages.contact} /></Match>
        <Match when={path() === "/projects"}><Projects projects={content().projects} /></Match>
        <Match when={project()} keyed>{item => <ProjectDetail project={item} projects={content().projects} />}</Match>
        <Match when={path() === "/about"}><About page={content().pages.about} /></Match>
        <Match when={path() === "/services"}><Services page={content().pages.services} /></Match>
        <Match when={path() === "/contact"}><Contact page={content().pages.contact} /></Match>
        <Match when={path() === "/admin"}><Admin content={content()} update={setContent} /></Match>
      </Switch>
      <Show when={path() !== "/admin"}><SiteNav /></Show>
    </div>
    <Show when={opening()}>
      <Opening ready={contentReady()} onComplete={() => setOpening(false)} />
    </Show>
  </>;
}

render(() => <App />, document.getElementById("root")!);
