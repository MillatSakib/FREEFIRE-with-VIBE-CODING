# 🔥 FreeFire 3D – Battle Royale (Next.js)

A full 3D Battle Royale game built with **Next.js 14**, **Three.js**, and **Socket.io** for real-time multiplayer.

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start both Next.js + Socket.io server together
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📁 Project Structure

```
freefire-nextjs/
├── server/
│   └── index.js              # Socket.io multiplayer server (port 3001)
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout + fonts
│   │   ├── page.tsx           # Entry point (lobby ↔ game router)
│   │   └── globals.css        # Global styles
│   ├── components/
│   │   ├── game/
│   │   │   └── GameScreen.tsx # Main 3D game loop (Three.js)
│   │   └── ui/
│   │       ├── LobbyScreen.tsx    # Main menu / room lobby
│   │       ├── HUD.tsx            # In-game HUD overlay
│   │       ├── Minimap.tsx        # Canvas minimap
│   │       └── GameOverOverlay.tsx
│   └── lib/
│       ├── types.ts           # TypeScript interfaces
│       ├── socket.ts          # Socket.io client singleton
│       ├── collision.ts       # Collision detection system
│       ├── worldBuilder.ts    # All 3D world objects
│       └── humanBuilder.ts    # Character mesh builder
```

---

## 🎮 Controls

| Key | Action |
|-----|--------|
| `WASD` / Arrow Keys | Move |
| Mouse | Look around |
| Left Click | Shoot |
| `R` | Reload |
| `Space` | Jump |
| `V` | Toggle First/Third Person camera |

---

## 🌍 World Features

- **Houses** – 14+ houses with windows, doors, roofs
- **Shops** – 3 large stores with awnings and signs  
- **Swimming Pool** – With deck, lounge chairs, ladder
- **Cars** – 10 parked cars (collide-able)
- **Forest** – 6 dense forest zones + scattered trees
- **Roads** – Main roads with dashed lines
- **Water Towers** – 4 tall structures
- **Rocks, Barrels** – Cover objects
- **Bus Stops** – With benches
- **Street Lamps** – With point lights

---

## 👥 Multiplayer

1. Enter your name
2. Click **Multiplayer** → **Create Room**
3. Share the 6-character code with friends
4. Friends enter name → **Join Room** → enter code
5. Host clicks **Start Game Now**

Features:
- Up to 10 players per room
- Real-time position sync (50ms)
- Bullet sync
- Kill feed & damage
- Last player standing wins

---

## 🚀 Deployment (Vercel + Railway)

### Frontend (Vercel):
```bash
# Set environment variable in Vercel:
NEXT_PUBLIC_SOCKET_URL=https://your-socket-server.railway.app
```

### Socket Server (Railway / Render):
```bash
# Deploy the /server/index.js as a Node.js service
# Port: 3001
```

---

## ⚙️ Environment Variables

```env
NEXT_PUBLIC_SOCKET_URL=http://localhost:3001   # Socket server URL
SOCKET_PORT=3001                                # Socket server port
```
