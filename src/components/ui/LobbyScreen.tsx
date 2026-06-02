'use client';
import { useState } from 'react';
import type { GameConfig } from '@/lib/types';
import { getSocket } from '@/lib/socket';

type Screen = 'main' | 'solo' | 'multi' | 'create' | 'join';

export default function LobbyScreen({ onStart }: { onStart: (cfg: GameConfig) => void }) {
  const [screen, setScreen] = useState<Screen>('main');
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [createdRoom, setCreatedRoom] = useState('');

  const startSolo = () => {
    if (!name.trim()) { setError('Enter your name!'); return; }
    onStart({ mode: 'solo', playerName: name.trim() });
  };

  const createRoom = () => {
    if (!name.trim()) { setError('Enter your name!'); return; }
    setLoading(true); setError('');
    const socket = getSocket();
    socket.emit('create_room', { playerName: name.trim() });
    socket.once('room_created', ({ roomCode: code, playerId, player }) => {
      setLoading(false);
      setCreatedRoom(code);
      setScreen('create');
      // Wait for others or start immediately
      socket.once('start_game_host', () => {
        onStart({ mode: 'multiplayer', playerName: name.trim(), roomCode: code, playerId, myPlayer: player, isHost: true });
      });
    });
  };

  const joinRoom = () => {
    if (!name.trim()) { setError('Enter your name!'); return; }
    if (!roomCode.trim()) { setError('Enter a room code!'); return; }
    setLoading(true); setError('');
    const socket = getSocket();
    socket.emit('join_room', { roomCode: roomCode.toUpperCase().trim(), playerName: name.trim() });
    socket.once('room_joined', ({ roomCode: code, playerId, player, existingPlayers }) => {
      setLoading(false);
      onStart({ mode: 'multiplayer', playerName: name.trim(), roomCode: code, playerId, myPlayer: player, initialPlayers: existingPlayers, isHost: false });
    });
    socket.once('join_error', ({ message }) => {
      setLoading(false); setError(message);
    });
  };

  const startAsHost = () => {
    const socket = getSocket();
    socket.emit('start_game_host');
    onStart({ mode: 'multiplayer', playerName: name.trim(), roomCode: createdRoom, isHost: true });
  };

  return (
    <div style={{
      position:'fixed', inset:0,
      background:'radial-gradient(ellipse at 30% 40%, #1a0a00 0%, #000 100%)',
      display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
      overflow:'hidden'
    }}>
      {/* Animated fire particles background */}
      <div style={{ position:'absolute', inset:0, overflow:'hidden', pointerEvents:'none' }}>
        {Array.from({length:18}).map((_,i) => (
          <div key={i} style={{
            position:'absolute',
            left:`${5+i*5.5}%`,
            bottom:'-20px',
            width:`${6+Math.random()*8}px`,
            height:`${6+Math.random()*8}px`,
            borderRadius:'50%',
            background:`radial-gradient(circle, #ffaa00, #ff4400)`,
            opacity:0.6,
            animation:`rise ${3+i*0.3}s linear infinite`,
            animationDelay:`${i*0.4}s`
          }} />
        ))}
        <style>{`
          @keyframes rise {
            0% { transform: translateY(0) scale(1); opacity:0.7; }
            100% { transform: translateY(-100vh) scale(0.2); opacity:0; }
          }
        `}</style>
      </div>

      {/* Logo */}
      <div style={{ textAlign:'center', marginBottom:32, position:'relative', zIndex:1 }}>
        <div style={{ fontSize:72, marginBottom:4 }}>🔥</div>
        <h1 className="game-title" style={{ fontSize:52 }}>FREE FIRE 3D</h1>
        <p style={{ color:'#ffaa00aa', fontFamily:'Rajdhani', fontSize:15, letterSpacing:4, marginTop:6 }}>BATTLE ROYALE — WEB EDITION</p>
      </div>

      {/* Main Panel */}
      <div className="panel" style={{ padding:'28px 36px', width:380, position:'relative', zIndex:1 }}>

        {/* Name input (always visible) */}
        {screen !== 'create' && (
          <div style={{ marginBottom:16 }}>
            <label style={{ color:'#ffaa00', fontSize:12, fontFamily:'Orbitron', letterSpacing:1, display:'block', marginBottom:6 }}>
              PLAYER NAME
            </label>
            <input
              className="game-input"
              placeholder="Enter your name..."
              value={name}
              onChange={e => { setName(e.target.value); setError(''); }}
              maxLength={20}
              onKeyDown={e => { if(e.key==='Enter' && screen==='solo') startSolo(); }}
            />
          </div>
        )}

        {error && (
          <div style={{ color:'#ff4444', fontSize:13, marginBottom:12, padding:'8px 12px', background:'rgba(255,0,0,0.1)', borderRadius:6, border:'1px solid rgba(255,0,0,0.3)' }}>
            ⚠️ {error}
          </div>
        )}

        {/* MAIN MENU */}
        {screen === 'main' && (
          <div style={{ display:'flex', flexDirection:'column', gap:12, marginTop:4 }}>
            <button className="btn-fire" style={{ fontSize:16, padding:'14px 0' }} onClick={() => setScreen('solo')}>
              🎮 Solo Battle
            </button>
            <button className="btn-fire" style={{ fontSize:16, padding:'14px 0', background:'linear-gradient(135deg,#1a44aa,#4488ff)' }} onClick={() => setScreen('multi')}>
              👥 Multiplayer
            </button>
          </div>
        )}

        {/* SOLO */}
        {screen === 'solo' && (
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            <div style={{ color:'#aaa', fontSize:13, marginBottom:4 }}>
              Fight against AI enemies. Survive as long as possible!
            </div>
            <button className="btn-fire" style={{ fontSize:15, padding:'12px 0' }} onClick={startSolo}>
              ▶ Start Solo Game
            </button>
            <button className="btn-outline" style={{ fontSize:13, padding:'10px 0' }} onClick={() => setScreen('main')}>
              ← Back
            </button>
          </div>
        )}

        {/* MULTIPLAYER */}
        {screen === 'multi' && (
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            <div style={{ color:'#aaa', fontSize:13, marginBottom:4 }}>
              Play with friends online via room code!
            </div>
            <button className="btn-fire" style={{ fontSize:15, padding:'12px 0' }} onClick={createRoom} disabled={loading}>
              {loading ? '⏳ Creating...' : '🏠 Create Room'}
            </button>
            <div style={{ position:'relative', margin:'4px 0' }}>
              <div style={{ position:'absolute', top:'50%', left:0, right:0, height:1, background:'rgba(255,150,0,0.2)' }} />
              <span style={{ position:'relative', background:'transparent', padding:'0 12px', color:'#666', fontSize:12, fontFamily:'Orbitron', display:'block', textAlign:'center' }}>OR</span>
            </div>
            <div>
              <label style={{ color:'#ffaa00', fontSize:12, fontFamily:'Orbitron', letterSpacing:1, display:'block', marginBottom:6 }}>ROOM CODE</label>
              <input
                className="game-input"
                placeholder="Enter 6-char room code..."
                value={roomCode}
                onChange={e => { setRoomCode(e.target.value.toUpperCase()); setError(''); }}
                maxLength={6}
                style={{ textTransform:'uppercase', letterSpacing:4, textAlign:'center', fontSize:18 }}
                onKeyDown={e => e.key==='Enter' && joinRoom()}
              />
            </div>
            <button className="btn-fire" style={{ fontSize:15, padding:'12px 0', background:'linear-gradient(135deg,#22884a,#44cc66)' }} onClick={joinRoom} disabled={loading}>
              {loading ? '⏳ Joining...' : '🚪 Join Room'}
            </button>
            <button className="btn-outline" style={{ fontSize:13, padding:'10px 0' }} onClick={() => setScreen('main')}>
              ← Back
            </button>
          </div>
        )}

        {/* CREATED ROOM - waiting lobby */}
        {screen === 'create' && (
          <div style={{ display:'flex', flexDirection:'column', gap:16, alignItems:'center' }}>
            <div style={{ textAlign:'center' }}>
              <div style={{ color:'#aaa', fontSize:13, marginBottom:8 }}>Share this code with friends:</div>
              <div style={{
                fontFamily:'Orbitron', fontSize:38, fontWeight:900, letterSpacing:10,
                color:'#ffaa00', padding:'12px 24px',
                background:'rgba(255,150,0,0.08)', borderRadius:10,
                border:'2px dashed rgba(255,150,0,0.4)',
                textShadow:'0 0 20px rgba(255,170,0,0.5)',
                cursor:'pointer', userSelect:'all'
              }} onClick={() => navigator.clipboard?.writeText(createdRoom)}>
                {createdRoom}
              </div>
              <div style={{ color:'#555', fontSize:11, marginTop:6 }}>Click to copy</div>
            </div>
            <div style={{ color:'#22cc44', fontSize:13, animation:'pulse 1.5s ease infinite' }}>
              ⏳ Waiting for players to join...
            </div>
            <button className="btn-fire" style={{ fontSize:15, padding:'12px 24px', width:'100%' }} onClick={startAsHost}>
              ▶ Start Game Now
            </button>
            <button className="btn-outline" style={{ fontSize:12, padding:'8px 0', width:'100%' }} onClick={() => { setScreen('multi'); setCreatedRoom(''); }}>
              ← Cancel
            </button>
            <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>
          </div>
        )}
      </div>

      {/* Controls hint */}
      <div style={{ position:'absolute', bottom:16, left:'50%', transform:'translateX(-50%)', color:'#333', fontSize:11, fontFamily:'Rajdhani', letterSpacing:1, textAlign:'center', lineHeight:1.8, zIndex:1 }}>
        <span style={{color:'#555'}}>WASD</span> Move &nbsp;|&nbsp;
        <span style={{color:'#555'}}>Mouse</span> Look &nbsp;|&nbsp;
        <span style={{color:'#555'}}>Click</span> Shoot &nbsp;|&nbsp;
        <span style={{color:'#555'}}>R</span> Reload &nbsp;|&nbsp;
        <span style={{color:'#555'}}>Space</span> Jump &nbsp;|&nbsp;
        <span style={{color:'#555'}}>V</span> Camera
      </div>
    </div>
  );
}
