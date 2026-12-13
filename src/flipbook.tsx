import { createEffect, createMemo, createSignal, For, onCleanup, Show } from "solid-js";

export type BookImage = { src: string; alt: string };
type Photo = BookImage & { ratio: number };
type Placement = { photo: Photo; left: number; top: number; width: number; height: number };
type Layout = { width: number; placements: Placement[] };
type Spread = { row: Layout; compact?: Layout };

const ratioBySource = new Map<string, Promise<number>>();
const photoGap = 0.045;

function readRatio(src: string) {
  const cached = ratioBySource.get(src);
  if (cached) return cached;
  const ratio = new Promise<number>(resolve => {
    const image = new Image();
    image.onload = () => resolve(image.naturalHeight ? image.naturalWidth / image.naturalHeight : 0);
    image.onerror = () => {
      ratioBySource.delete(src);
      resolve(0);
    };
    image.src = src;
  });
  ratioBySource.set(src, ratio);
  return ratio;
}

function layoutSpread(photos: Photo[]): Spread {
  // Each composition is measured in units of the tallest photograph.
  const heights = photos.length === 3 ? [0.86, 1, 0.79] : [1, 1];
  const tops = photos.length === 3 ? [0.09, 0, 0.21] : [0, 0];
  let left = 0;
  const placements = photos.map((photo, index) => {
    const height = heights[index];
    const width = height * photo.ratio;
    const placement = { photo, left, top: tops[index], width, height };
    left += width + photoGap;
    return placement;
  });
  const width = photos.length === 2 ? 2 * Math.max(...photos.map(photo => photo.ratio)) + photoGap : left - photoGap;
  const row = { width, placements };
  if (photos.length !== 3) return { row };

  const [lead, upper, lower] = photos;
  const upperTop = 0.08;
  const columnLeft = lead.ratio + photoGap;
  const columnWidth = (1 - upperTop - photoGap) / (1 / upper.ratio + 1 / lower.ratio);
  const upperHeight = columnWidth / upper.ratio;
  return {
    row,
    compact: {
      width: columnLeft + columnWidth,
      placements: [
        { photo: lead, left: 0, top: 0, width: lead.ratio, height: 1 },
        { photo: upper, left: columnLeft, top: upperTop, width: columnWidth, height: upperHeight },
        { photo: lower, left: columnLeft, top: upperTop + upperHeight + photoGap, width: columnWidth, height: columnWidth / lower.ratio }
      ]
    }
  };
}

function arrangeSpreads(photos: Photo[]) {
  const spreads: Spread[] = [];
  let portraits: Photo[] = [];

  function placePortraits() {
    for (let start = 0; start < portraits.length;) {
      const remaining = portraits.length - start;
      // Four portraits make two pairs and leave each spread with company.
      const count = remaining === 4 ? 2 : Math.min(3, remaining);
      spreads.push(layoutSpread(portraits.slice(start, start + count)));
      start += count;
    }
    portraits = [];
  }

  for (const photo of photos) {
    if (photo.ratio <= 1) {
      portraits.push(photo);
    } else {
      placePortraits();
      spreads.push(layoutSpread([photo]));
    }
  }
  placePortraits();
  return spreads;
}

export function Flipbook(props: { images: BookImage[] }) {
  const narrow = matchMedia("(max-width: 540px)");
  const [compact, setCompact] = createSignal(narrow.matches);
  const [spreads, setSpreads] = createSignal<Spread[]>();
  const [page, setPage] = createSignal(0);
  const count = () => spreads()?.length ?? 0;
  const layoutFor = (spread: Spread) => compact() && spread.compact ? spread.compact : spread.row;
  const canvasSize = createMemo(() => {
    const ratios = spreads()?.map(spread => layoutFor(spread).width);
    if (!ratios?.length) return;
    return { "--book-widest": Math.max(...ratios), "--book-narrowest": Math.min(...ratios) };
  });

  createEffect(() => props.images, images => {
    setPage(0);
    setSpreads(undefined);
    let active = true;
    void Promise.all(images.map(async image => ({ ...image, ratio: await readRatio(image.src) }))).then(photos => {
      if (active) setSpreads(arrangeSpreads(photos.filter(photo => photo.ratio > 0)));
    });
    return () => { active = false; };
  });

  const respond = (event: MediaQueryListEvent) => setCompact(event.matches);
  narrow.addEventListener("change", respond);
  onCleanup(() => narrow.removeEventListener("change", respond));

  function turn(by: 1 | -1) {
    if (count() > 1) setPage(current => Math.max(0, Math.min(count() - 1, current + by)));
  }

  return <Show when={props.images.length > 0}>
    <section class="book" aria-label="Project image flipbook" aria-busy={spreads() ? "false" : "true"} onKeyDown={event => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        turn(event.key === "ArrowRight" ? 1 : -1);
      }
    }}>
      <div class="book-stage" style={canvasSize()}>
        <Show when={!count()}>
          <p class="book-loading" role="status">{spreads() ? "Project photographs are unavailable." : "Loading photos…"}</p>
        </Show>
        <For each={spreads()}>{(spread, index) => {
          const flipped = () => index() < page();
          const layout = () => layoutFor(spread);
          return <Show when={Math.abs(index() - page()) <= 2}>
            <div class={["book-layer", { "book-flipped": flipped() }]}
              aria-hidden={index() === page() ? undefined : "true"}
              style={{ "z-index": flipped() ? index() + 1 : count() * 2 - index() }}>
              <div class="book-frame book-paper">
                <div class="book-photos" data-photos={layout().placements.length} style={{ "--book-ratio": layout().width }}>
                  <For each={layout().placements}>{({ photo, left, top, width, height }) =>
                    <img src={photo.src} alt={photo.alt} draggable={false} style={{
                      "--photo-left": left,
                      "--photo-top": top,
                      "--photo-width": width,
                      "--photo-height": height
                    }} />
                  }</For>
                </div>
              </div>
            </div>
          </Show>;
        }}</For>
        <Show when={count() > 1}>
          <div class="book-frame book-edges">
            <button class="book-edge previous" type="button" aria-label="Previous image pages" disabled={page() === 0}
              onClick={() => turn(-1)}><span aria-hidden="true">‹</span></button>
            <button class="book-edge next" type="button" aria-label="Next image pages" disabled={page() + 1 >= count()}
              onClick={() => turn(1)}><span aria-hidden="true">›</span></button>
          </div>
        </Show>
      </div>
      <Show when={count() > 1}>
        <p class="book-instruction">Use the arrows to turn the page</p>
        <div class="book-controls">
          <button type="button" disabled={page() === 0} onClick={() => turn(-1)}>Prev</button>
          <span aria-live="polite">{page() + 1} / {count()}</span>
          <button type="button" disabled={page() + 1 >= count()} onClick={() => turn(1)}>Next</button>
        </div>
      </Show>
    </section>
  </Show>;
}
