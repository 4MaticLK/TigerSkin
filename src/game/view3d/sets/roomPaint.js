/* The paint of the walls, wood and stone of a room: stepped light like everything else, with uneven brushwork in the
   colour, and darker toward the ceiling, where the lamps do not reach. */
import * as THREE from 'three';
import { NOISE_SHADER } from '../noise.js';
import { LIGHT_STEPS, bake, inkMaterial } from '../shapes.js';

/* map               a picture from patterns.js, or null when the shape carries its own colours
   darkFrom, darkTo  metres above the floor between which it grows darker
   dark              how bright it still is up there, 0 to 1 */
export function roomMaterial({ map = null, darkFrom = 2.6, darkTo = 8, dark = 0.5, ...rest } = {}) {
  const material = new THREE.MeshToonMaterial({
    map,
    vertexColors: !map,
    gradientMap: LIGHT_STEPS,
    ...rest,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.darkness = { value: new THREE.Vector3(darkFrom, darkTo, dark) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 roomPlace;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nroomPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 darkness;
        varying vec3 roomPlace;
        ${NOISE_SHADER}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // long strokes one way and broad blots the other, like a wall painted by hand
        vec2 alongWall = vec2(roomPlace.x + roomPlace.z, roomPlace.y + roomPlace.z * 0.37);
        float strokes = smoothRandom(alongWall * vec2(1.6, 7.0)) * 0.6;
        strokes += smoothRandom(alongWall * vec2(9.0, 2.2)) * 0.4;
        float blots = smoothRandom(alongWall * 0.7 + 9.0);
        diffuseColor.rgb *= 0.82 + strokes * 0.18 + blots * 0.16;
        float upThere = smoothstep(darkness.x, darkness.y, roomPlace.y);
        diffuseColor.rgb *= mix(1.0, darkness.z, upThere);`,
      );
  };
  material.customProgramCacheKey = () => 'roomPaint';
  return material;
}

// the built parts of a room (see bake in shapes.js) as one mesh with its ink outline; paint: see roomMaterial
export function roomMesh(parts, paint) {
  const geometry = bake(parts);
  const mesh = new THREE.Mesh(geometry, roomMaterial(paint));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.add(new THREE.Mesh(geometry, inkMaterial));
  return mesh;
}

/* A wall covered with a pattern: shape is an archedWall (arches.js), whose picture coordinates are metres, and the
   pattern repeats every `every` metres. */
export function patternedWall(shape, map, every, paint) {
  map.repeat.set(1 / every, 1 / every);
  const mesh = new THREE.Mesh(shape, roomMaterial({ map, ...paint }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
