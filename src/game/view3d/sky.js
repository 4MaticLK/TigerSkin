/* Sky, sun or moon, stars, haze and the mountains on the horizon. The looks to choose from are in skies.js. */
import * as THREE from 'three';
import { makeRidge } from './mountains.js';
import { NOISE_SHADER } from './noise.js';
import { SKIES } from './skies.js';
import { GraphicsQuality } from './graphicsQuality.js';

const SHADOW_PICTURE = 2048;
// metres: when the hero has moved further than this since the shadows were drawn, they would be seen to trail him
const SHADOW_LAG = 0.08;

export class Sky {
  /* name         one of SKIES
     shadowReach  shadows are drawn this many metres around the point given to follow()
     sunTurn      which way the sun stands, when it should not be where the sky's own entry has it */
  constructor(scene, name, { shadowReach = 46, sunTurn } = {}) {
    const colors = { ...(SKIES[name] || SKIES.dawn) };
    if (sunTurn !== undefined) colors.sunTurn = sunTurn;
    this.colors = colors;
    this.shadowReach = shadowReach;
    this.shadowsAt = new THREE.Vector3(Infinity, 0, 0); // the point given to follow() when shadows were last drawn
    this.wereShadowsDrawn = false; // in the frame before this one
    this.group = new THREE.Group();
    this.sunDirection = new THREE.Vector3(
      Math.cos(colors.sunTurn) * Math.cos(colors.sunHeight),
      Math.sin(colors.sunHeight),
      Math.sin(colors.sunTurn) * Math.cos(colors.sunHeight),
    );
    scene.fog = new THREE.Fog(colors.haze, ...colors.fog);
    // for the water (water.js): where the sun glitters, and how much light there is to be thrown back
    scene.userData.sunDirection = this.sunDirection;
    scene.userData.waterLight = new THREE.Color(colors.water || '#ffffff');
    this.dome = this.makeDome();
    this.group.add(this.dome);
    this.sea = { value: new THREE.Vector3() }; // points out to sea, where there are no mountains
    this.ridges = colors.ridges.map(ridge => makeRidge(ridge, colors.haze, this.sea));
    this.group.add(...this.ridges);
    this.sun = this.makeSun();
    this.group.add(this.sun, this.sun.target);
    const skyStrength = colors.skyStrength;
    this.group.add(new THREE.HemisphereLight(colors.skylight, colors.groundlight, skyStrength));
  }

