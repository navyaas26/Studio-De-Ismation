import { render } from "@solidjs/web";
import { createSignal, onSettled, Show, Switch, Match } from "solid-js";
import { Logo, SiteNav } from "./brand";
import { About, Contact, Home, Projects, ProjectDetail, Services } from "./portfolio";
import { Admin } from "./cms/admin";
import { type Content, request } from "./cms/api";
import { seed } from "./cms/content.mjs";
import { finishLoading, loading, path } from "./navigation";
import "./style.css";

function Missing() {
  return <main id="main" class="editorial"><h1>Page not found</h1><a data-route href="/projects">Browse projects</a></main>;
}

function App() {
  const [content, setContent] = createSignal<Content>(seed);
  const [loadError, setLoadError] = createSignal(false);
  onSettled(() => {
    request<Content>("/api/content").then(setContent).catch(() => setLoadError(true)).finally(() => finishLoading(2000));
  });
  const project = () => path().startsWith("/projects/")
    ? content().projects.find(item => item.slug === path().slice("/projects/".length)) : undefined;
  return <>
    <a class="skip" href="#main">Skip to content</a>
    <div class="site-content" inert={loading()}>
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
    <Show when={loading()}><div class="loading paper" role="status" aria-label="Loading"><Logo mark /></div></Show>
  </>;
}

render(() => <App />, document.getElementById("root")!);
