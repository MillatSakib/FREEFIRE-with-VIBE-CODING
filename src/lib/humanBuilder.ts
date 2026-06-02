import * as THREE from 'three';

const sharedMats = {
  boot: new THREE.MeshLambertMaterial({ color: 0x1a1008 }),
  gun: new THREE.MeshLambertMaterial({ color: 0x1a1a1a }),
  gunGrip: new THREE.MeshLambertMaterial({ color: 0x2a1a0a }),
  gunMag: new THREE.MeshLambertMaterial({ color: 0x222222 }),
  eye: new THREE.MeshLambertMaterial({ color: 0x111111 }),
};

export function buildHuman(skinColor: number, shirtColor: number, pantsColor: number, helmetColor: number) {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshLambertMaterial({ color: skinColor });
  const shirtMat = new THREE.MeshLambertMaterial({ color: shirtColor });
  const pantsMat = new THREE.MeshLambertMaterial({ color: pantsColor });
  const helmetMat = new THREE.MeshLambertMaterial({ color: helmetColor });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58,0.72,0.28), shirtMat);
  torso.position.set(0,1.26,0); torso.castShadow = true; g.add(torso);

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0,1.7,0); g.add(headPivot);
  g.userData.headPivot = headPivot;

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38,0.42,0.36), skinMat);
  head.position.set(0,0.22,0); head.castShadow = true; headPivot.add(head);

  [-0.09,0.09].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.07,0.055,0.04), sharedMats.eye);
    eye.position.set(ex,0.26,0.18); headPivot.add(eye);
  });

  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.44,0.26,0.42), helmetMat);
  helmet.position.set(0,0.36,0); headPivot.add(helmet);

  // Hips
  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.54,0.2,0.26), pantsMat);
  hips.position.set(0,0.92,0); g.add(hips);

  // Legs
  const leftLegGroup = new THREE.Group();
  leftLegGroup.position.set(-0.155,0.9,0); g.add(leftLegGroup);
  g.userData.leftLeg = leftLegGroup;

  const thighL = new THREE.Mesh(new THREE.BoxGeometry(0.22,0.44,0.22), pantsMat);
  thighL.position.set(0,-0.24,0); thighL.castShadow = true; leftLegGroup.add(thighL);
  const shinL = new THREE.Mesh(new THREE.BoxGeometry(0.19,0.4,0.19), pantsMat);
  shinL.position.set(0,-0.6,0); leftLegGroup.add(shinL);
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.22,0.14,0.28), sharedMats.boot);
  bootL.position.set(0,-0.84,0.04); leftLegGroup.add(bootL);

  const rightLegGroup = new THREE.Group();
  rightLegGroup.position.set(0.155,0.9,0); g.add(rightLegGroup);
  g.userData.rightLeg = rightLegGroup;
  [thighL, shinL, bootL].forEach(m => {
    const c = m.clone(); c.position.copy(m.position); rightLegGroup.add(c);
  });

  // Arms
  const leftArmGroup = new THREE.Group();
  leftArmGroup.position.set(-0.37,1.56,0); g.add(leftArmGroup);
  g.userData.leftArm = leftArmGroup;

  const upperArmL = new THREE.Mesh(new THREE.BoxGeometry(0.18,0.38,0.18), shirtMat);
  upperArmL.position.set(0,-0.2,0); upperArmL.castShadow = true; leftArmGroup.add(upperArmL);
  const foreArmL = new THREE.Mesh(new THREE.BoxGeometry(0.15,0.34,0.15), skinMat);
  foreArmL.position.set(0,-0.54,0); leftArmGroup.add(foreArmL);
  const handL = new THREE.Mesh(new THREE.BoxGeometry(0.14,0.11,0.1), skinMat);
  handL.position.set(0,-0.76,0); leftArmGroup.add(handL);

  const rightArmGroup = new THREE.Group();
  rightArmGroup.position.set(0.37,1.56,0); g.add(rightArmGroup);
  g.userData.rightArm = rightArmGroup;
  [upperArmL, foreArmL, handL].forEach(m => {
    const c = m.clone(); c.position.copy(m.position); rightArmGroup.add(c);
  });

  // Gun
  const gunGroup = new THREE.Group();
  gunGroup.position.set(0,-0.6,-0.22); rightArmGroup.add(gunGroup);
  g.userData.gunGroup = gunGroup;

  const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.07,0.1,0.48), sharedMats.gun);
  gunGroup.add(gunBody);
  const gunGrip = new THREE.Mesh(new THREE.BoxGeometry(0.065,0.18,0.09), sharedMats.gunGrip);
  gunGrip.position.set(0,-0.13,0.06); gunGroup.add(gunGrip);
  const gunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.38,6), sharedMats.gun);
  gunBarrel.rotation.x = Math.PI/2; gunBarrel.position.set(0,0.04,-0.38); gunGroup.add(gunBarrel);
  const gunMag = new THREE.Mesh(new THREE.BoxGeometry(0.055,0.14,0.055), sharedMats.gunMag);
  gunMag.position.set(0,-0.08,-0.04); gunGroup.add(gunMag);

  return g;
}

export function buildHPSprite(scene: THREE.Scene, parent: THREE.Group) {
  const hpCanvas = document.createElement('canvas');
  hpCanvas.width = 64; hpCanvas.height = 10;
  const ctx = hpCanvas.getContext('2d')!;
  ctx.fillStyle = '#00ff44'; ctx.fillRect(0,0,64,10);
  const tex = new THREE.CanvasTexture(hpCanvas);
  const sprite = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0,0.12),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  sprite.position.set(0,2.65,0); parent.add(sprite);
  return { canvas: hpCanvas, ctx, tex, sprite };
}
