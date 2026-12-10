import { createSignal, For, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { Button } from "../ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Logo } from "../brand";
import { disciplines, sectors, pageFields } from "./content.mjs";
import type { Pages, Project } from "../portfolio";
import { type Content, request, write } from "./api";
import { ChoiceField, ImageList, TextField, UploadField } from "./fields";

type PageKey = keyof Pages;
type Section = PageKey | "projects";
const sections: Section[] = ["projects", "home", "about", "services", "contact"];
const titleCase = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const slugify = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const blankProject = (): Project => ({
  slug: "", name: "", discipline: "Architecture", sector: "Residential",
  description: "", location: "", area: "", completion: "", cover: "", coverAlt: "", gallery: []
});

function Panel(props: { title: string; children: JSX.Element }) {
  return <section class="admin-panel"><h2>{props.title}</h2>{props.children}</section>;
}

function PageEditor(props: { keyName: PageKey; value: Pages[PageKey]; save: (page: Record<string, string>) => Promise<void> }) {
  const [form, setForm] = createSignal<Record<string, string>>({ ...props.value });
  const [uploads, setUploads] = createSignal(0);
  const [saving, setSaving] = createSignal(false);
  const update = (field: string, value: string) => setForm(previous => ({ ...previous, [field]: value }));
  return <Panel title={titleCase(props.keyName)}>
    <form class="editor-form" onSubmit={async event => {
      event.preventDefault();
      if (saving() || uploads() > 0) return;
      setSaving(true);
      try { await props.save(form()); } finally { setSaving(false); }
    }}>
      <For each={pageFields[props.keyName]}>{([key, label, format]) => {
        const field = String(key);
        const value = () => form()[field] || "";
        return format === "image" ? <div class="admin-media">
          <Show when={value()}>
            <img class="cover-preview" src={value()} alt={form()[`${field}Alt`] || ""} />
            <div><Button type="button" variant="outline" onClick={() => update(field, "")}>Remove {String(label).toLowerCase()}</Button></div>
          </Show>
          <UploadField label={String(label)} onBusy={busy => setUploads(count => count + (busy ? 1 : -1))}
            uploaded={paths => update(field, paths[0])} />
        </div> : <TextField label={String(label)} value={value()} multiline={format === true}
          type={field.endsWith("Url") ? "url" : field.endsWith("Email") || field === "email" ? "email" : "text"}
          update={text => update(field, text)} />;
      }}</For>
      <div><Button type="submit" disabled={saving() || uploads() > 0}>{saving() ? "Saving…" : "Save page"}</Button></div>
    </form>
  </Panel>;
}

function ProjectEditor(props: {
  project: Project; save: (project: Project) => Promise<void>; cancel: () => void;
}) {
  const [project, setProject] = createSignal<Project>({ ...props.project });
  const [uploads, setUploads] = createSignal(0);
  const [saving, setSaving] = createSignal(false);
  const [error, setError] = createSignal("");
  const busy = (busy: boolean) => setUploads(value => value + (busy ? 1 : -1));
  const update = <Key extends keyof Project>(key: Key, value: Project[Key]) =>
    setProject(previous => ({ ...previous, [key]: value }));

  return <Panel title={props.project.name ? "Edit project" : "New project"}>
    <form class="editor-form" onSubmit={async event => {
      event.preventDefault();
      setError("");
      const draft = { ...project(), slug: project().slug || slugify(project().name) };
      if (!draft.cover) { setError("Upload a cover image before saving."); return; }
      setSaving(true);
      try { await props.save(draft); } finally { setSaving(false); }
    }}>
      <TextField label="Project name" value={project().name} update={value => update("name", value)} required />
      <TextField label="Project URL slug" value={project().slug} update={value => update("slug", slugify(value))} />
      <div class="field-pair">
        <ChoiceField label="Discipline" options={disciplines} value={project().discipline}
          update={value => update("discipline", value as Project["discipline"])} />
        <ChoiceField label="Sector" options={sectors} value={project().sector} update={value => update("sector", value as Project["sector"])} />
      </div>
      <TextField label="Description" value={project().description} update={value => update("description", value)} multiline required />
      <div class="field-pair">
        <TextField label="Location" value={project().location} update={value => update("location", value)} />
        <TextField label="Area" value={project().area} update={value => update("area", value)} />
        <TextField label="Completion" value={project().completion} update={value => update("completion", value)} />
      </div>
      <div class="admin-media">
        <Show when={project().cover}><img class="cover-preview" src={project().cover} alt={project().coverAlt} /></Show>
        <UploadField label="Cover image" onBusy={busy} uploaded={paths => update("cover", paths[0])} />
        <TextField label="Cover image description" value={project().coverAlt} update={value => update("coverAlt", value)} required />
      </div>
      <div class="admin-media">
        <UploadField label="Add flipbook images" multiple onBusy={busy} uploaded={paths =>
          update("gallery", [...project().gallery, ...paths.map(src => ({ src, alt: "" }))])} />
        <ImageList images={project().gallery} update={images => update("gallery", images)} />
      </div>
      <Show when={error()}><p class="error" role="alert">{error()}</p></Show>
      <div class="admin-actions">
        <Button type="submit" disabled={saving() || uploads() > 0}>{saving() ? "Saving…" : "Save project"}</Button>
        <Button type="button" variant="outline" onClick={props.cancel}>Cancel</Button>
      </div>
    </form>
  </Panel>;
}

export function Admin(props: { content: Content; update: (content: Content) => void }) {
  const [session, setSession] = createSignal<{ authorized: boolean; configured: boolean }>();
  const [section, setSection] = createSignal<Section>("projects");
  const [editing, setEditing] = createSignal<Project>();
  const [password, setPassword] = createSignal("");
  const [error, setError] = createSignal("");
  const [status, setStatus] = createSignal("");
  const [working, setWorking] = createSignal(false);

  onSettled(() => {
    request<{ authorized: boolean; configured: boolean }>("/api/session").then(setSession)
      .catch(failure => setError(failure.message));
  });

  async function login(event: SubmitEvent) {
    event.preventDefault();
    setError("");
    setWorking(true);
    try {
      await write("/api/session", "POST", { password: password() });
      setPassword("");
      setSession({ authorized: true, configured: true });
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setWorking(false);
    }
  }

  async function logout() {
    try {
      await request("/api/session", { method: "DELETE" });
      setSession({ authorized: false, configured: true });
      setEditing(undefined);
      setStatus("");
      setError("");
    } catch (failure) {
      setError((failure as Error).message);
    }
  }

  async function save(content: Content, message: string) {
    setError("");
    setStatus("");
    try {
      props.update(await write<Content>("/api/content", "PUT", content));
      setStatus(message);
      return true;
    } catch (failure) {
      setError((failure as Error).message);
      return false;
    }
  }

  async function remove(project: Project) {
    await save({ ...props.content, projects: props.content.projects.filter(item => item.slug !== project.slug) }, "Project deleted.");
  }

  return <main id="main" class="editorial admin">
    <header class="admin-heading">
      <div><Logo mark /><h1>Studio CMS</h1></div>
      <div class="admin-actions"><a class="drawn-link" href="/" data-route>View portfolio</a>
        <Show when={session()?.authorized}><Button variant="outline" onClick={logout}>Sign out</Button></Show></div>
    </header>
    <div class="admin-messages">
      <Show when={error()}><p class="error" role="alert">{error()}</p></Show>
      <Show when={status()}><p role="status">{status()}</p></Show>
    </div>
    <Show when={session()} fallback={<Show when={!error()}><p>Checking sign-in…</p></Show>}>
      <Show when={session()?.authorized} fallback={
        <Panel title="Sign in">
          <Show when={session()?.configured} fallback={<p>Run <code>npm run admin:password</code> in the project folder to generate your local admin password.</p>}>
            <form class="editor-form login-form" onSubmit={login}>
              <TextField label="Password" type="password" value={password()} update={setPassword} required />
              <div><Button type="submit" disabled={working()}>{working() ? "Signing in…" : "Sign in"}</Button></div>
            </form>
          </Show>
        </Panel>
      }>
        <div class="admin-layout">
          <nav class="admin-sections" aria-label="Edit content">
            <For each={sections}>{item =>
              <button type="button" class="drawn-link" aria-current={section() === item ? "page" : undefined}
                onClick={() => { setSection(item); setEditing(undefined); setStatus(""); setError(""); }}>
                {titleCase(item)}
              </button>
            }</For>
          </nav>
          <Show when={section() === "projects"} fallback={
            <Show when={section() as PageKey} keyed>{key =>
              <PageEditor keyName={key} value={props.content.pages[key]}
                save={async page => { await save({ ...props.content, pages: { ...props.content.pages, [key]: page } }, "Page saved."); }} />
            }</Show>
          }>
            <Show when={editing()} keyed fallback={
              <Panel title="Projects">
                <Button onClick={() => setEditing(blankProject())}>Add project</Button>
                <ul class="admin-projects">
                  <For each={props.content.projects}>{project =>
                    <li>
                      <img src={project.cover} alt="" />
                      <div><strong>{project.name}</strong><small>{project.discipline} · {project.sector}</small></div>
                      <div class="admin-actions">
                        <Button size="sm" variant="outline" onClick={() => setEditing(project)}>Edit</Button>
                        <Dialog>
                          <DialogTrigger as={Button} size="sm" variant="ghost" aria-label={`Delete ${project.name}`}>Delete</DialogTrigger>
                          <DialogContent>
                            <DialogTitle>Delete {project.name}?</DialogTitle>
                            <DialogDescription>This removes the project from the portfolio.</DialogDescription>
                            <DialogFooter>
                              <DialogClose as={Button} variant="outline">Cancel</DialogClose>
                              <DialogClose as={Button} variant="destructive" onClick={() => void remove(project)}>Delete project</DialogClose>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </li>
                  }</For>
                </ul>
              </Panel>
            }>{project => <ProjectEditor project={project} cancel={() => setEditing(undefined)} save={async changed => {
              const projects = project.slug
                ? props.content.projects.map(item => item.slug === project.slug ? changed : item)
                : [...props.content.projects, changed];
              if (await save({ ...props.content, projects }, "Project saved.")) setEditing(undefined);
            }} />}</Show>
          </Show>
        </div>
      </Show>
    </Show>
  </main>;
}
