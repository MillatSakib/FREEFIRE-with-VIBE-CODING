'use client';

interface GameOverProps {
  score: number;
  kills: number;
  won: boolean;
  winnerName?: string;
  onRestart: () => void;
  onExit: () => void;
}

export default function GameOverOverlay({ score, kills, won, winnerName, onRestart, onExit }: GameOverProps) {
  return (
    <div style={{
      position:'fixed', inset:0, zIndex:200,
      background:'radial-gradient(ellipse at center, rgba(20,5,0,0.97) 0%, rgba(0,0,0,0.99) 100%)',
      display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
      fontFamily:'Rajdhani, sans-serif'
    }}>
      <div style={{ fontSize:72, marginBottom:8 }}>{won ? '🏆' : '💀'}</div>
      <h1 style={{
        fontFamily:'Orbitron', fontWeight:900, fontSize:48,
        color: won ? '#ffaa00' : '#ff3333',
        textShadow:`0 0 30px ${won ? 'rgba(255,170,0,0.6)' : 'rgba(255,50,50,0.6)'}`,
        marginBottom:12, letterSpacing:3
      }}>
        {won ? 'VICTORY!' : 'GAME OVER'}
      </h1>
      {winnerName && !won && (
        <p style={{ color:'#ffaa00', fontSize:16, marginBottom:8 }}>🏆 Winner: {winnerName}</p>
      )}
      <div style={{
        background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,150,0,0.3)',
        borderRadius:12, padding:'16px 36px', marginBottom:24, textAlign:'center'
      }}>
        <div style={{ fontSize:28, fontWeight:700, color:'#ffe066' }}>{score} pts</div>
        <div style={{ color:'#ff9999', fontSize:16 }}>💀 {kills} kills</div>
      </div>
      <div style={{ display:'flex', gap:12 }}>
        <button className="btn-fire" style={{ fontSize:16, padding:'13px 32px' }} onClick={onRestart}>
          🔄 Play Again
        </button>
        <button className="btn-outline" style={{ fontSize:14, padding:'13px 24px' }} onClick={onExit}>
          🏠 Main Menu
        </button>
      </div>
    </div>
  );
}
