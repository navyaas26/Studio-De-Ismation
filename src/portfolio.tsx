import { createMemo, createSignal, For, Show } from "solid-js";
import { disciplines, sectors, seed, projectSchema } from "./cms/content.mjs";
import { Logo, SectionLinks } from "./brand";
import { Flipbook } from "./flipbook";
import type { z } from "zod";

export type Project = z.infer<typeof projectSchema>;
export type Pages = typeof seed.pages;

export function Home(props: { page: Pages["home"]; contact: Pages["contact"] }) {
  return <main id="main" class="home">
    <section class="home-panel home-intro">
      <Logo /><h1>{props.page.headline}</h1><p>{props.page.intro}</p>
    </section>
    <section class="home-panel philosophy">
      <h2>{props.page.philosophyTitle}</h2><p class="statement">{props.page.statement}</p>
      <p>{props.page.philosophy}</p>
    </section>
    <nav class="home-panel home-menu" aria-label="Home menu">
      <h2>Menu</h2><SectionLinks />
      <div class="channels">
        <Show when={props.contact.email}><a href={`mailto:${props.contact.email}`}>Mail</a></Show>
        <Show when={props.contact.socialUrl} fallback={<a data-route href="/contact">{props.contact.social}</a>}>
          <a href={props.contact.socialUrl}>{props.contact.social}</a>
        </Show>
        <Show when={props.contact.phone} fallback={<a data-route href="/contact">Contact no.</a>}>
          <a href={`tel:${props.contact.phone}`}>Contact no.</a>
        </Show>
      </div>
    </nav>
  </main>;
}

function ProjectInfo(props: { project: Project; detail?: boolean }) {
  const facts = () => [
    ["Location", props.project.location], ["Sq ft", props.project.area], ["Completion", props.project.completion]
  ].filter(([, value]) => value);
  return <section class="project-info" aria-label="Project information">
    <Show when={!props.detail}>
      <p class="eyebrow">{props.project.sector}</p>
      <h2>{props.project.name}</h2>
    </Show>
    <p class="description">{props.project.description}</p>
    <dl><For each={facts()}>{([label, value]) => <div><dt>{label}</dt><dd>{value}</dd></div>}</For></dl>
  </section>;
}

type Filter = { discipline: string; sector: string };

export function Projects(props: { projects: Project[] }) {
  const [open, setOpen] = createSignal(false);
  const [filter, setFilter] = createSignal<Filter | undefined>(undefined);
  const [selected, setSelected] = createSignal<string>();
  const matches = (project: Project) => {
    const current = filter();
    return !current || (current.discipline === project.discipline && (!current.sector || current.sector === project.sector));
  };
  const count = () => props.projects.filter(matches).length;
  const columnFor = (index: number) => index === 6 ? 1 : index === 7 ? 0 : index % 2;
  const current = createMemo(() => props.projects.find(project => project.slug === selected() && matches(project)) ||
    props.projects.find(matches));
  const pick = (value?: Filter) => {
    const previewed = current()?.slug;
    setFilter(value);
    setSelected(previewed);
    setOpen(false);
  };
  return <main id="main" class="projects">
    <aside class="projects-sidebar">
      <div class="filter" onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}>
        <button class="filter-trigger" type="button" aria-expanded={open() ? "true" : "false"} aria-controls="project-filters"
          aria-label="Filter projects" onClick={() => setOpen(!open())}>
          <img src="/design/filter.svg" alt="" /><span>Filter</span>
        </button>
        <Show when={open()}>
          <div class="filter-panel paper" id="project-filters">
            <button type="button" aria-pressed={!filter() ? "true" : "false"} onClick={() => pick()}>All projects</button>
            <For each={disciplines}>{discipline =>
              <div class="filter-group">
                <button class="discipline" type="button"
                  aria-pressed={filter()?.discipline === discipline && !filter()?.sector ? "true" : "false"}
                  onClick={() => pick({ discipline, sector: "" })}>{discipline}</button>
                <For each={sectors}>{sector =>
                  <button type="button" aria-pressed={filter()?.discipline === discipline && filter()?.sector === sector ? "true" : "false"}
                    onClick={() => pick({ discipline, sector })}>{sector}</button>
                }</For>
              </div>
            }</For>
          </div>
        </Show>
      </div>
      <h1 class="projects-title">Projects</h1>
      <Show when={filter()}><button class="active-filter" type="button" onClick={() => pick()} aria-label="Clear project filter">
        {filter()?.discipline}{filter()?.sector ? ` / ${filter()?.sector}` : ""} ×
      </button></Show>
      <div class="desktop-preview">
        <Show when={current()} keyed>{project => <ProjectInfo project={project} />}</Show>
      </div>
    </aside>
    <div class="project-gallery" aria-label="Projects">
      <Show when={count() === 0}><p class="empty-projects" role="status">No projects in this selection.</p></Show>
      <For each={[0, 1]}>{column =>
        <div class="project-column">
          <For each={props.projects.filter((_, index) => columnFor(index) === column)}>{project => {
            const slot = () => props.projects.indexOf(project);
            return <article class={["project-card", { filtered: !matches(project) }]}
              style={{ order: slot() }} data-slot={slot() + 1}
              data-previewed={current()?.slug === project.slug ? "" : undefined}
              aria-hidden={matches(project) ? undefined : "true"}>
              <a data-route href={`/projects/${project.slug}`} tabindex={matches(project) ? 0 : -1}
                onPointerEnter={event => { if (event.pointerType === "mouse") setSelected(project.slug); }}
                onFocus={() => setSelected(project.slug)}>
                <img src={project.cover} alt={project.coverAlt} loading={slot() > 1 ? "lazy" : "eager"} />
                <span class="project-caption">{project.name}</span>
              </a>
            </article>;
          }}</For>
        </div>
      }</For>
    </div>
  </main>;
}

