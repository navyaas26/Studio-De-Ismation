import { createSignal, createUniqueId, For, Show } from "solid-js";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { upload } from "./api";

export function TextField(props: {
  label: string; value: string; update: (value: string) => void;
  multiline?: boolean; required?: boolean; type?: string;
}) {
  const id = createUniqueId();
  return <div class="field">
    <label for={id}>{props.label}</label>
    <Show when={props.multiline}
      fallback={<Input id={id} type={props.type || "text"} value={props.value} required={props.required}
        onInput={event => props.update(event.currentTarget.value)} />}>
      <textarea id={id} value={props.value} rows={4} required={props.required}
        onInput={event => props.update(event.currentTarget.value)} />
    </Show>
  </div>;
}

export function ChoiceField(props: {
  label: string; value: string; options: string[]; update: (value: string) => void;
}) {
  return <div class="field">
    <span>{props.label}</span>
    <Select options={props.options} value={props.value} onChange={value => { if (value) props.update(value); }}
      itemComponent={option => <SelectItem item={option.item}>{option.item.rawValue}</SelectItem>}>
      <SelectTrigger aria-label={props.label}><SelectValue<string>>{state => state.selectedOption()}</SelectValue></SelectTrigger>
      <SelectContent />
    </Select>
  </div>;
}

export function UploadField(props: {
  label: string; multiple?: boolean; uploaded: (paths: string[]) => void;
  onBusy: (busy: boolean) => void;
}) {
  const id = createUniqueId();
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal("");
  async function select(input: HTMLInputElement) {
    const files = [...(input.files || [])];
    if (!files.length) return;
    setError("");
    setBusy(true);
    props.onBusy(true);
    try {
      const paths: string[] = [];
      for (const file of files) paths.push((await upload(file)).src);
      props.uploaded(paths);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      input.value = "";
      setBusy(false);
      props.onBusy(false);
    }
  }
  return <div class="field upload-field">
    <label for={id}>{props.label}</label>
    <Input id={id} type="file" accept="image/jpeg,image/png,image/webp" multiple={props.multiple}
      disabled={busy()} onChange={event => void select(event.currentTarget)} />
    <Show when={busy()}><small role="status">Uploading…</small></Show>
    <Show when={error()}><small class="error" role="alert">{error()}</small></Show>
  </div>;
}

export function ImageList(props: {
  images: { src: string; alt: string }[];
  update: (images: { src: string; alt: string }[]) => void;
}) {
  const move = (index: number, by: number) => {
    const images = [...props.images];
    [images[index + by], images[index]] = [images[index], images[index + by]];
    props.update(images);
  };
  return <ol class="image-list">
    <For each={props.images.map((_, index) => index)}>{index =>
      <li>
        <img src={props.images[index].src} alt={props.images[index].alt} />
        <TextField label={`Image ${index + 1} description`} value={props.images[index].alt} required
          update={alt => props.update(props.images.map((item, i) => i === index ? { ...item, alt } : item))} />
        <div class="image-actions">
          <button type="button" aria-label="Move image up" disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
          <button type="button" aria-label="Move image down" disabled={index === props.images.length - 1} onClick={() => move(index, 1)}>↓</button>
          <button type="button" onClick={() => props.update(props.images.filter((_, i) => i !== index))}>Remove</button>
        </div>
      </li>
    }</For>
  </ol>;
}
