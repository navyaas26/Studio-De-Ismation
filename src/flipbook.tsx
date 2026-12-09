import { createSignal, For, onCleanup, Show } from "solid-js";

export type BookImage = { src: string; alt: string };

function PageFace(props: { image?: BookImage; back?: boolean; visible: boolean }) {
  return <div class={["book-page", { "book-back": props.back }]}
    aria-hidden={props.visible && props.image ? undefined : "true"}>
    <Show when={props.image}>{image => <img src={image().src} alt={image().alt} draggable={false} />}</Show>
  </div>;
}

export function Flipbook(props: { images: BookImage[] }) {
  const narrow = matchMedia("(max-width: 700px)");
  const [mobile, setMobile] = createSignal(narrow.matches);
  const [page, setPage] = createSignal(0);
  const single = () => mobile() || props.images.length <= 1;
  const step = () => single() ? 1 : 2;
  const count = () => Math.ceil(props.images.length / step());
  const sheets = () => Array.from({ length: Math.max(0, count() - 1) }, (_, index) => index);
  const canBack = () => page() > 0;
  const canNext = () => page() + 1 < count();

  function respond() {
    const firstImage = page() * step();
    setMobile(narrow.matches);
    // Use the new breakpoint directly while Solid commits the signal update.
    setPage(narrow.matches ? firstImage : Math.floor(firstImage / 2));
  }

  narrow.addEventListener("change", respond);
  onCleanup(() => narrow.removeEventListener("change", respond));

  function turn(by: 1 | -1) {
    setPage(current => Math.max(0, Math.min(count() - 1, current + by)));
  }

  return <Show when={props.images.length > 0}>
    <section class="book" aria-label="Project image flipbook" onKeyDown={event => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        turn(event.key === "ArrowRight" ? 1 : -1);
      }
    }}>
      <div class={["book-stage", { "book-single": single() }]}>
        <Show when={!single()}>
          <div class="book-base book-left">
            <PageFace image={props.images[0]} visible={page() === 0} />
          </div>
        </Show>
        <div class="book-base book-right">
          <PageFace image={props.images[(count() - 1) * step() + (single() ? 0 : 1)]}
            visible={page() === count() - 1} />
        </div>
        <For each={sheets()}>{index => {
          const flipped = () => index < page();
          const frontIndex = () => index * step() + (single() ? 0 : 1);
          return <Show when={Math.abs(index - page()) <= 2}>
            <div class={["book-sheet", { "book-flipped": flipped() }]} style={{
              "z-index": flipped() ? index + 1 : count() * 2 - index
            }}>
              <PageFace image={props.images[frontIndex()]} visible={page() === index} />
              <Show when={!single()}>
                <PageFace back image={props.images[frontIndex() + 1]} visible={page() === index + 1} />
              </Show>
            </div>
          </Show>;
        }}</For>
        <button class="book-edge previous" type="button" aria-label="Previous image pages" disabled={!canBack()}
          onClick={() => turn(-1)}>‹</button>
        <button class="book-edge next" type="button" aria-label="Next image pages" disabled={!canNext()}
          onClick={() => turn(1)}>›</button>
      </div>
      <Show when={count() > 1}>
        <p class="book-instruction">{single() ? "Tap the edges to turn the page" : "Click the pages to flip"}</p>
        <div class="book-controls">
          <button type="button" disabled={!canBack()} onClick={() => turn(-1)}>Prev</button>
          <span aria-live="polite">{page() + 1} / {count()}</span>
          <button type="button" disabled={!canNext()} onClick={() => turn(1)}>Next</button>
        </div>
      </Show>
    </section>
  </Show>;
}
