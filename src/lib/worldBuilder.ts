import * as THREE from 'three';
import { addCircleCollider, addBoxCollider } from './collision';

export function buildWorld(scene: THREE.Scene) {
  // ── Ground ──────────────────────────────────────────────────────────
  const groundGeo = new THREE.PlaneGeometry(600, 600, 60, 60);
  const gPos = groundGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i), z = gPos.getZ(i);
    const d = Math.sqrt(x * x + z * z);
    if (d > 25) gPos.setY(i, Math.sin(x * 0.06) * Math.cos(z * 0.06) * 0.5);
  }
  groundGeo.computeVertexNormals();
  const ground = new THREE.Mesh(groundGeo, new THREE.MeshLambertMaterial({ color: 0x4d8230 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Ground patches
  for (let i = 0; i < 30; i++) {
    const patch = new THREE.Mesh(
      new THREE.CircleGeometry(1.5 + Math.random() * 5, 8),
      new THREE.MeshLambertMaterial({ color: Math.random() < 0.5 ? 0x8a6a3a : 0x6a7a3a })
    );
    patch.rotation.x = -Math.PI / 2;
    patch.position.set((Math.random() - 0.5) * 350, 0.005, (Math.random() - 0.5) * 350);
    scene.add(patch);
  }

  // ── Roads ──────────────────────────────────────────────────────────
  const roadMat = new THREE.MeshLambertMaterial({ color: 0x3a3a3a });
  const linesMat = new THREE.MeshLambertMaterial({ color: 0xffee88 });
  const addRoad = (x: number, z: number, w: number, l: number, rotY = 0) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(w, l), roadMat);
    r.rotation.x = -Math.PI / 2; r.rotation.z = rotY;
    r.position.set(x, 0.01, z); r.receiveShadow = true; scene.add(r);
    // Dashed lines
    for (let i = -l / 2 + 5; i < l / 2; i += 10) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 4), linesMat);
      line.rotation.x = -Math.PI / 2; line.rotation.z = rotY;
      line.position.set(x + (rotY ? i : 0), 0.02, z + (rotY ? 0 : i));
      scene.add(line);
    }
  };
  addRoad(0, 0, 8, 600);          // North-South main road
  addRoad(0, 0, 600, 8, Math.PI / 2); // East-West main road
  addRoad(60, -60, 6, 120);
  addRoad(-60, 60, 6, 120);
  addRoad(60, 60, 120, 6, Math.PI / 2);
  addRoad(-60, -60, 120, 6, Math.PI / 2);

  // ── Houses ──────────────────────────────────────────────────────────
  const buildHouse = (x: number, z: number, w = 9, d = 8, h = 5, wallC = 0xd4a06a, roofC = 0x8b2020) => {
    const g = new THREE.Group();
    const wallMat = new THREE.MeshLambertMaterial({ color: wallC });
    const roofMat = new THREE.MeshLambertMaterial({ color: roofC });
    [[w,h,0.28,0,h/2,-d/2],[w,h,0.28,0,h/2,d/2],[0.28,h,d,-w/2,h/2,0],[0.28,h,d,w/2,h/2,0]].forEach(([ww,wh,wd,px,py,pz]) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(ww,wh,wd), wallMat);
      wall.position.set(px,py,pz); wall.castShadow = true; wall.receiveShadow = true; g.add(wall);
    });
    // Roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*0.76, h*0.58, 4), roofMat);
    roof.position.y = h + h*0.29; roof.rotation.y = Math.PI/4; roof.castShadow = true; g.add(roof);
    // Floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w-0.5, d-0.5), new THREE.MeshLambertMaterial({ color: 0xc8a860 }));
    floor.rotation.x = -Math.PI/2; floor.position.y = 0.55; g.add(floor);
    // Door
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.3,2.2,0.12), new THREE.MeshLambertMaterial({ color: 0x5c2e0e }));
    door.position.set(0,1.1,d/2+0.05); g.add(door);
    // Windows
    [-2.5,2.5].forEach(wx => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.2,1.0,0.1), new THREE.MeshLambertMaterial({ color: 0x88ccff, transparent:true, opacity:0.6 }));
      win.position.set(wx, h*0.55, d/2+0.06); g.add(win);
    });
    g.position.set(x, 0.5, z); scene.add(g);
    addBoxCollider(x, z, w+0.6, d+0.6);
    return g;
  };

  // ── Shop / Store ────────────────────────────────────────────────────
  const buildShop = (x: number, z: number) => {
    const g = new THREE.Group();
    const wallMat = new THREE.MeshLambertMaterial({ color: 0xf5e8d0 });
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x2255aa });
    [[14,5,0.3,0,2.5,-5],[14,5,0.3,0,2.5,5],[0.3,5,10,-7,2.5,0],[0.3,5,10,7,2.5,0]].forEach(([ww,wh,wd,px,py,pz]) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(ww,wh,wd), wallMat);
      w.position.set(px,py,pz); w.castShadow = true; g.add(w);
    });
    // Flat roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(14.4,0.3,10.4), roofMat);
    roof.position.set(0,5.15,0); roof.castShadow = true; g.add(roof);
    // Shop sign
    const signGeo = new THREE.BoxGeometry(8,1.2,0.2);
    const signMat = new THREE.MeshLambertMaterial({ color: 0xffcc00 });
    const sign = new THREE.Mesh(signGeo, signMat);
    sign.position.set(0,5.8,5.1); g.add(sign);
    // Glass windows
    [-3.5,3.5].forEach(wx => {
      const glass = new THREE.Mesh(new THREE.BoxGeometry(3,2.5,0.1), new THREE.MeshLambertMaterial({ color: 0x88eeff, transparent:true, opacity:0.5 }));
      glass.position.set(wx,2,5.1); g.add(glass);
    });
    // Awning
    const awning = new THREE.Mesh(new THREE.BoxGeometry(12,0.15,2), new THREE.MeshLambertMaterial({ color: 0xdd4422 }));
    awning.position.set(0,4,6); awning.rotation.x = -0.3; g.add(awning);
    g.position.set(x,0,z); scene.add(g);
    addBoxCollider(x,z,15,11);
  };

  // ── Swimming Pool ───────────────────────────────────────────────────
  const buildPool = (x: number, z: number) => {
    // Pool hole (darker ground)
    const poolFloor = new THREE.Mesh(new THREE.PlaneGeometry(12,8), new THREE.MeshLambertMaterial({ color: 0x1a8fa0 }));
    poolFloor.rotation.x = -Math.PI/2; poolFloor.position.set(x,-0.4,z); scene.add(poolFloor);
    // Water surface
    const water = new THREE.Mesh(new THREE.PlaneGeometry(11.5,7.5), new THREE.MeshLambertMaterial({ color: 0x00bfff, transparent:true, opacity:0.65 }));
    water.rotation.x = -Math.PI/2; water.position.set(x,-0.1,z); scene.add(water);
    // Pool walls
    const wallMat = new THREE.MeshLambertMaterial({ color: 0xe8e0d0 });
    [[12,1,0.4,0,0,-4],[12,1,0.4,0,0,4],[0.4,1,8,-6,0,0],[0.4,1,8,6,0,0]].forEach(([ww,wh,wd,px,py,pz]) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(ww,wh,wd), wallMat);
      w.position.set(x+px,py,z+pz); w.castShadow = true; scene.add(w);
    });
    // Pool deck
    const deckMat = new THREE.MeshLambertMaterial({ color: 0xd4c8b0 });
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(18,14), deckMat);
    deck.rotation.x = -Math.PI/2; deck.position.set(x,0.01,z); scene.add(deck);
    // Ladder
    const ladderMat = new THREE.MeshLambertMaterial({ color: 0xaaaaaa });
    const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.08,1.5,0.08), ladderMat);
    ladder.position.set(x+5.5,0.3,z); scene.add(ladder);
    // Lounge chairs
    [-2,2].forEach(lz => {
      const chair = new THREE.Mesh(new THREE.BoxGeometry(1.8,0.2,0.6), new THREE.MeshLambertMaterial({ color: 0xff9944 }));
      chair.position.set(x+7.5,0.25,z+lz); scene.add(chair);
    });
    addBoxCollider(x,z,14,10); // pool is blocker
  };

  // ── Car ─────────────────────────────────────────────────────────────
  const buildCar = (x: number, z: number, rotY = 0, color = 0xcc2222) => {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshLambertMaterial({ color });
    const glassMat = new THREE.MeshLambertMaterial({ color: 0x88ddff, transparent:true, opacity:0.7 });
    const tireMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
    const rimMat = new THREE.MeshLambertMaterial({ color: 0xaaaaaa });
    // Body
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.0,0.7,4.4), bodyMat);
    body.position.set(0,0.65,0); body.castShadow = true; g.add(body);
    // Cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7,0.65,2.2), bodyMat);
    cabin.position.set(0,1.27,0.1); cabin.castShadow = true; g.add(cabin);
    // Windshields
    const wshield = new THREE.Mesh(new THREE.BoxGeometry(1.65,0.55,0.1), glassMat);
    wshield.position.set(0,1.28,1.2); wshield.rotation.x = 0.3; g.add(wshield);
    const rshield = new THREE.Mesh(new THREE.BoxGeometry(1.65,0.55,0.1), glassMat);
    rshield.position.set(0,1.28,-1.0); rshield.rotation.x = -0.3; g.add(rshield);
    // Windows
    [-0.86,0.86].forEach(sx => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.08,0.45,1.6), glassMat);
      win.position.set(sx,1.27,0.1); g.add(win);
    });
    // Wheels
    [[-0.95,0.3,1.4],[0.95,0.3,1.4],[-0.95,0.3,-1.4],[0.95,0.3,-1.4]].forEach(([wx,wy,wz]) => {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32,0.32,0.28,12), tireMat);
      tire.rotation.z = Math.PI/2; tire.position.set(wx,wy,wz); tire.castShadow = true; g.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.18,0.3,8), rimMat);
      rim.rotation.z = Math.PI/2; rim.position.set(wx,wy,wz); g.add(rim);
    });
    // Headlights
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xffff88 });
    [-0.6,0.6].forEach(lx => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3,0.18,0.1), hlMat);
      hl.position.set(lx,0.78,2.25); g.add(hl);
    });
    g.position.set(x,0,z); g.rotation.y = rotY; scene.add(g);
    addBoxCollider(x,z,2.4,5.0);
  };

  // ── Water Tower ──────────────────────────────────────────────────────
  const buildWaterTower = (x: number, z: number) => {
    const legMat = new THREE.MeshLambertMaterial({ color: 0x8b6914 });
    [[-1.1,-1.1],[1.1,-1.1],[-1.1,1.1],[1.1,1.1]].forEach(([lx,lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.13,9,6), legMat);
      leg.position.set(x+lx,4.5,z+lz); leg.castShadow = true; scene.add(leg);
    });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.3,2.8,10), new THREE.MeshLambertMaterial({ color: 0x777777 }));
    tank.position.set(x,9.8,z); tank.castShadow = true; scene.add(tank);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.8,1.2,10), new THREE.MeshLambertMaterial({ color: 0x555555 }));
    roof.position.set(x,11.6,z); scene.add(roof);
    addBoxCollider(x,z,3.5,3.5);
  };

  // ── Forest / Trees ───────────────────────────────────────────────────
  const buildTree = (x: number, z: number, h = 5.5, type = 0) => {
    const trunkH = h * 0.38;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.26,trunkH,6), new THREE.MeshLambertMaterial({ color: 0x6b3a1f }));
    trunk.position.set(x,trunkH/2,z); trunk.castShadow = true; scene.add(trunk);
    const cols = [0x2d8a2d,0x1a7a2e,0x3a9930,0x256025,0x2a7a1a];
    const leafMat = new THREE.MeshLambertMaterial({ color: cols[type%cols.length] });
    if (type%3===0) {
      [[2.0,1.5,0],[1.1,1.2,h*0.38],[0.55,0.9,h*0.62]].forEach(([r,ch,yo]) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r,ch,7), leafMat);
        cone.position.set(x,trunkH+yo+ch/2,z); cone.castShadow = true; scene.add(cone);
      });
    } else if (type%3===1) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(2.1,8,8), leafMat);
      ball.position.set(x,trunkH+2.0,z); ball.castShadow = true; scene.add(ball);
    } else {
      // Palm-like
      for (let a = 0; a < 6; a++) {
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.15,0.08,2.5), leafMat);
        leaf.position.set(x,trunkH+0.4,z);
        leaf.rotation.y = (a/6)*Math.PI*2; leaf.rotation.z = 0.55;
        leaf.translateZ(1.1); scene.add(leaf);
      }
    }
    addCircleCollider(x,z, type%3===1 ? 1.6 : 1.0);
  };

  // ── Rock ─────────────────────────────────────────────────────────────
  const buildRock = (x: number, z: number, s = 1) => {
    const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(s,0), new THREE.MeshLambertMaterial({ color: 0x888888+(Math.random()*0x111111|0) }));
    mesh.position.set(x,s*0.52,z); mesh.rotation.set(Math.random(),Math.random(),Math.random()); mesh.castShadow = true; scene.add(mesh);
    addCircleCollider(x,z,s*0.9);
  };

  // ── Barrel ─────────────────────────────────────────────────────────
  const buildBarrel = (x: number, z: number, color = 0x4a3018) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.3,0.8,8), new THREE.MeshLambertMaterial({ color }));
    body.position.set(x,0.42,z); body.castShadow = true; scene.add(body);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.31,0.31,0.05,8), new THREE.MeshLambertMaterial({ color: 0x333333 }));
    top.position.set(x,0.84,z); scene.add(top);
    addCircleCollider(x,z,0.45);
  };

  // ── Fence ─────────────────────────────────────────────────────────
  const buildFence = (x: number, z: number, w: number, d: number) => {
    const postMat = new THREE.MeshLambertMaterial({ color: 0x8b5e3c });
    const plankMat = new THREE.MeshLambertMaterial({ color: 0x7a5230 });
    const addPost = (fx: number, fz: number) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1,1.5,0.1), postMat);
      post.position.set(fx,0.75,fz); scene.add(post);
    };
    const addPlank = (fx: number, fz: number, w2: number, rotY2: number) => {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(w2,0.12,0.06), plankMat);
      plank.position.set(fx,0.7,fz); plank.rotation.y = rotY2; scene.add(plank);
      const plank2 = plank.clone(); plank2.position.y = 1.0; scene.add(plank2);
    };
    for (let ix = -w/2; ix <= w/2; ix += 2) { addPost(x+ix,z-d/2); addPost(x+ix,z+d/2); }
    for (let iz = -d/2; iz <= d/2; iz += 2) { addPost(x-w/2,z+iz); addPost(x+w/2,z+iz); }
    addPlank(x,z-d/2,w,0); addPlank(x,z+d/2,w,0);
    addPlank(x-w/2,z,d,Math.PI/2); addPlank(x+w/2,z,d,Math.PI/2);
  };

  // ── Bus Stop ────────────────────────────────────────────────────────
  const buildBusStop = (x: number, z: number) => {
    const mat = new THREE.MeshLambertMaterial({ color: 0x2255aa });
    const glassMat = new THREE.MeshLambertMaterial({ color: 0x88ccff, transparent:true, opacity:0.5 });
    // Posts
    [-2,2].forEach(px => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12,2.8,0.12), mat);
      post.position.set(x+px,1.4,z); scene.add(post);
    });
    // Roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5,0.15,1.4), mat);
    roof.position.set(x,2.85,z); scene.add(roof);
    // Side glass panel
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.08,2.0,1.3), glassMat);
    side.position.set(x+2.1,1.4,z); scene.add(side);
    // Bench
    const bench = new THREE.Mesh(new THREE.BoxGeometry(4,0.15,0.4), new THREE.MeshLambertMaterial({ color: 0x8b5e3c }));
    bench.position.set(x,0.9,z+0.35); scene.add(bench);
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.1,0.8,0.1), new THREE.MeshLambertMaterial({ color: 0x555555 }));
    leg1.position.set(x-1.7,0.45,z+0.35); scene.add(leg1);
    const leg2 = leg1.clone(); leg2.position.x = x+1.7; scene.add(leg2);
    addBoxCollider(x,z,5.5,2);
  };

  // ── Streetlamp ──────────────────────────────────────────────────────
  const buildLamp = (x: number, z: number) => {
    const mat = new THREE.MeshLambertMaterial({ color: 0x444444 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.09,5,6), mat);
    pole.position.set(x,2.5,z); scene.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2,0.08,0.08), mat);
    arm.position.set(x+0.6,5.1,z); scene.add(arm);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.4,0.22,0.4), new THREE.MeshBasicMaterial({ color: 0xffffcc }));
    lamp.position.set(x+1.2,5.0,z); scene.add(lamp);
    const light = new THREE.PointLight(0xffffaa, 0.8, 12);
    light.position.set(x+1.2,4.8,z); scene.add(light);
  };

  // ── Place everything ────────────────────────────────────────────────

  // Village center houses
  buildHouse(-22,18,10,10,6,0xf5deb3,0x881818); buildFence(-22,18,14,14);
  buildHouse(22,18,9,9,5.5,0xe8c89a,0x7a2020); buildFence(22,18,13,13);
  buildHouse(-22,-18,12,10,7,0xdeb887,0x6b1515); buildFence(-22,-18,16,14);
  buildHouse(22,-18,9,9,5.5,0xf4c87a,0x9b2525); buildFence(22,-18,13,13);
  buildHouse(0,38,14,12,7,0xfaebd7,0x6b1010); buildFence(0,38,18,16);
  buildHouse(0,-38,11,9,5.5,0xd2b48c,0x6b1818); buildFence(0,-38,15,13);
  buildHouse(38,0,10,9,6,0xf0e0c8,0x8b2222); buildFence(38,0,14,13);
  buildHouse(-38,0,11,9,6,0xfaf0e6,0x7b1c1c); buildFence(-38,0,15,13);
  buildHouse(38,38,8,8,5,0xe8d5b0,0x772020); buildFence(38,38,12,12);
  buildHouse(-38,-38,9,8,5,0xf0dcc0,0x882222); buildFence(-38,-38,13,12);
  buildHouse(65,25,11,9,6,0xf5e6cc,0x993322); buildFence(65,25,15,13);
  buildHouse(-65,25,10,9,6,0xe8dcc8,0x884422); buildFence(-65,25,14,13);
  buildHouse(65,-25,12,10,7,0xfaf4e8,0x772211); buildFence(65,-25,16,14);
  buildHouse(-65,-25,10,9,6,0xf0e8d8,0x883311); buildFence(-65,-25,14,13);

  // Shops
  buildShop(0,60);
  buildShop(55,0);
  buildShop(-55,0);

  // Swimming pools
  buildPool(30,-60);
  buildPool(-30,60);

  // Cars scattered around
  buildCar(-5,8,0.2,0xcc2222);
  buildCar(5,-8,Math.PI+0.1,0x2244aa);
  buildCar(15,5,-0.3,0x228833);
  buildCar(-15,-5,Math.PI*0.5,0xaa8822);
  buildCar(42,14,0.8,0x994422);
  buildCar(-42,-14,Math.PI,0x226688);
  buildCar(70,8,-0.4,0x882244);
  buildCar(-70,-8,0.6,0x444444);
  buildCar(5,45,1.2,0xbb3311);
  buildCar(-5,-45,2.0,0x336688);

  // Water towers
  buildWaterTower(-32,22);
  buildWaterTower(32,-22);
  buildWaterTower(70,-50);
  buildWaterTower(-70,50);

  // Forest zones (dense tree clusters)
  const forestZones = [
    [[-12,10],[-16,6],[-10,14],[-14,15],[-8,8],[-18,9],[-12,18],[-16,20]],
    [[12,-10],[16,-6],[10,-14],[14,-15],[8,-8],[18,-9],[12,-18],[16,-20]],
    [[-50,40],[-46,44],[-54,38],[-48,48],[-52,42],[-56,46],[-44,40],[-50,50]],
    [[50,-40],[46,-44],[54,-38],[48,-48],[52,-42],[56,-46],[44,-40],[50,-50]],
    [[80,30],[84,26],[78,34],[82,38],[76,28],[88,32],[82,22],[86,36]],
    [[-80,-30],[-84,-26],[-78,-34],[-82,-38],[-76,-28],[-88,-32],[-82,-22],[-86,-36]],
  ];
  forestZones.forEach((zone,zi) => {
    zone.forEach(([tx,tz],ti) => buildTree(tx,tz, 5+Math.random()*4, (zi+ti)%3));
  });

  // Scattered trees
  [[9,-9],[13,-5],[6,-13],[7,7],[-7,-7],[-16,26],[16,26],[22,0],[-22,0],[0,22],[0,-22],
   [46,16],[-46,16],[46,-16],[-46,-16],[11,50],[-11,50],[11,-50],[-11,-50],[50,0],[-50,0],
   [75,55],[-75,-55],[55,75],[-55,-75]
  ].forEach(([tx,tz],i) => buildTree(tx,tz, 4.5+Math.random()*3, i%3));

  // Rocks
  [[-22,9],[22,-9],[6,-22],[-6,22],[29,6],[-29,-6],[13,33],[-13,-33],[45,30],[-45,-30]].forEach(([rx,rz]) => buildRock(rx,rz,0.5+Math.random()*0.8));

  // Barrels
  [[-3,5],[3,5],[-5,3],[5,-3],[0,30],[-3,30],[13,20],[-13,20],[21,6],[-21,-6],[55,20],[-55,-20],[35,55],[-35,-55]].forEach(([bx,bz]) => buildBarrel(bx,bz,Math.random()<0.3?0x1a4a1a:0x4a3018));

  // Bus stops
  buildBusStop(12,0);
  buildBusStop(-12,0);
  buildBusStop(0,18);
  buildBusStop(0,-18);

  // Street lamps
  [[-4,4],[4,4],[4,-4],[-4,-4],[0,28],[0,-28],[28,0],[-28,0],
   [50,4],[-50,4],[50,-4],[-50,-4]
  ].forEach(([lx,lz]) => buildLamp(lx,lz));
}
