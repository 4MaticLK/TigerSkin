/* The things of a palace garden: an eight-sided pavilion under a painted dome, a long pool in a stone kerb, and a
   round fountain whose jet plays. All raised a little above the ground, as garden works were, so that a gentle slope
   never floods them. */
import * as THREE from 'three';
import { TAU, rng } from '../../engine/core.js';
import { toMetres } from '../measure.js';
import { mixColor } from '../shapes.js';
import { GOLD, GRAIN, Masonry, archFrame } from './masonry.js';

const STONE = '#e8d6b4';

/* ---------- water ---------- */
// still water: light at the edges, deep in the middle, and a slow glitter laid over it in the shader
export function makeWaterMaterial(palette) {
  const material = new THREE.MeshLambertMaterial({
    color: palette.water || '#3f7a8a',
    emissive: mixColor(palette.waterLight || '#7ab8c0', '#000000', 0.55),
    emissiveIntensity: 0.6,
  });
  material.userData.time = { value: 0 };
  material.onBeforeCompile = shader => {
    shader.uniforms.time = material.userData.time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 waterSpot;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nwaterSpot = (modelMatrix * vec4(position, 1.0)).xz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 waterSpot;\nuniform float time;',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float ripple = sin(waterSpot.x * 2.3 + time * 1.4) * sin(waterSpot.y * 3.1 - time * 1.1);
        totalEmissiveRadiance += vec3(0.55, 0.6, 0.6) * smoothstep(0.82, 0.98, ripple);`,
      );
  };
  return material;
}

/* ---------- the pool ---------- */
export function makePool(prop, palette) {
  const width = toMetres(prop.w);
  const depth = toMetres(prop.h);
  const kerb = 1.0; // the stone border, as wide as the painted map shows it
  const masonry = new Masonry(rng(prop.x), false);
  const stone = palette.wall || STONE;
  const sides = [
    { x: -kerb, z: -kerb, w: width + kerb * 2, d: kerb },
    { x: -kerb, z: depth, w: width + kerb * 2, d: kerb },
    { x: -kerb, z: 0, w: kerb, d: depth },
    { x: width, z: 0, w: kerb, d: depth },
  ];
  for (const side of sides) masonry.addBlock({ ...side, h: 0.55 }, stone, GRAIN.blocks);
  const pool = masonry.build();
  const water = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), makeWaterMaterial(palette));
  water.rotation.x = -Math.PI / 2;
  water.position.set(width / 2, 0.38, depth / 2);
  pool.add(water);
  pool.userData.update = time => {
    water.material.userData.time.value = time;
  };
  return pool;
}

/* ---------- the fountain ---------- */
export function makeFountain(prop, palette) {
  const masonry = new Masonry(rng(prop.x), false);
  const stone = palette.wall || STONE;
  masonry.add({
    shape: new THREE.CylinderGeometry(3.8, 3.9, 0.7 + 1.5, 24),
    color: stone,
    at: [0, (0.7 - 1.5) / 2, 0],
    grain: GRAIN.blocks,
  });
  masonry.add({
    shape: new THREE.TorusGeometry(3.75, 0.14, 6, 32),
    color: palette.trimCol || GOLD,
    at: [0, 0.7, 0],
    turn: [Math.PI / 2, 0, 0],
  });
  masonry.add({
    shape: new THREE.CylinderGeometry(0.45, 0.7, 1.6, 10),
    color: stone,
    at: [0, 1.2, 0],
  });
  masonry.add({
    shape: new THREE.CylinderGeometry(1.3, 0.35, 0.45, 16),
    color: stone,
    at: [0, 2.1, 0],
  });
  masonry.add({
    shape: new THREE.CylinderGeometry(0.25, 0.35, 0.6, 10),
    color: stone,
    at: [0, 2.55, 0],
  });
  const fountain = masonry.build();
  const pond = new THREE.Mesh(new THREE.CircleGeometry(3.3, 32), makeWaterMaterial(palette));
  pond.rotation.x = -Math.PI / 2;
  pond.position.y = 0.6;
  fountain.add(pond);
  const spray = new THREE.MeshBasicMaterial({
    color: '#e8f4f4',
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 1.6, 8, 1, true), spray);
  jet.position.y = 3.6;
  fountain.add(jet);
  // water falling from the bowl's lip back into the pond
  const fall = new THREE.Mesh(
    new THREE.CylinderGeometry(1.32, 1.55, 1.6, 20, 1, true),
    spray.clone(),
  );
  fall.material.opacity = 0.3;
  fall.position.y = 1.4;
  fountain.add(fall);
  let sprayIn = 0;
  fountain.userData.update = (time, dt, puffs) => {
    pond.material.userData.time.value = time;
    jet.scale.y = 1 + Math.sin(time * 9) * 0.06 + Math.sin(time * 23) * 0.03;
    fall.material.opacity = 0.26 + Math.sin(time * 7) * 0.05;
    sprayIn -= dt;
    if (sprayIn > 0 || !puffs) return;
    sprayIn = 0.3;
    const { x, y, z } = fountain.position;
    puffs.add({
      at: [x, y + 4.3, z],
      speed: [(Math.random() - 0.5) * 0.8, 0.4, (Math.random() - 0.5) * 0.8],
      life: 1.2,
      size: 0.35,
      growth: 0.5,
      color: '#ffffff',
      strength: 0.22,
    });
  };
  return fountain;
}

/* ---------- the pavilion ---------- */
// eight slender columns with pointed arches between them on a raised floor, a carpet and cushions inside, a dome over
export function makePavilion(prop, palette) {
  const masonry = new Masonry(rng(prop.x), palette.mood === 'night');
  const stone = palette.wall || STONE;
  const trim = palette.trimCol || GOLD;
  const domeColor = prop.col || '#c86a6a';
  const radius = 5.2;
  const height = 3.6;
  const eighth = TAU / 8;
  masonry.add({
    shape: new THREE.CylinderGeometry(5.8, 6.0, 0.6 + 1.5, 8),
    color: stone,
    at: [0, (0.6 - 1.5) / 2, 0],
    turn: [0, eighth / 2, 0],
    grain: GRAIN.blocks,
  });
  const edge = 2 * radius * Math.sin(eighth / 2); // the width of one side
  for (let i = 0; i < 8; i++) {
    const angle = i * eighth;
    masonry.add({
      shape: new THREE.CylinderGeometry(0.2, 0.24, height, 8),
      color: stone,
      at: [Math.cos(angle) * radius, 0.6 + height / 2, Math.sin(angle) * radius],
    });
    const middle = angle + eighth / 2;
    const across = radius * Math.cos(eighth / 2);
    masonry.add({
      shape: archFrame(edge - 0.5, height - 0.4, 0.25, 0.25),
      color: trim,
      at: [Math.cos(middle) * across, 0.6, Math.sin(middle) * across],
      turn: [0, Math.PI / 2 - middle, 0],
    });
  }
  masonry.add({
    shape: new THREE.CylinderGeometry(radius + 0.45, radius + 0.35, 0.7, 8),
    color: stone,
    at: [0, 0.6 + height + 0.35, 0],
    turn: [0, eighth / 2, 0],
  });
  masonry.add({
    shape: new THREE.CylinderGeometry(4.6, 4.6, 0.4, 32),
    color: '#8e2b22',
    at: [0, 0.62, 0],
  });
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * TAU + 0.4;
    masonry.add({
      shape: new THREE.SphereGeometry(0.5, 8, 6),
      color: i % 2 ? GOLD : '#2f6a6a',
      at: [Math.cos(angle) * 3.4, 1.05, Math.sin(angle) * 3.4],
      size: [1, 0.5, 1],
    });
  }
  masonry.addDome(0, 0, 0.6 + height + 0.7, 4.4, {
    wall: stone,
    dome: domeColor,
    band: trim,
    drum: 0.12,
  });
  const pavilion = masonry.build();
  pavilion.rotation.y = eighth / 2;
  return pavilion;
}

export const GARDEN_PROPS = { pool: makePool, fountain: makeFountain, pavilion: makePavilion };