  /* Fit the sky to the land under it: its own clouds, and no mountains where the sea reaches the horizon. */
  meet(land) {
    const seed = land.seed;
    this.dome.material.uniforms.cloudAt.value.set((seed * 7.31) % 97, (seed * 3.17) % 89);
    const directions = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };
    if (!land.seas.length) return;
    const [x, z] = directions[land.seas[0].side];
    this.sea.value.set(x, 0, z);
  }

  // for a set with a painted view (panorama in sets/views.js), which hangs in front of the sky but has no depth
  drawFirst() {
    this.dome.renderOrder = -10;
  }

  makeSun() {
    const sun = new THREE.DirectionalLight(this.colors.sunlight, this.colors.sunStrength);
    sun.castShadow = true;
    sun.shadow.autoUpdate = false; // refreshShadows says when
    const shadowPicture = GraphicsQuality.shadowPicture(SHADOW_PICTURE);
    sun.shadow.mapSize.set(shadowPicture, shadowPicture);
    const view = sun.shadow.camera;
    view.left = -this.shadowReach;
    view.right = this.shadowReach;
    view.top = this.shadowReach;
    view.bottom = -this.shadowReach;
    view.near = 1;
    view.far = 220;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.04;
    return sun;
  }

  // the sun lights the whole land, but its shadows are only drawn around one point
  follow(point, cameraPosition) {
    // moving in whole steps of the shadow picture keeps the shadows' edges from shimmering
    const step = (this.shadowReach * 2) / GraphicsQuality.shadowPicture(SHADOW_PICTURE);
    const x = Math.round(point.x / step) * step;
    const z = Math.round(point.z / step) * step;
    this.sun.target.position.set(x, point.y, z);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDirection, 110);
    this.dome.position.copy(cameraPosition);
    this.refreshShadows(point);
  }

  /* Drawing the shadows is dear, as every tree near the hero is drawn once more for them. So they are drawn in every
     second frame only, unless the hero moves fast (a trot or a gallop): then in every frame. */
  refreshShadows(point) {
    const isMovingFast = point.distanceTo(this.shadowsAt) > SHADOW_LAG;
    const areDue = isMovingFast || !this.wereShadowsDrawn;
    this.wereShadowsDrawn = areDue;
    if (!areDue) return;
    this.shadowsAt.copy(point);
    this.sun.shadow.needsUpdate = true;
  }

  // everyone was put in a new place: do not show the old shadows even for one frame
  forgetShadows() {
    this.shadowsAt.set(Infinity, 0, 0);
  }

  makeDome() {
    const colors = this.colors;
    const material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        top: { value: new THREE.Color(colors.top) },
        middle: { value: new THREE.Color(colors.middle) },
        horizon: { value: new THREE.Color(colors.horizon) },
        cloud: { value: new THREE.Color(colors.cloud) },
        cloudShade: { value: new THREE.Color(colors.cloudShade) },
        sunColor: { value: new THREE.Color(colors.sun) },
        sunDirection: { value: this.sunDirection },
        sunSize: { value: colors.sunSize },
        cloudCover: { value: colors.clouds },
        cloudShape: { value: new THREE.Vector4(...(colors.cloudShape || [1, 2, 0.6, 0.3])) },
        cloudAt: { value: new THREE.Vector2(13, 7) }, // which part of the endless cloud pattern is overhead
        bank: { value: colors.bank || 0 },
        starlight: { value: colors.stars },
        time: { value: 0 },
      },
      vertexShader: `
        varying vec3 direction;
        void main() {
          direction = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_Position.z = gl_Position.w; // as far away as can be, behind everything else
        }`,
      fragmentShader: `
        uniform vec3 top;
        uniform vec3 middle;
        uniform vec3 horizon;
        uniform vec3 cloud;
        uniform vec3 cloudShade;
        uniform vec3 sunColor;
        uniform vec3 sunDirection;
        uniform float sunSize;
        uniform float cloudCover;
        uniform vec4 cloudShape; // size, how long drawn out, how curled, which way they lie (radians)
        uniform vec2 cloudAt;
        uniform float bank;
        uniform float starlight;
        uniform float time;
        varying vec3 direction;
        ${NOISE_SHADER}
        // each layer is turned against the last, so the squares the noise is made of do not show
        float layered(vec2 point) {
          mat2 turn = mat2(1.6, 1.2, -1.2, 1.6);
          float total = 0.0;
          float strength = 0.5;
          for (int i = 0; i < 5; i++) {
            total += smoothRandom(point) * strength;
            point = turn * point + 7.3;
            strength *= 0.5;
          }
          return total;
        }
        // one star in some of the squares of a grid laid over the sky, each twinkling in its own time
        float starsAt(vec3 look) {
          vec2 grid = vec2(atan(look.z, look.x) * 70.0, look.y * 90.0);
          vec2 square = floor(grid);
          float pick = fract(sin(dot(square, vec2(12.9898, 78.233))) * 43758.5453);
          if (pick < 0.86) return 0.0;
          vec2 spot = vec2(fract(pick * 91.7), fract(pick * 57.3)) * 0.6 + 0.2;
          float size = 0.05 + 0.11 * fract(pick * 33.1);
          float twinkle = 0.75 + 0.25 * sin(time * (1.0 + pick * 2.0) + pick * 60.0);
          return smoothstep(size, size * 0.3, distance(fract(grid), spot)) * twinkle;
        }
        void main() {
          vec3 look = normalize(direction);
          float height = max(look.y, 0.0);
          vec3 color = mix(horizon, middle, smoothstep(0.0, 0.2, height));
          color = mix(color, top, smoothstep(0.14, 0.65, height));
          color += vec3(1.0, 0.97, 0.88) * starsAt(look) * starlight * smoothstep(0.02, 0.3, look.y);
          float towardSun = max(dot(look, sunDirection), 0.0);
          color += sunColor * (pow(towardSun, 9.0) * 0.28 + pow(towardSun, 90.0) * 0.35) * (1.0 - starlight * 0.75);
          float rim = 0.0012 * sunSize * sunSize;
          vec3 disc = mix(sunColor, vec3(1.0, 0.97, 0.88), 0.6);
          color = mix(color, disc, smoothstep(1.0 - rim * 1.25, 1.0 - rim * 0.75, towardSun));
          // piled clouds standing on the horizon, their rounded heads in the light
          vec2 around = normalize(look.xz) * 3.0 + cloudAt;
          float swell = smoothRandom(around * 1.3) * 0.7 + smoothRandom(around * 3.1) * 0.3;
          float heads = abs(smoothRandom(around * 6.0) * 2.0 - 1.0) * 0.6 + abs(smoothRandom(around * 13.0) * 2.0 - 1.0) * 0.3;
          float headTop = bank * (max(0.0, swell - 0.35) * 0.3 + heads * 0.07 * smoothstep(0.3, 0.6, swell));
          float inBank = smoothstep(0.0, 0.01, headTop - look.y) * step(0.001, bank);
          float rounds = smoothRandom(around * 8.0 + look.y * 30.0) - 0.5;
          float nearHead = smoothstep(0.085, 0.01, headTop - look.y + rounds * 0.07);
          vec3 bankColor = mix(mix(horizon, cloudShade, 0.55), cloud, nearHead);
          color = mix(color, mix(horizon, bankColor, smoothstep(0.0, 0.09, look.y)), inBank * 0.9);
          // brushed clouds, flat as if painted on a ceiling
          vec2 ceiling = look.xz / (look.y + 0.22);
          float lie = cloudShape.w;
          ceiling = mat2(cos(lie), sin(lie), -sin(lie), cos(lie)) * ceiling;
          ceiling = ceiling * cloudShape.x + cloudAt;
          ceiling += (vec2(layered(ceiling * 1.3), layered(ceiling * 1.3 + 31.0)) - 0.5) * cloudShape.z * 2.0;
          float amount = layered(vec2(ceiling.x * 0.6 + time * 0.006, ceiling.y * 0.6 * cloudShape.y));
          float edge = 0.7 - cloudCover * 0.44; // the noise must pass this before there is cloud
          float body = smoothstep(edge, edge + 0.18, amount) * smoothstep(0.02, 0.16, look.y);
          float lit = smoothstep(edge + 0.02, edge + 0.2, amount);
          color = mix(color, mix(cloudShade, cloud, lit), body * 0.7);
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 20), material);
    dome.frustumCulled = false;
    // drawn after everything solid, so its costly clouds are only worked out where the sky is really seen (but see
    // drawFirst)
    dome.renderOrder = 10;
    return dome;
  }

  centreOn(x, z) {
    for (const ridge of this.ridges) ridge.position.set(x, 0, z);
  }

  update(time) {
    this.dome.material.uniforms.time.value = time;
  }
}
