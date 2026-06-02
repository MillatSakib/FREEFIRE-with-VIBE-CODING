'use client';
import { useEffect, useRef } from 'react';

interface HUDProps {
  hp: number; maxHp: number;
  ammo: number; maxAmmo: number;
  score: number; kills: number;
  zoneStatus: 'safe' | 'danger';
  cameraMode: string;
  isReloading: boolean;
  reloadProgress: number;
  notifications: string[];
  killfeed: string[];
  playerName: string;
  mode: 'solo' | 'multiplayer';
  roomCode?: string;
  onlinePlayers?: number;
}

export default function HUD({
  hp, maxHp, ammo, maxAmmo, score, kills,
  zoneStatus, cameraMode, isReloading, reloadProgress,
  notifications, killfeed, playerName, mode, roomCode, onlinePlayers = 1
}: HUDProps) {
  const hpPct = Math.max(0, (hp / maxHp) * 100);
  const hpColor = hp > maxHp * 0.6 ? '#22cc44' : hp > maxHp * 0.3 ? '#ffaa00' : '#ff2222';

  return (
    <div style={{ position:'fixed', inset:0, pointerEvents:'none', zIndex:10, fontFamily:'Rajdhani, sans-serif' }}>

      {/* Top Left - Player info */}
      <div className="panel" style={{ position:'absolute', top:14, left:14, padding:'10px 16px', minWidth:170 }}>
        <div style={{ fontFamily:'Orbitron', fontSize:15, color:'#ffaa00', fontWeight:900, letterSpacing:2, textShadow:'0 0 10px rgba(255,170,0,0.5)' }}>
          🔥 FREE FIRE 3D
        </div>
        <div style={{ color:'#ccc', fontSize:12, marginTop:4 }}>
          👤 <span style={{ color:'#fff', fontWeight:700 }}>{playerName}</span>
          {mode === 'multiplayer' && roomCode && (
            <span style={{ color:'#ffaa00aa', marginLeft:8, fontSize:11 }}>#{roomCode}</span>
          )}
        </div>
        <div style={{ color:'#ccc', fontSize:12, marginTop:2 }}>
          Score: <span style={{ color:'#ffe066', fontWeight:700 }}>{score}</span>
          &nbsp;| Kills: <span style={{ color:'#ff6666', fontWeight:700 }}>{kills}</span>
        </div>
        {mode === 'multiplayer' && (
          <div style={{ color:'#22cc88', fontSize:11, marginTop:2 }}>
            👥 {onlinePlayers} players online
          </div>
        )}
      </div>

      {/* Top Right - Health & Ammo */}
      <div className="panel" style={{ position:'absolute', top:14, right:14, padding:'10px 16px', minWidth:165, textAlign:'right' }}>
        <div style={{ color:'#ffaa00', fontSize:11, fontFamily:'Orbitron', letterSpacing:1 }}>❤ HEALTH</div>
        <div className="hpbar-wrap" style={{ width:145, height:11, margin:'6px 0 2px auto' }}>
          <div style={{ height:'100%', width:`${hpPct}%`, background:hpColor, borderRadius:5, transition:'width 0.3s, background 0.3s' }} />
        </div>
        <div style={{ fontSize:12, color:'#aaa' }}>{Math.ceil(hp)} / {maxHp}</div>
        <div style={{ color:'#ffe066', fontSize:13, marginTop:6 }}>
          🔫 <span style={{ color: ammo < 5 ? '#ff4444' : '#ffe066', fontWeight:700 }}>{ammo}</span>
          <span style={{ color:'#555' }}> / {maxAmmo}</span>
        </div>
        <div style={{ fontSize:11, marginTop:4, color: zoneStatus==='safe' ? '#00aaff' : '#ff3333' }}>
          {zoneStatus==='safe' ? '✅ Zone Safe' : '⚠ Zone Damage!'}
        </div>
      </div>

      {/* Crosshair */}
      <div style={{ position:'absolute', top:'50%', left:'50%', transform:'translate(-50%,-50%)', pointerEvents:'none' }}>
        <svg width="34" height="34" viewBox="0 0 34 34" fill="none" style={{ filter:'drop-shadow(0 0 3px rgba(0,255,200,0.8))' }}>
          <line x1="17" y1="2" x2="17" y2="12" stroke="rgba(255,255,255,0.9)" strokeWidth="2" strokeLinecap="round"/>
          <line x1="17" y1="22" x2="17" y2="32" stroke="rgba(255,255,255,0.9)" strokeWidth="2" strokeLinecap="round"/>
          <line x1="2" y1="17" x2="12" y2="17" stroke="rgba(255,255,255,0.9)" strokeWidth="2" strokeLinecap="round"/>
          <line x1="22" y1="17" x2="32" y2="17" stroke="rgba(255,255,255,0.9)" strokeWidth="2" strokeLinecap="round"/>
          <circle cx="17" cy="17" r="2" fill="rgba(255,255,255,0.7)"/>
        </svg>
      </div>

      {/* Killfeed */}
      <div style={{ position:'absolute', top:80, right:14, display:'flex', flexDirection:'column', gap:5 }}>
        {killfeed.map((msg,i) => (
          <div key={i} className="killfeed-item" style={{ padding:'5px 12px', color:'#fff', fontSize:12 }}>{msg}</div>
        ))}
      </div>

      {/* Notification */}
      {notifications.length > 0 && (
        <div className="notif-pop panel" style={{
          position:'absolute', top:'40%', left:'50%', transform:'translate(-50%,-50%)',
          padding:'12px 30px', color:'#ffaa00', fontSize:18, fontWeight:700,
          border:'2px solid rgba(255,150,0,0.6)', textAlign:'center', maxWidth:340
        }}>
          {notifications[notifications.length-1]}
        </div>
      )}

      {/* Reload bar */}
      {isReloading && (
        <div style={{ position:'absolute', bottom:90, left:'50%', transform:'translateX(-50%)', width:190 }}>
          <div style={{ color:'#ffaa00', fontSize:11, fontFamily:'Orbitron', textAlign:'center', marginBottom:4 }}>RELOADING</div>
          <div style={{ height:8, background:'#222', borderRadius:4, border:'1px solid #555', overflow:'hidden' }}>
            <div className="reload-bar-fill" style={{ width:`${reloadProgress}%`, height:'100%' }} />
          </div>
        </div>
      )}

      {/* Camera mode */}
      <div style={{
        position:'absolute', bottom:48, left:14,
        background:'rgba(0,0,0,0.55)', border:'1px solid rgba(255,150,0,0.35)',
        borderRadius:7, padding:'5px 12px', color:'#ffaa00', fontSize:11, fontFamily:'Orbitron'
      }}>
        📷 {cameraMode === 'first' ? 'First Person' : 'Third Person'}
      </div>

      {/* Bottom bar */}
      <div style={{
        position:'absolute', bottom:12, left:'50%', transform:'translateX(-50%)',
        background:'rgba(0,0,0,0.5)', border:'1px solid rgba(255,255,255,0.07)',
        borderRadius:7, padding:'5px 18px', color:'#666', fontSize:11, whiteSpace:'nowrap'
      }}>
        <span style={{color:'#888'}}>WASD</span> Move &nbsp;|&nbsp;
        <span style={{color:'#888'}}>Mouse</span> Look &nbsp;|&nbsp;
        <span style={{color:'#888'}}>Click</span> Shoot &nbsp;|&nbsp;
        <span style={{color:'#888'}}>R</span> Reload &nbsp;|&nbsp;
        <span style={{color:'#888'}}>Space</span> Jump &nbsp;|&nbsp;
        <span style={{color:'#888'}}>V</span> Cam
      </div>

      {/* Vignette */}
      <div style={{ position:'absolute', inset:0, pointerEvents:'none', background:'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)' }} />
    </div>
  );
}
