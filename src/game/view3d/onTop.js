/* Marks painted on the ground of a 3D region (pools of lamp light, the guards' sight) lie under the grass and the
   bumps of the ground. This material change draws them as if they were a little nearer to the camera than they are,
   so they show over grass blades and small bumps, but still go behind people, tents and walls, which stand taller
   than that. pull is in metres. */
export function drawOverGrass(material, pull) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec4 nearer = mvPosition;
      nearer.xyz *= max(0.0, 1.0 - ${pull.toFixed(2)} / max(length(mvPosition.xyz), 0.01));
      gl_Position = projectionMatrix * nearer;`,
    );
  };
  // three.js shares one compiled program between materials whose change reads the same; the pull makes it differ
  material.customProgramCacheKey = () => `drawOverGrass${pull}`;
  return material;
}
