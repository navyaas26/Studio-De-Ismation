/// <reference types="vite/client" />
declare module "~icons/*" {
  import type { Component } from "solid-js";
  import type { JSX } from "@solidjs/web";
  const Icon: Component<JSX.SvgSVGAttributes<SVGSVGElement>>;
  export default Icon;
}