export function ProjectDetail(props: { project: Project; projects: Project[] }) {
  const index = () => props.projects.findIndex(project => project.slug === props.project.slug);
  const prev = () => props.projects[index() - 1];
  const next = () => props.projects[index() + 1];
  return <main id="main" class="project-detail">
    <header><p class="eyebrow">{props.project.sector}</p><h1>{props.project.name}</h1></header>
    <Flipbook images={props.project.gallery.length ? props.project.gallery : [{ src: props.project.cover, alt: props.project.coverAlt }]} />
    <ProjectInfo project={props.project} detail />
    <nav class="project-pagination" aria-label="More projects">
      <Show when={prev()}>{project =>
        <a data-route href={`/projects/${project().slug}`} aria-label={`Previous project: ${project().name}`}>← <span>{project().name}</span></a>
      }</Show>
      <Show when={next()}>{project =>
        <a data-route href={`/projects/${project().slug}`} aria-label={`Next project: ${project().name}`}><span>{project().name}</span> →</a>
      }</Show>
    </nav>
  </main>;
}

function EditorialHeader(props: { title: string; intro: string }) {
  return <header class="editorial-heading"><h1>{props.title}</h1><p>{props.intro}</p></header>;
}

function EditorialRow(props: { label: string; children: import("@solidjs/web").JSX.Element }) {
  return <section class="editorial-row"><h2>{props.label}</h2><div>{props.children}</div></section>;
}

export function About(props: { page: Pages["about"] }) {
  return <main id="main" class="editorial">
    <EditorialHeader title={props.page.title} intro={props.page.intro} />
    <EditorialRow label={props.page.whoTitle}><p>{props.page.who}</p></EditorialRow>
    <EditorialRow label={props.page.whyTitle}><p>{props.page.why}</p></EditorialRow>
    <Show when={props.page.teamTitle}>
      <EditorialRow label={props.page.teamTitle}>
        <div class="founder-profile">
          <div class="founder-portrait">
            <Show when={props.page.founderPortrait}>
              <img src={props.page.founderPortrait} alt={props.page.founderPortraitAlt} loading="lazy" />
            </Show>
          </div>
          <Show when={props.page.founderName}><h3>{props.page.founderName}</h3></Show>
          <Show when={props.page.founderRole}><p class="founder-role">{props.page.founderRole}</p></Show>
          <Show when={props.page.founderBio}><p>{props.page.founderBio}</p></Show>
        </div>
      </EditorialRow>
    </Show>
  </main>;
}

export function Services(props: { page: Pages["services"] }) {
  const groups = () => [
    [props.page.architectureTitle, props.page.architecture, props.page.architectureList],
    [props.page.interiorsTitle, props.page.interiors, props.page.interiorsList]
  ];
  const steps = () => [
    [props.page.processFirstTitle, props.page.processFirst],
    [props.page.processSecondTitle, props.page.processSecond]
  ];
  return <main id="main" class="editorial">
    <EditorialHeader title={props.page.title} intro={props.page.intro} />
    <div class="service-sections">
      <EditorialRow label={props.page.label}>
        <For each={groups()}>{([title, copy, list]) =>
          <section class="service-group"><h3>{title}</h3><p>{copy}</p>
            <ul><For each={list.split("\n").map(line => line.trim()).filter(Boolean)}>{service => <li>{service}</li>}</For></ul>
          </section>
        }</For>
      </EditorialRow>
      <Show when={props.page.processTitle}>
        <EditorialRow label={props.page.processTitle}>
          <ol class="process-list" role="list">
            <For each={steps()}>{([title, description], index) =>
              <li class="process-step">
                <img src={`/design/process-step-${index() + 1}.svg`} alt="" />
                <div>
                  <span class="process-number" aria-hidden="true">0{index() + 1}</span>
                  <h3>{title}</h3><p>{description}</p>
                </div>
              </li>
            }</For>
          </ol>
        </EditorialRow>
      </Show>
    </div>
  </main>;
}

export function Contact(props: { page: Pages["contact"] }) {
  return <main id="main" class="contact-page">
    <h1>{props.page.title}</h1>
    <div class="contact-grid">
      <p>{props.page.intro}</p>
      <dl>
        <Show when={props.page.projectEmail}><div class="new-projects"><dt>New projects</dt><dd><a href={`mailto:${props.page.projectEmail}`}>{props.page.projectEmail}</a></dd></div></Show>
        <Show when={props.page.email || props.page.phone}><div class="enquiries"><dt>Enquiries</dt><dd>
          <Show when={props.page.email}><a href={`mailto:${props.page.email}`}>{props.page.email}</a></Show>
          <Show when={props.page.phone}><a href={`tel:${props.page.phone}`}>{props.page.phone}</a></Show>
        </dd></div></Show>
        <div class="address"><dt>Address</dt><dd>{props.page.address}</dd></div>
        <Show when={props.page.social}><div class="social"><dt>Follow us</dt><dd>
          <Show when={props.page.socialUrl} fallback={props.page.social}><a href={props.page.socialUrl}>{props.page.social}</a></Show>
        </dd></div></Show>
      </dl>
    </div>
    <div class="contact-map">
      <Show when={props.page.mapUrl} fallback={<span>Map</span>}><a href={props.page.mapUrl}>Open map</a></Show>
    </div>
  </main>;
}
