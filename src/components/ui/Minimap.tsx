'use client';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface MinimapProps {
  playerPos: THREE.Vector3;
  enemies: Array<{ x: number; z: number }>;
  onlinePlayers?: Array<{ x: number; z: number; name: string }>;
}

export default function Minimap({ playerPos, enemies, onlinePlayers = [] }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0,0,140,140);
    // Background
    ctx.fillStyle = 'rgba(0,15,5,0.92)';
    ctx.fillRect(0,0,140,140);

    const scale = 140/220;
    const cx = 70, cy = 70;

    // Zone circle
    ctx.strokeStyle = 'rgba(0,200,255,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx,cy,55,0,Math.PI*2);
    ctx.stroke();

    // Roads
    ctx.fillStyle = 'rgba(80,80,80,0.4)';
    ctx.fillRect(cx-3,0,6,140);
    ctx.fillRect(0,cy-3,140,6);

    // Enemy dots
    enemies.forEach(e => {
      const ex = cx + e.x * scale;
      const ez = cy + e.z * scale;
      ctx.fillStyle = '#ff3333';
      ctx.beginPath();
      ctx.arc(Math.max(3,Math.min(137,ex)), Math.max(3,Math.min(137,ez)), 3.5, 0, Math.PI*2);
      ctx.fill();
    });

    // Online players
    onlinePlayers.forEach(p => {
      const px = cx + p.x * scale;
      const pz = cy + p.z * scale;
      ctx.fillStyle = '#ffaa00';
      ctx.beginPath();
      ctx.arc(Math.max(3,Math.min(137,px)), Math.max(3,Math.min(137,pz)), 3, 0, Math.PI*2);
      ctx.fill();
    });

    // Player dot (always center-ish)
    const ppx = cx + playerPos.x * scale;
    const ppz = cy + playerPos.z * scale;
    ctx.fillStyle = '#00eeff';
    ctx.shadowColor = '#00eeff';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(Math.max(4,Math.min(136,ppx)), Math.max(4,Math.min(136,ppz)), 5, 0, Math.PI*2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // N label
    ctx.fillStyle = '#ffffff44';
    ctx.font = '10px Orbitron,monospace';
    ctx.fillText('N',67,12);
  });

  return (
    <div style={{
      position:'absolute', bottom:55, right:14,
      width:140, height:140,
      background:'rgba(0,15,0,0.75)',
      border:'1px solid rgba(255,160,0,0.4)',
      borderRadius:10, overflow:'hidden',
      backdropFilter:'blur(3px)'
    }}>
      <canvas ref={canvasRef} width={140} height={140} style={{ width:'100%', height:'100%' }} />
      <div style={{ position:'absolute', top:3, left:3, color:'#ffaa0077', fontSize:9, fontFamily:'Orbitron' }}>MAP</div>
    </div>
  );
}
