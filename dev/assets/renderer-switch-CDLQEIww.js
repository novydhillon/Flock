const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./three.webgpu-C4SqT4oq.js","./SkeletonUtils-DQeVXa2r.js","./flock-node-materials-DY368pcs.js","./main-B3n4L5so.js","./index-CDNuPgir.js","./index-Dc98lgwP.css","./model-assets-3GkJquHb.js","./main-Ih64TXn_.css"])))=>i.map(i=>d[i]);
import { _ as __vitePreload } from "./index-CDNuPgir.js";
const RENDERER_CHOICES = [
  { id: "webgl", label: "WebGL 2 (current)" },
  { id: "webgpu", label: "WebGPU (experimental)" },
  { id: "webgpu-webgl2", label: "WebGPU renderer, WebGL 2 backend" }
];
function parseRendererFlags(search = "") {
  const params = new URLSearchParams(search);
  const webgpu = params.get("renderer") === "webgpu";
  return { webgpu, forceWebGL: webgpu && ["1", "true"].includes(params.get("forceWebGL")) };
}
function rendererChoice(flags) {
  if (!flags.webgpu) return "webgl";
  return flags.forceWebGL ? "webgpu-webgl2" : "webgpu";
}
function searchForChoice(search, choice) {
  const params = new URLSearchParams(search);
  params.delete("renderer");
  params.delete("forceWebGL");
  if (choice === "webgpu" || choice === "webgpu-webgl2") params.set("renderer", "webgpu");
  if (choice === "webgpu-webgl2") params.set("forceWebGL", "1");
  const text = params.toString();
  return text ? `?${text}` : "";
}
async function createExperimentalRenderer(canvas, flags, importWebGPU = () => __vitePreload(() => import("./three.webgpu-C4SqT4oq.js").then((n) => n.Y), true ? __vite__mapDeps([0,1]) : void 0, import.meta.url), importNodeMaterials = () => __vitePreload(() => import("./flock-node-materials-DY368pcs.js"), true ? __vite__mapDeps([2,0,1,3,4,5,6,7]) : void 0, import.meta.url)) {
  const { WebGPURenderer } = await importWebGPU();
  const renderer = new WebGPURenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
    forceWebGL: flags.forceWebGL
  });
  await renderer.init();
  (await importNodeMaterials()).installFlockNodeMaterials(renderer);
  return { renderer, backend: renderer.backend?.isWebGPUBackend ? "WebGPU" : "WebGL 2 (WebGPU renderer)" };
}
export {
  RENDERER_CHOICES,
  createExperimentalRenderer,
  parseRendererFlags,
  rendererChoice,
  searchForChoice
};
