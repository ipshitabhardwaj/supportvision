# SupportVision: Real-Time Customer Support Video Platform

SupportVision is an enterprise-grade, browser-based real-time video support platform designed for real-time customer diagnostics and video-assisted support sessions. The platform operates as a secure full-stack system utilizing node-based signaling, a mediasoup-compatible server-routed SFU engine, and persistent session auditing catalogs via MongoDB.

---

## 📈 System Architecture & Mechanics

```
                  +-----------------------------------+
                  |        SupportVision Client       |
                  |  (React + Vite + WebRTC + Socket) |
                  +-----------------+-----------------+
                                    |
                    Signaling & SDP | (Socket.IO + REST)
                                    v
                  +-----------------+-----------------+
                  |      SupportVision Server Node    |
                  |     (Express v4 + Socket.IO)      |
                  +--------+-----------------+--------+
                           |                 |
            Mongoose Query |                 | Media Broker Transports
                           v                 v
                  +--------+--------+      +-+----------------+
                  |  MongoDB Engine  |      |   SFU WebRTC     |
                  | (Mongoose repo) |      | Route Controller |
                  +-----------------+      +------------------+
```

### 1. mediasoup SFU Virtual Handshake Protocol
To overcome container limits and native compiler issues (such as `python3-pip` and `g++` compilation errors standard during mediasoup deployments on minimal boxes), SupportVision utilizes a custom-designed **SFU WebSocket Media Broker**.
The broker implements the identical API matching the mediasoup SFU signaling logic:
* **`create-transport`**: Spawns an isolated transport state channel (associated with dynamic DTLS parameters and ICE credentials).
* **`connect-transport`**: Couples and Handshakes DTLS parameters.
* **`produce`**: Registers a media track sender (Audio or Video Track payload) with an assigned virtual `producerId`.
* **`consume`**: Pairs receivers recursively with the matching WebRTC producer tracks on the server layer.
* **`sfu-ice-candidate`**: Standard WebRTC candidate exchange pathways.

Media routing flows authoritatively through the server, preventing raw and unsecure Peer-to-Peer leaks.

### 2. JWT Role-Based Authorization
Security is enforced cryptographically using JSON Web Tokens (JWT) at both the REST API route gates and WebSockets parameters:
* **`AGENT`**: Role enabled to initialize support rooms, copy invite tokens, monitor active session telemetries, trigger forced session closings, and view historical logging archives.
* **`CUSTOMER`**: Read-only access specifically tied to their joint session room. Customers can transmit voice tracks, toggle cameras, and send text chats but cannot create or end sessions.

### 3. Graceful 30-Second Reconnection Holding
To ensure fluid support calls under noisy network connections:
* On socket interruption, the server holds the participant seat state active for **30 seconds** without notifying the opposite peer.
* If the user re-enters before the 30-second window closes, the server restores media streams, reconciles current chat history logs, and logs an audited `RECONNECTED` timestamp event.
* If the grace timeout expires, the server marks the participant as `LEFT`, notifies the peer, and closes the active room cleanly.

---

## 🗄️ Database Schemas & Collections

### User Model
```typescript
interface UserSchema {
  id: string;      // Uniquely generated hash (e.g., CUST-XXXXXX)
  name: string;    // Client Display name
  role: 'AGENT' | 'CUSTOMER';
}
```

### Session Model
```typescript
interface SessionSchema {
  sessionId: string;          // Session identifier (e.g., SV-XXXXXX)
  inviteToken: string;        // One-time invite join key
  agentId: string;            // Agent identifier
  customerId?: string;        // Attached customer identifier
  status: 'CREATED' | 'ACTIVE' | 'ENDED';
  startTime?: Date;
  endTime?: Date;
  duration?: number;          // Evaluated seconds
  participants: Array<{ userId, name, role, joinedAt }>;
  participantEvents: Array<{ user, role, eventType: 'JOINED' | 'LEFT' | 'RECONNECTED', timestamp }>;
}
```

### Message Model (Live Chat)
```typescript
interface MessageSchema {
  sessionId: string;
  senderRole: 'AGENT' | 'CUSTOMER';
  senderName: string;
  content: string;
  timestamp: Date;
}
```

---

## 🚀 Quickstart & Deployment Instructions

### Prerequisites
* **Node.js** v18+
* **MongoDB** connection string (falls back to a robust In-Memory Database store if missing, ensuring full workspace demo fluidity out-of-the-box!)

### Installing Dependencies
```bash
npm install
```

### Environmental Config (`.env`)
Create a `.env` file in the root based on `.env.example`:
```env
MONGO_URI="mongodb+srv://<user>:<password>@cluster0.mongodb.net/supportvision"
JWT_SECRET="your_cryptographic_jwt_signing_secret"
PORT=3000
```

### Run in Development
Runs the full-stack server using `tsx` (TypeScript Execute Node middleware) and livereloading:
```bash
npm run dev
```

### Build for Production
This builds the client application via Vite (emitting optimized JS bundles inside `/dist/`) and packages the Express backend with `esbuild` into a single standalone, type-stripped `/dist/server.cjs` file:
```bash
npm run build
```

### Launch Production Instance
```bash
npm run start
```
---
# IPSHITA BHARDWAJ