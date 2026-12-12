/* Sheets of cloth for figures: skirts, capes, veils and long hair. Each is worked out from a function of two shares:
   down (0 at the top edge, 1 at the hem) and across (0 to 1, from one side edge to the other, or all the way round).
   The function returns the place of that point of the cloth, [x, y, z] in metres. */
import * as THREE from 'three';

function gridGeometry(points, rows, columns) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  const triangles = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const here = row * (columns + 1) + column;
      const below = here + columns + 1;
      triangles.push(here, here + 1, below, here + 1, below + 1, below);
    }
  }
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return geometry;
}

// the two side edges of a sheet that goes all the way round meet: give them the same direction, or a seam shows
function hideSeam(geometry, rows, columns) {
  const normals = geometry.attributes.normal;
  const first = new THREE.Vector3();
  const last = new THREE.Vector3();
  for (let row = 0; row <= rows; row++) {
    const start = row * (columns + 1);
    first.fromBufferAttribute(normals, start);
    last.fromBufferAttribute(normals, start + columns);
    first.add(last).normalize();
    normals.setXYZ(start, first.x, first.y, first.z);
    normals.setXYZ(start + columns, first.x, first.y, first.z);
  }
}

// a tube of cloth all the way round; `across` runs so that its outside faces out when it turns from +x toward +z
export function roundSheet(placeAt, rows, columns) {
  const points = [];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      points.push(placeAt(row / rows, column / columns));
    }
  }
  const geometry = gridGeometry(points, rows, columns);
  hideSeam(geometry, rows, columns);
  return geometry;
}

/* A sheet with two sides and a thin edge, so that the ink outline can run around it. `thickness` is in metres; the
   lining lies that far inside. */
export function flatSheet(placeAt, rows, columns, thickness = 0.008) {
  const outer = [];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      outer.push(placeAt(row / rows, column / columns));
    }
  }
  const geometry = gridGeometry(outer, rows, columns);
  const normals = geometry.attributes.normal;
  const inner = outer.map(([x, y, z], i) => [
    x - normals.getX(i) * thickness,
    y - normals.getY(i) * thickness,
    z - normals.getZ(i) * thickness,
  ]);
  const count = outer.length;
  const triangles = [...geometry.index.array];
  for (let i = 0; i < geometry.index.count; i += 3) {
    const [one, two, three] = geometry.index.array.slice(i, i + 3);
    triangles.push(one + count, three + count, two + count);
  }
  const closeEdge = (from, to) => {
    triangles.push(from, to, from + count, to, to + count, from + count);
  };
  for (let row = 0; row < rows; row++) {
    const left = row * (columns + 1);
    closeEdge(left, left + columns + 1);
    closeEdge(left + columns * 2 + 1, left + columns);
  }
  const hem = rows * (columns + 1);
  for (let column = 0; column < columns; column++) {
    closeEdge(hem + column, hem + column + 1);
    closeEdge(column + 1, column);
  }
  const sheet = new THREE.BufferGeometry();
  sheet.setAttribute('position', new THREE.Float32BufferAttribute([...outer, ...inner].flat(), 3));
  sheet.setIndex(triangles);
  sheet.computeVertexNormals();
  return sheet;
}

// the numbers of a table at a share (0 to 1) from its first row to its last, passing smoothly through every row
function rowAt(table, share) {
  const place = share * (table.length - 1);
  const i = Math.min(table.length - 2, Math.floor(place));
  const t = place - i;
  const before = table[Math.max(0, i - 1)];
  const next = table[i + 1];
  const after = table[Math.min(table.length - 1, i + 2)];
  return table[i].map((value, k) => {
    const rise = (next[k] - before[k]) / 2;
    const nextRise = (after[k] - value) / 2;
    const bend = 3 * (next[k] - value) - 2 * rise - nextRise;
    const turn = 2 * (value - next[k]) + rise + nextRise;
    return value + t * (rise + t * (bend + t * turn));
  });
}

/* A body or a limb of a beast: a tube along a line in the x-y plane. Each row of the table is a cut across it: [x, y,
   half height, half width]. side moves the whole tube sideways. */
export function tubeSheet(table, rows, columns, side = 0) {
  const placeAt = (down, across) => {
    const [x, y, high, wide] = rowAt(table, down);
    const [nextX, nextY] = rowAt(table, Math.min(1, down + 0.02));
    const [lastX, lastY] = rowAt(table, Math.max(0, down - 0.02));
    const slope = Math.atan2(nextY - lastY, nextX - lastX);
    const angle = across * Math.PI * 2;
    const up = -Math.cos(angle) * Math.max(0, high);
    const aside = side - Math.sin(angle) * Math.max(0, wide);
    return [x - Math.sin(slope) * up, y + Math.cos(slope) * up, aside];
  };
  return roundSheet(placeAt, rows, columns);
}

// paint each corner of a shape by a function of where it is
export function paintBy(geometry, colorAt) {
  const points = geometry.attributes.position;
  const colors = new Float32Array(points.count * 3);
  const paint = new THREE.Color();
  for (let i = 0; i < points.count; i++) {
    paint.set(colorAt(points.getX(i), points.getY(i), points.getZ(i)));
    colors.set([paint.r, paint.g, paint.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}
