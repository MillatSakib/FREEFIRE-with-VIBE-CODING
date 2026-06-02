import type { Collider } from './types';

export const colliders: Collider[] = [];

export function addCircleCollider(x: number, z: number, r: number) {
  colliders.push({ type: 'circle', x, z, r });
}
export function addBoxCollider(x: number, z: number, w: number, d: number) {
  colliders.push({ type: 'box', x, z, w, d });
}
export function clearColliders() {
  colliders.length = 0;
}

export function resolveCollision(px: number, pz: number, radius: number) {
  let nx = px, nz = pz;
  for (const c of colliders) {
    if (c.type === 'circle') {
      const dx = nx - c.x, dz = nz - c.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      const minDist = (c.r || 0) + radius;
      if (dist < minDist && dist > 0.001) {
        const push = (minDist - dist) / dist;
        nx += dx * push; nz += dz * push;
      }
    } else {
      const hw = (c.w || 0) / 2 + radius, hd = (c.d || 0) / 2 + radius;
      const dx = nx - c.x, dz = nz - c.z;
      if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
        const ox = hw - Math.abs(dx), oz = hd - Math.abs(dz);
        if (ox < oz) { nx += dx >= 0 ? ox : -ox; }
        else { nz += dz >= 0 ? oz : -oz; }
      }
    }
  }
  return { x: nx, z: nz };
}

export function hasLineOfSight(ax: number, az: number, bx: number, bz: number): boolean {
  const dx = bx - ax, dz = bz - az;
  const len = Math.sqrt(dx * dx + dz * dz);
  if (len < 0.001) return true;
  const nx = dx / len, nz = dz / len;
  const steps = Math.ceil(len / 0.8);
  for (let i = 1; i < steps; i++) {
    const t = (i / steps) * len;
    const px = ax + nx * t, pz = az + nz * t;
    for (const c of colliders) {
      if (c.type === 'circle') {
        const cdx = px - c.x, cdz = pz - c.z;
        if (cdx * cdx + cdz * cdz < (c.r || 0) * (c.r || 0)) return false;
      } else {
        if (Math.abs(px - c.x) < (c.w || 0) / 2 && Math.abs(pz - c.z) < (c.d || 0) / 2) return false;
      }
    }
  }
  return true;
}
