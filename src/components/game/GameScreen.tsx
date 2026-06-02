'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import HUD from '@/components/ui/HUD';
import Minimap from '@/components/ui/Minimap';
import GameOverOverlay from '@/components/ui/GameOverOverlay';
import { buildWorld } from '@/lib/worldBuilder';
import { buildHuman, buildHPSprite } from '@/lib/humanBuilder';
import { resolveCollision, hasLineOfSight, clearColliders } from '@/lib/collision';
import { getSocket, disconnectSocket } from '@/lib/socket';
import type { GameConfig, PlayerData } from '@/lib/types';

const MAX_HP = 200;
const ENEMY_COLORS = [
  [0xffcc99, 0xcc2222, 0x332211, 0x221100],
  [0xcc9966, 0x8822aa, 0x332211, 0x221100],
  [0xe8b887, 0x224499, 0x332211, 0x221100],
  [0xd4a070, 0x224422, 0x332211, 0x221100],
];

export default function GameScreen({ config, onExit }: { config: GameConfig; onExit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<any>({});

  // HUD state
  const [hp, setHp] = useState(MAX_HP);
  const [ammo, setAmmo] = useState(30);
  const [score, setScore] = useState(0);
  const [kills, setKills] = useState(0);
  const [zoneStatus, setZoneStatus] = useState<'safe'|'danger'>('safe');
  const [cameraMode, setCameraMode] = useState('third');
  const [isReloading, setIsReloading] = useState(false);
  const [reloadProgress, setReloadProgress] = useState(0);
  const [notifications, setNotifications] = useState<string[]>([]);
  const [killfeed, setKillfeed] = useState<string[]>([]);
  const [enemyPositions, setEnemyPositions] = useState<Array<{x:number;z:number}>>([]);
  const [onlinePlayers, setOnlinePlayers] = useState<Array<{x:number;z:number;name:string}>>([]);
  const [playerPos, setPlayerPos] = useState(new THREE.Vector3());
  const [gameOver, setGameOver] = useState(false);
  const [gameOverData, setGameOverData] = useState({ won: false, winnerName: '' });
  const [onlineCount, setOnlineCount] = useState(1);
  const [damageFlash, setDamageFlash] = useState(false);

  const notify = useCallback((msg: string) => {
    setNotifications(prev => [...prev.slice(-2), msg]);
    setTimeout(() => setNotifications(prev => prev.slice(1)), 2500);
  }, []);

  const addKillfeed = useCallback((msg: string) => {
    setKillfeed(prev => [...prev.slice(-4), msg]);
    setTimeout(() => setKillfeed(prev => prev.slice(1)), 3000);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const g = gameRef.current;

    // ── Renderer ───────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.BasicShadowMap;
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x7ec8e3);
    scene.fog = new THREE.FogExp2(0x9dd8e8, 0.005);

    const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 400);
    camera.rotation.order = 'YXZ';

    // ── Lights ─────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xfff5e0, 0.6));
    const sun = new THREE.DirectionalLight(0xffd580, 1.4);
    sun.position.set(80, 120, 60);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 400;
    sun.shadow.camera.left = -150; sun.shadow.camera.right = 150;
    sun.shadow.camera.top = 150; sun.shadow.camera.bottom = -150;
    sun.shadow.bias = -0.0003;
    scene.add(sun);
    scene.add(new THREE.HemisphereLight(0x87ceeb, 0x4a7a2a, 0.5));

    // ── Build world ───────────────────────────────────────────────
    clearColliders();
    buildWorld(scene);

    // ── Player ───────────────────────────────────────────────────
    const playerGroup = buildHuman(0xffcc99, 0x2244aa, 0x1a3366, 0x445511);
    scene.add(playerGroup);
    playerGroup.position.set(config.myPlayer?.x || 0, 0, config.myPlayer?.z || 0);

    // ── State ────────────────────────────────────────────────────
    let hpVal = MAX_HP, ammoVal = 30, scoreVal = 0, killsVal = 0;
    let velY = 0, onGround = true;
    let yaw = config.myPlayer?.rotY || 0, pitch = 0;
    let camMode = 'third';
    let isReloadingFlag = false, reloadProgressVal = 0;
    let reloadIntervalId: any = null;
    let zoneTimer = 0;
    let spawnTimer = 0, walkTime = 0, frameCount = 0;
    let punchTimer = 0, muzzleFlashTimer = 0;
    let losCheckTimer = 0;
    let isRunning = true;

    const keys: Record<string, boolean> = {};
    const bullets: Array<{mesh: THREE.Mesh, vel: THREE.Vector3, life: number}> = [];
    const enemyBullets: Array<{mesh: THREE.Mesh, vel: THREE.Vector3, life: number}> = [];
    const enemies: any[] = [];
    const pickups: any[] = [];
    // Multiplayer remote players
    const remotePlayers: Map<string, THREE.Group> = new Map();

    // Materials
    const bulletMat = new THREE.MeshBasicMaterial({ color: 0xffee00 });
    const enemyBulletMat = new THREE.MeshBasicMaterial({ color: 0xff4400 });
    const bulletGeo = new THREE.SphereGeometry(0.06, 4, 4);
    const bulletPool: THREE.Mesh[] = [], enemyBulletPool: THREE.Mesh[] = [];

    function getBullet(isEnemy: boolean) {
      const pool = isEnemy ? enemyBulletPool : bulletPool;
      const mat = isEnemy ? enemyBulletMat : bulletMat;
      if (pool.length > 0) { const m = pool.pop()!; m.visible = true; return m; }
      return new THREE.Mesh(bulletGeo, mat);
    }
    function returnBullet(m: THREE.Mesh, isEnemy: boolean) {
      m.visible = false; scene.remove(m);
      (isEnemy ? enemyBulletPool : bulletPool).push(m);
    }

    // ── Pickups ──────────────────────────────────────────────────
    function spawnPickup(type: 'health'|'ammo'|'armor') {
      const angle = Math.random()*Math.PI*2, dist = 8+Math.random()*42;
      const px = Math.cos(angle)*dist, pz = Math.sin(angle)*dist;
      const colors = { health:0xff2222, ammo:0xffdd00, armor:0x00ccff };
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5,0.5,0.5), new THREE.MeshLambertMaterial({ color: colors[type] }));
      mesh.position.set(px,0.5,pz); mesh.castShadow = true; scene.add(mesh);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.5,0.65,12), new THREE.MeshBasicMaterial({ color:colors[type], transparent:true, opacity:0.45, side:THREE.DoubleSide, depthWrite:false }));
      ring.rotation.x = -Math.PI/2; ring.position.set(px,0.06,pz); scene.add(ring);
      pickups.push({ mesh, ring, type, pos: new THREE.Vector3(px,0.5,pz) });
    }
    for (let i = 0; i < 12; i++) spawnPickup(i<4?'health':i<8?'ammo':'armor');

    // ── AI Enemies (solo only) ────────────────────────────────────
    function spawnEnemy() {
      if (enemies.length >= 10) return;
      const angle = Math.random()*Math.PI*2, dist = 35+Math.random()*55;
      const ex = Math.cos(angle)*dist, ez = Math.sin(angle)*dist;
      const c = ENEMY_COLORS[Math.floor(Math.random()*ENEMY_COLORS.length)];
      const grp = buildHuman(c[0],c[1],c[2],c[3]);
      grp.position.set(ex,0,ez); scene.add(grp);
      const hpBar = buildHPSprite(scene, grp);
      enemies.push({
        mesh: grp, hp: 100, maxHp: 100,
        speed: 0.035+Math.random()*0.022,
        wanderAngle: Math.random()*Math.PI*2,
        hpBar, walkPhase: Math.random()*Math.PI*2,
        shootTimer: 1+Math.random()*2, state:'wander', losBlocked:false
      });
    }
    if (config.mode === 'solo') {
      for (let i = 0; i < 6; i++) spawnEnemy();
    }

    // ── Multiplayer remote players ────────────────────────────────
    if (config.mode === 'multiplayer') {
      const socket = getSocket();
      // Add existing players
      config.initialPlayers?.forEach(p => {
        if (p.id === config.playerId) return;
        const grp = buildHuman(p.color||0xffcc99, p.color||0x2244aa, 0x1a3366, 0x445511);
        grp.position.set(p.x,p.y,p.z);
        scene.add(grp);
        remotePlayers.set(p.id, grp);
      });

      socket.on('player_joined', ({ player }: { player: PlayerData }) => {
        if (player.id === config.playerId) return;
        const grp = buildHuman(player.color||0xffcc99, player.color||0xcc2222, 0x332211, 0x221100);
        grp.position.set(player.x,player.y,player.z);
        scene.add(grp);
        remotePlayers.set(player.id, grp);
        notify(`👋 ${player.name} joined!`);
        setOnlineCount(c => c+1);
      });

      socket.on('player_moved', (data: any) => {
        const grp = remotePlayers.get(data.id);
        if (!grp) return;
        grp.position.set(data.x, data.y, data.z);
        grp.rotation.y = data.rotY;
        const sw = data.isMoving ? Math.sin(data.walkPhase||0)*0.52:0;
        if (grp.userData.leftLeg) grp.userData.leftLeg.rotation.x = sw;
        if (grp.userData.rightLeg) grp.userData.rightLeg.rotation.x = -sw;
      });

      socket.on('bullet_fired', (data: any) => {
        const bm = getBullet(true);
        bm.position.set(data.ox,data.oy,data.oz);
        scene.add(bm);
        const dir = new THREE.Vector3(data.dx,data.dy,data.dz).normalize();
        enemyBullets.push({ mesh:bm, vel:dir.clone().multiplyScalar(1.4), life:80 });
      });

      socket.on('take_damage', ({ damage, hp: newHp }: any) => {
        hpVal = newHp;
        setHp(newHp);
        setDamageFlash(true);
        setTimeout(() => setDamageFlash(false), 200);
      });

      socket.on('player_killed', ({ victimId, victimName, killerName }: any) => {
        if (victimId === config.playerId) {
          hpVal = 0; setHp(0);
        }
        const grp = remotePlayers.get(victimId);
        if (grp) { scene.remove(grp); remotePlayers.delete(victimId); }
        addKillfeed(`💀 ${killerName} killed ${victimName}`);
        setOnlineCount(c => Math.max(1,c-1));
      });

      socket.on('game_over', ({ winnerId, winnerName }: any) => {
        const won = winnerId === config.playerId;
        setGameOverData({ won, winnerName: won ? config.playerName : winnerName });
        setGameOver(true);
        isRunning = false;
      });

      socket.on('player_left', ({ name }: any) => {
        notify(`${name || 'A player'} left the game`);
        setOnlineCount(c => Math.max(1,c-1));
      });
    }

    // ── Shooting ──────────────────────────────────────────────────
    function shoot() {
      if (!isRunning || isReloadingFlag) return;
      if (ammoVal <= 0) { notify('Out of ammo! Press R to reload'); return; }
      ammoVal--;
      setAmmo(ammoVal);

      const origin = new THREE.Vector3();
      camera.getWorldPosition(origin);
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      origin.addScaledVector(dir, 0.8);

      const bm = getBullet(false);
      bm.position.copy(origin); scene.add(bm);
      bullets.push({ mesh:bm, vel:dir.clone().multiplyScalar(1.7), life:90 });

      // Muzzle flash light
      const flash = new THREE.PointLight(0xffcc00, 8, 8);
      flash.position.copy(origin); scene.add(flash);
      setTimeout(() => scene.remove(flash), 60);
      muzzleFlashTimer = 0.06; punchTimer = 0.07;

      // Multiplayer: broadcast bullet
      if (config.mode === 'multiplayer') {
        getSocket().emit('player_shoot', { ox:origin.x, oy:origin.y, oz:origin.z, dx:dir.x, dy:dir.y, dz:dir.z, bulletId: Date.now() });
      }
    }

    function enemyShoot(e: any) {
      const bm = getBullet(true);
      const gunWorldPos = new THREE.Vector3();
      e.mesh.userData.gunGroup.getWorldPosition(gunWorldPos);
      bm.position.copy(gunWorldPos);
      const targetPos = playerGroup.position.clone().add(new THREE.Vector3(0,1.4,0));
      const dir = new THREE.Vector3().subVectors(targetPos, gunWorldPos).normalize();
      const spread = Math.min(0.2, gunWorldPos.distanceTo(targetPos)*0.004);
      dir.x += (Math.random()-0.5)*spread*2; dir.z += (Math.random()-0.5)*spread*2;
      dir.normalize();
      scene.add(bm);
      enemyBullets.push({ mesh:bm, vel:dir.clone().multiplyScalar(1.1), life:80 });
      const flash = new THREE.PointLight(0xff8800,5,5);
      flash.position.copy(gunWorldPos); scene.add(flash);
      setTimeout(() => scene.remove(flash), 55);
    }

    function startReload() {
      if (isReloadingFlag || ammoVal === 30) return;
      isReloadingFlag = true; reloadProgressVal = 0;
      setIsReloading(true); notify('🔄 Reloading...');
      reloadIntervalId = setInterval(() => {
        reloadProgressVal += 5;
        setReloadProgress(reloadProgressVal);
        if (reloadProgressVal >= 100) {
          clearInterval(reloadIntervalId);
          ammoVal = 30; setAmmo(30);
          isReloadingFlag = false; setIsReloading(false); setReloadProgress(0);
          notify('✅ Reload complete!');
        }
      }, 90);
    }

    // ── Input ─────────────────────────────────────────────────────
    let isPointerLocked = false;
    const handleKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
      if (e.code === 'KeyR' && isRunning && !isReloadingFlag) startReload();
      if (e.code === 'KeyV' && isRunning) {
        camMode = camMode === 'third' ? 'first' : 'third';
        setCameraMode(camMode);
        playerGroup.traverse(obj => { if ((obj as THREE.Mesh).isMesh) (obj as THREE.Mesh).visible = camMode !== 'first'; });
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => { keys[e.code] = false; };
    const handleMouseMove = (e: MouseEvent) => {
      if (!isPointerLocked || !isRunning) return;
      yaw -= e.movementX * 0.002;
      pitch -= e.movementY * 0.002;
      pitch = Math.max(-Math.PI/2.2, Math.min(Math.PI/3.2, pitch));
    };
    const handleClick = () => { if (isRunning) { canvas.requestPointerLock(); shoot(); } };
    const handlePLChange = () => { isPointerLocked = document.pointerLockElement === canvas; };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('pointerlockchange', handlePLChange);
    canvas.addEventListener('click', handleClick);

    // ── Camera ────────────────────────────────────────────────────
    function updateCamera() {
      if (camMode === 'third') {
        const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
        camera.position.set(
          playerGroup.position.x + sinY * 5.5,
          playerGroup.position.y + 2.8,
          playerGroup.position.z + cosY * 5.5
        );
        camera.lookAt(playerGroup.position.x, playerGroup.position.y + 1.7, playerGroup.position.z);
        camera.rotateX(pitch * 0.4);
      } else {
        camera.position.set(playerGroup.position.x, playerGroup.position.y + 1.65, playerGroup.position.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = yaw + Math.PI;
        camera.rotation.x = pitch;
      }
    }

    // ── Multiplayer move broadcast ────────────────────────────────
    let moveBroadcastTimer = 0;

    // ── Main loop ─────────────────────────────────────────────────
    const clock = new THREE.Clock();

    const animate = () => {
      if (!isRunning) { renderer.render(scene, camera); return; }
      const af = requestAnimationFrame(animate);
      g.animationFrame = af;
      const dt = Math.min(clock.getDelta(), 0.05);
      frameCount++;

      // Zone damage
      zoneTimer += dt;
      const inZone = playerGroup.position.distanceTo(new THREE.Vector3(0,0,0)) < 85;
      if (zoneTimer > 40 || !inZone) {
        hpVal -= 0.9 * dt * 60;
        setHp(Math.max(0, hpVal));
        setZoneStatus('danger');
      } else { setZoneStatus('safe'); }

      // Movement
      const fwd = new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
      const right2 = new THREE.Vector3(-Math.cos(yaw),0,Math.sin(yaw));
      const moveDir = new THREE.Vector3();
      if (keys['KeyW']||keys['ArrowUp']) moveDir.add(fwd);
      if (keys['KeyS']||keys['ArrowDown']) moveDir.sub(fwd);
      if (keys['KeyA']||keys['ArrowLeft']) moveDir.add(right2);
      if (keys['KeyD']||keys['ArrowRight']) moveDir.sub(right2);
      const isMoving = moveDir.lengthSq() > 0;
      if (isMoving) moveDir.normalize().multiplyScalar(0.14);

      velY -= 0.018;
      if ((keys['Space']||keys['KeyJ']) && onGround) { velY = 0.26; onGround = false; }

      const newPX = playerGroup.position.x + moveDir.x;
      const newPZ = playerGroup.position.z + moveDir.z;
      const resolved = resolveCollision(newPX, newPZ, 0.55);
      playerGroup.position.x = Math.max(-110, Math.min(110, resolved.x));
      playerGroup.position.z = Math.max(-110, Math.min(110, resolved.z));
      playerGroup.position.y += velY;
      if (playerGroup.position.y <= 0) { playerGroup.position.y = 0; velY = 0; onGround = true; }
      playerGroup.rotation.y = yaw;
      updateCamera();

      // Walk animation
      if (isMoving) walkTime += dt * 8;
      const swing = isMoving ? Math.sin(walkTime)*0.52 : 0;
      const armSwing = isMoving ? Math.sin(walkTime)*0.36 : 0;
      if (playerGroup.userData.leftLeg) playerGroup.userData.leftLeg.rotation.x = swing;
      if (playerGroup.userData.rightLeg) playerGroup.userData.rightLeg.rotation.x = -swing;
      if (playerGroup.userData.leftArm) playerGroup.userData.leftArm.rotation.x = -armSwing;
      if (playerGroup.userData.rightArm) playerGroup.userData.rightArm.rotation.x = armSwing;
      if (punchTimer > 0) { punchTimer -= dt; camera.rotateX(punchTimer * 0.04); }

      // Broadcast position
      if (config.mode === 'multiplayer') {
        moveBroadcastTimer += dt;
        if (moveBroadcastTimer > 0.05) {
          moveBroadcastTimer = 0;
          getSocket().emit('player_move', {
            x:playerGroup.position.x, y:playerGroup.position.y, z:playerGroup.position.z,
            rotY:yaw, pitch, isMoving, walkPhase: walkTime
          });
          // Update online players for minimap
          const op: Array<{x:number;z:number;name:string}> = [];
          remotePlayers.forEach((grp, id) => { op.push({ x:grp.position.x, z:grp.position.z, name:id }); });
          setOnlinePlayers(op);
        }
      }

      // Player bullets
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.mesh.position.add(b.vel); b.life--;
        let hit = false;

        // VS AI enemies
        for (let j = enemies.length - 1; j >= 0; j--) {
          const e = enemies[j];
          if (b.mesh.position.distanceTo(e.mesh.position.clone().setY(b.mesh.position.y)) < 1.5) {
            e.hp -= 34; hit = true;
            scoreVal += 10; setScore(scoreVal);
            const { ctx, tex } = e.hpBar;
            ctx.clearRect(0,0,64,10);
            ctx.fillStyle = '#222'; ctx.fillRect(0,0,64,10);
            const pct = Math.max(0, e.hp/e.maxHp);
            ctx.fillStyle = pct>0.5?'#00ff44':pct>0.25?'#ffaa00':'#ff2222';
            ctx.fillRect(0,0,64*pct,10); tex.needsUpdate = true;
            if (e.hp <= 0) {
              scene.remove(e.mesh); enemies.splice(j,1);
              killsVal++; scoreVal += 150; setKills(killsVal); setScore(scoreVal);
              notify('💀 Enemy Eliminated! +150 pts');
              addKillfeed(`💀 Kill! Total: ${killsVal}`);
              if (config.mode === 'multiplayer') getSocket().emit('enemy_killed', { score:150 });
              setTimeout(() => { if (isRunning) spawnEnemy(); }, 4500);
            }
            break;
          }
        }

        // VS remote players (multiplayer)
        if (!hit && config.mode === 'multiplayer') {
          remotePlayers.forEach((grp, id) => {
            if (hit) return;
            if (b.mesh.position.distanceTo(grp.position.clone().setY(b.mesh.position.y)) < 1.5) {
              hit = true;
              getSocket().emit('player_hit', { targetId:id, damage:34, bulletId: Date.now() });
              scoreVal += 10; setScore(scoreVal);
            }
          });
        }

        if (hit || b.life <= 0) { returnBullet(b.mesh, false); bullets.splice(i,1); }
      }

      // Enemy/remote bullets
      for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const b = enemyBullets[i];
        b.mesh.position.add(b.vel); b.life--;
        const d = b.mesh.position.distanceTo(playerGroup.position.clone().setY(b.mesh.position.y));
        if (d < 1.2) {
          hpVal -= 12; setHp(Math.max(0,hpVal));
          setDamageFlash(true); setTimeout(()=>setDamageFlash(false),200);
          returnBullet(b.mesh,true); enemyBullets.splice(i,1); continue;
        }
        if (b.life <= 0) { returnBullet(b.mesh,true); enemyBullets.splice(i,1); }
      }

      // LOS check
      losCheckTimer -= dt;
      const doLos = losCheckTimer <= 0;
      if (doLos) losCheckTimer = 0.3;

      // AI Enemy update
      const pPos = playerGroup.position.clone();
      const camWorldPos = new THREE.Vector3();
      camera.getWorldPosition(camWorldPos);

      enemies.forEach(e => {
        const ePos = e.mesh.position;
        const dist = ePos.distanceTo(pPos);
        e.hpBar.sprite.lookAt(camWorldPos);
        e.walkPhase += dt * 5; e.shootTimer -= dt;

        if (dist < 75) {
          e.state = 'chase';
          if (doLos) e.losBlocked = !hasLineOfSight(ePos.x,ePos.z,pPos.x,pPos.z);
          const dir = new THREE.Vector3(pPos.x-ePos.x,0,pPos.z-ePos.z).normalize();
          if (!e.losBlocked) {
            const r = resolveCollision(ePos.x+dir.x*e.speed, ePos.z+dir.z*e.speed, 0.5);
            ePos.x = r.x; ePos.z = r.z;
          } else {
            e.wanderAngle += 0.04;
            const side = new THREE.Vector3(Math.cos(e.wanderAngle),0,Math.sin(e.wanderAngle));
            const cx2 = dir.x*0.5+side.x*0.8, cz = dir.z*0.5+side.z*0.8;
            const len = Math.sqrt(cx2*cx2+cz*cz);
            const r = resolveCollision(ePos.x+(cx2/len)*e.speed*1.2, ePos.z+(cz/len)*e.speed*1.2, 0.5);
            ePos.x = r.x; ePos.z = r.z;
          }
          e.mesh.lookAt(pPos.x,ePos.y,pPos.z);
          const sw = Math.sin(e.walkPhase)*0.5;
          if (e.mesh.userData.leftLeg) e.mesh.userData.leftLeg.rotation.x = sw;
          if (e.mesh.userData.rightLeg) e.mesh.userData.rightLeg.rotation.x = -sw;
          if (dist > 5 && dist < 65 && e.shootTimer <= 0 && !e.losBlocked) {
            enemyShoot(e); e.shootTimer = 1.5+Math.random()*2.5;
          }
          if (dist < 2.4) { hpVal -= 0.38; setHp(Math.max(0,hpVal)); }
        } else {
          e.wanderAngle += 0.006;
          const r = resolveCollision(ePos.x+Math.cos(e.wanderAngle)*e.speed*0.28, ePos.z+Math.sin(e.wanderAngle)*e.speed*0.28, 0.5);
          ePos.x = r.x; ePos.z = r.z;
          const sw = Math.sin(e.walkPhase*0.4)*0.2;
          if (e.mesh.userData.leftLeg) e.mesh.userData.leftLeg.rotation.x = sw;
          if (e.mesh.userData.rightLeg) e.mesh.userData.rightLeg.rotation.x = -sw;
        }
      });

      // Pickups
      const t2 = Date.now() * 0.002;
      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i];
        p.mesh.rotation.y += 0.04;
        p.mesh.position.y = 0.5 + Math.sin(t2 + i * 1.1) * 0.12;
        p.ring.rotation.z += 0.02;
        if (playerGroup.position.distanceTo(p.pos) < 2.6) {
          if (p.type === 'health') { const g2 = Math.min(60, MAX_HP-hpVal); hpVal = Math.min(MAX_HP,hpVal+60); notify(`💊 Health +${Math.ceil(g2)} HP`); }
          else if (p.type === 'ammo') { ammoVal = Math.min(60,ammoVal+20); setAmmo(ammoVal); notify('🔫 Ammo +20'); }
          else { hpVal = Math.min(MAX_HP,hpVal+30); notify('🛡️ Armor +30 HP'); }
          scoreVal += 20; setScore(scoreVal); setHp(Math.min(MAX_HP,hpVal));
          scene.remove(p.mesh); scene.remove(p.ring); pickups.splice(i,1);
          setTimeout(() => { if(isRunning) spawnPickup(Math.random()<0.4?'health':Math.random()<0.5?'ammo':'armor'); }, 10000);
        }
      }

      // Spawn enemies
      spawnTimer += dt;
      if (spawnTimer > 22 && config.mode === 'solo') { spawnEnemy(); spawnTimer = 0; }

      // Game over check (solo)
      if (hpVal <= 0 && config.mode === 'solo') {
        setGameOverData({ won: false, winnerName: '' });
        setGameOver(true); isRunning = false;
      }

      // Update minimap enemy positions every 3 frames
      if (frameCount % 3 === 0) {
        setEnemyPositions(enemies.map(e => ({ x:e.mesh.position.x, z:e.mesh.position.z })));
        setPlayerPos(playerGroup.position.clone());
      }

      renderer.render(scene, camera);
    };

    const af = requestAnimationFrame(animate);
    g.animationFrame = af;

    // Resize handler
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      isRunning = false;
      cancelAnimationFrame(g.animationFrame);
      clearInterval(reloadIntervalId);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('pointerlockchange', handlePLChange);
      canvas.removeEventListener('click', handleClick);
      window.removeEventListener('resize', handleResize);
      document.exitPointerLock();
      renderer.dispose();
      clearColliders();
      if (config.mode === 'multiplayer') {
        const socket = getSocket();
        socket.off('player_joined'); socket.off('player_moved');
        socket.off('bullet_fired'); socket.off('take_damage');
        socket.off('player_killed'); socket.off('game_over'); socket.off('player_left');
      }
    };
  }, [config]);

  const handleRestart = () => {
    setGameOver(false);
    setHp(MAX_HP); setAmmo(30); setScore(0); setKills(0);
    onExit(); // Return to lobby for restart
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'#000' }}>
      <canvas ref={canvasRef} style={{ width:'100vw', height:'100vh', display:'block' }} />

      {/* Damage flash */}
      {damageFlash && (
        <div style={{ position:'fixed', inset:0, background:'rgba(255,0,0,0.3)', pointerEvents:'none', zIndex:5 }} />
      )}

      <HUD
        hp={hp} maxHp={MAX_HP}
        ammo={ammo} maxAmmo={30}
        score={score} kills={kills}
        zoneStatus={zoneStatus}
        cameraMode={cameraMode}
        isReloading={isReloading}
        reloadProgress={reloadProgress}
        notifications={notifications}
        killfeed={killfeed}
        playerName={config.playerName}
        mode={config.mode}
        roomCode={config.roomCode}
        onlinePlayers={onlineCount}
      />

      <div style={{ position:'fixed', bottom:0, right:0, zIndex:10, pointerEvents:'none' }}>
        <Minimap
          playerPos={playerPos}
          enemies={enemyPositions}
          onlinePlayers={onlinePlayers}
        />
      </div>

      {gameOver && (
        <GameOverOverlay
          score={score} kills={kills}
          won={gameOverData.won}
          winnerName={gameOverData.winnerName}
          onRestart={handleRestart}
          onExit={onExit}
        />
      )}
    </div>
  );
}
