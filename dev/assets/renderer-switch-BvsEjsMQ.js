const RENDERER_CHOICES = [
  { id: "auto", label: "Automatic (WebGPU, else WebGL 2)" },
  { id: "webgl2", label: "WebGL 2 backend (forced)" }
];
function parseRendererFlags(search = "") {
  return { forceWebGL: ["1", "true"].includes(new URLSearchParams(search).get("forceWebGL")) };
}
const rendererChoice = (flags) => flags.forceWebGL ? "webgl2" : "auto";
function searchForChoice(search, choice) {
  const params = new URLSearchParams(search);
  params.delete("renderer");
  params.delete("forceWebGL");
  if (choice === "webgl2") params.set("forceWebGL", "1");
  const text = params.toString();
  return text ? `?${text}` : "";
}
export {
  RENDERER_CHOICES,
  parseRendererFlags,
  rendererChoice,
  searchForChoice
};
