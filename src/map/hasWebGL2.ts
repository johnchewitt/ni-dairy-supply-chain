/** The map library needs WebGL 2. Without it the view never reports ready or failed, so check first. */
export function hasWebGL2() {
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return Boolean(gl);
}
