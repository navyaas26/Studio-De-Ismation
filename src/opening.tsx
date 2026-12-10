import { createSignal, onSettled } from "solid-js";
import { Logo } from "./brand";

// Centerlines of the Studio mark, in the coordinate space of logo.png.
const strokes = [
  {
    path: "M315 112 V43 Q315 9 281 9 H65 Q31 9 31 43 V219 Q31 253 65 253 H281 Q315 253 315 287 V463 Q315 497 281 497 H65 Q31 497 31 463 V394",
    length: 1469, start: 0, end: .42,
  },
  {
    path: "M281 253 H525 Q559 253 559 219 V43 Q559 9 593 9 H647 Q681 9 681 43 V463 Q681 497 647 497 H431 Q397 497 397 463 V360 Q397 326 431 326 H559",
    length: 1672, start: .29, end: .75,
  },
  {
    path: "M681 219 Q681 253 715 253 H803 V463 Q803 497 837 497 H848 Q875 497 883 469 L954 158 Q960 131 988 131 H1047 Q1074 131 1082 158 L1155 469 Q1162 497 1190 497 H1230",
    length: 1350, start: .59, end: 1,
  },
];

function fraction(value: number, start: number, end: number) {
  return Math.max(0, Math.min(1, (value - start) / (end - start)));
}

export function Opening(props: { ready: boolean; onComplete: () => void }) {
  const [staticMark, setStaticMark] = createSignal(false);
  const [revealed, setRevealed] = createSignal(false);
  let canvas!: HTMLCanvasElement;

  onSettled(() => {
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const context = canvas.getContext("2d");
    if (!context || reducedMotion.matches) {
      setStaticMark(true);
      setRevealed(true);
      return;
    }

    const paths = strokes.map(stroke => ({ ...stroke, line: new Path2D(stroke.path) }));
    context.strokeStyle = context.fillStyle = "#f5f5f5";
    context.lineWidth = 17;
    context.lineJoin = "round";
    const began = performance.now();
    let frame = requestAnimationFrame(function draw(now) {
      if (reducedMotion.matches) {
        setStaticMark(true);
        setRevealed(true);
        return;
      }

      const progress = fraction(now - began, 0, 1480);
      context.clearRect(0, 0, canvas.width, canvas.height);
      for (const { line, length, start, end } of paths) {
        const drawn = fraction(progress, start, end);
        if (drawn === 0) continue;
        context.setLineDash(drawn === 1 ? [] : [length, length]);
        context.lineDashOffset = length * (1 - drawn);
        context.stroke(line);
      }
      const dot = fraction(progress, .69, .82);
      context.beginPath();
      context.arc(803, 199, dot * 21, 0, Math.PI * 2);
      context.fill();

      if (progress < 1) frame = requestAnimationFrame(draw);
      else setRevealed(true);
    });
    return () => cancelAnimationFrame(frame);
  });

  return <div class={["loading", { "loading-out": props.ready && revealed() }]} role="status" aria-label="Loading"
    onAnimationEnd={event => { if (event.target === event.currentTarget) props.onComplete(); }}>
    <div class="loading-emblem" aria-hidden="true">
      <canvas ref={canvas} width={1246} height={510} hidden={staticMark()} />
      <div hidden={!staticMark()}><Logo mark /></div>
    </div>
  </div>;
}
