# SquidGame100_v1 - Technical Specification

## Project Overview

**Project Name:** SquidGame100
**Domain:** https://squidgame100.cloud
**Version:** v1.0.0
**Concept:** A 100-seat lottery pool game with Squid Game glass bridge aesthetics and cinema ticket numbering (000-099).

## UI Reference

The UI design is based on the following reference:
- **Reference Image**: `apps/web/public/ui-reference.png`
- **Cover SVG**: `assets/cover.svg`

### Design Principles
- Dark theme (#0D0D0D to #1A1A1A) matching reference image
- 10×10 grid resembling cinema ticket numbering (000-099)
- Primary Orange (#FF4900) for booked seats and buttons
- Dark tile background (#2A2A2A) with subtle borders (#3D3D3D)
- Gold (#FFD700) for prize/winning elements
- Green (#00D26A) for success states
- Rush mode with red (#FF073A) danger edges when seats run low

### Color Palette (from UI Reference)

| Element | Color | Hex Code |
|---------|-------|----------|
| Primary Orange | Vibrant Orange-Red | `#FF4900` |
| Primary Orange Dark | Darker Shade | `#E04200` |
| Primary Orange Light | Lighter Shade | `#FF6B33` |
| Background Dark | Near Black | `#0D0D0D` |
| Background Card | Dark Gray | `#1A1A1A` |
| Tile Available | Medium Gray | `#2A2A2A` |
| Tile Border | Gray Border | `#3D3D3D` |
| Seat Booked | Primary Orange | `#FF4900` |
| Seat Winning | Gold | `#FFD700` |
| Danger Pulse | Red | `#FF073A` |
| Success Green | Green | `#00D26A` |
| Text Muted | Gray | `#A0A0A0` |

### Typography
- **Font Family**: Rajdhani (Google Fonts) - geometric, modern
- **Weights**: 400, 500, 600, 700
- **Fallback**: system-ui, sans-serif

---

## Architecture

### Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (PWA via next-pwa), React 18, TypeScript |
| Styling | Tailwind CSS with custom Squid Game theme |
| Backend | Node.js + Express API (TypeScript) |
| Database | PostgreSQL 14+ (Self-hosted on VPS) |
| State Management | SWR for client-side data fetching |
| Update Mode | HTTP Polling / Click-driven (No WebSockets) |

### Project Structure

```
squidgame100/
├── apps/
│   ├── web/              # Next.js PWA frontend
│   │   ├── src/
│   │   │   ├── app/          # Next.js App Router pages
│   │   │   ├── components/   # React components
│   │   │   └── lib/          # API client & utilities
│   │   └── public/           # Static assets
│   └── api/              # Express API backend
│       └── src/
│           ├── routes/       # API endpoints
│           ├── services/      # Business logic
│           └── middleware/    # Auth middleware
├── packages/
│   ├── shared/           # Shared types & constants
│   └── db/               # Database schema & queries
├── deployment/           # Deployment configs
├── assets/               # Images & SVGs
├── SPEC.md              # Technical specification
└── README.md            # Project documentation
```

---

## Financial Logic

### 3-3-3 Fee Structure

| Action | Fee | User Pays/Receives |
|--------|-----|-------------------|
| **Top-up** | 3% | Pay $1.03 → Get $1.00 credit |
| **Pool Entry** | 0% | Pay exact entry fee |
| **Pool Draw Rake** | 3% | Winner receives 97% of pool |
| **Withdrawal** | 3% (min $1.20) | User receives 97% of amount |

### Entry Fee Tiers

| Pool Type | Entry Fee | Full Pool Prize (100 seats) |
|-----------|-----------|----------------------------|
| Bronze | $1.00 | $97.00 |
| Silver | $5.00 | $485.00 |
| Gold | $10.00 | $970.00 |
| Platinum | $25.00 | $2,425.00 |

---

## Database Schema

### Tables

#### 1. users
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone VARCHAR(20) UNIQUE NOT NULL,
  wallet_balance DECIMAL(12,2) DEFAULT 0.00,
  upi_id VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 2. pools
```sql
CREATE TABLE pools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_fee DECIMAL(10,2) NOT NULL,
  seat_count INTEGER DEFAULT 0,
  status VARCHAR(20) DEFAULT 'active',
  winner_id UUID REFERENCES users(id),
  prize_amount DECIMAL(12,2),
  draw_triggered_by VARCHAR(20) DEFAULT 'timer',
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  draw_at TIMESTAMP,
  ended_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 3. seats
```sql
CREATE TABLE seats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pool_id UUID REFERENCES pools(id) ON DELETE CASCADE,
  seat_number INTEGER NOT NULL CHECK (seat_number >= 0 AND seat_number <= 99),
  user_id UUID REFERENCES users(id),
  status VARCHAR(20) DEFAULT 'available',
  booked_at TIMESTAMP,
  UNIQUE(pool_id, seat_number)
);
```

#### 4. withdrawals
```sql
CREATE TABLE withdrawals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  amount DECIMAL(12,2) NOT NULL,
  fee DECIMAL(12,2) NOT NULL,
  final_payout DECIMAL(12,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  dlocal_batch_id VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  processed_at TIMESTAMP
);
```

#### 5. transactions
```sql
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  type VARCHAR(20) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  balance_after DECIMAL(12,2) NOT NULL,
  reference_id UUID,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## Draw System

### Draw Triggers

| Trigger | Condition | Priority |
|---------|-----------|----------|
| **Pool Filled** | seat_count = 100 | Immediate |
| **Timer Expired** | 6 hours since start | Scheduled |

### Timer Logic
- Each pool has `draw_at = started_at + 6 hours`
- Scheduler runs every 30 seconds to check expired pools
- If `now() >= draw_at AND seat_count > 0 AND status = 'active'`: trigger draw
- Minimum 1 seat required for draw

### Draw Algorithm

```typescript
async function executeDraw(poolId: string, trigger: string) {
  const pool = await getPool(poolId);
  const seats = await getBookedSeats(poolId);

  // Pick random winner
  const randomIndex = Math.floor(Math.random() * seats.length);
  const winnerSeat = seats[randomIndex];
  const winnerId = winnerSeat.user_id;

  // Calculate prize (97% of pool)
  const totalPool = pool.seat_count * pool.entry_fee;
  const rake = totalPool * 0.03;
  const prize = totalPool - rake;

  // Atomic transaction
  await db.transaction(async (trx) => {
    await trx.pools.update({
      status: 'closed',
      winner_id: winnerId,
      prize_amount: prize,
      ended_at: new Date()
    }).where({ id: poolId });

    await trx.users.increment('wallet_balance', prize).where({ id: winnerId });

    await trx.transactions.insert({
      user_id: winnerId,
      type: 'pool_payout',
      amount: prize,
      balance_after: newBalance,
      reference_id: poolId
    });

    // Create new pool
    await trx.pools.insert({
      entry_fee: pool.entry_fee,
      started_at: new Date(),
      draw_at: new Date(Date.now() + 6 * 60 * 60 * 1000),
      status: 'active'
    });
  });
}
```

---

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register with phone |
| POST | /api/auth/login | Login with phone + OTP |

### User
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/user/me | Get current user profile |
| PUT | /api/user/upi | Update UPI ID |

### Wallet
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/wallet/balance | Get wallet balance |
| POST | /api/wallet/topup | Create dLocal topup order |
| POST | /api/wallet/withdraw | Request withdrawal |

### Pool
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/pools/active | Get current active pool |
| GET | /api/pools/:id | Get pool details with seats |
| POST | /api/pools/book | Book a seat |
| GET | /api/pools/history | Get user's pool history |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/admin/stats | Get platform stats |
| GET | /api/admin/pools | List all pools |
| POST | /api/admin/pools/:id/draw | Force draw |

---

## UI Specification

### 10x10 Glass Bridge Grid

#### Visual Design

| Element | Specification |
|---------|--------------|
| Grid Layout | 10 columns × 10 rows = 100 tiles |
| Tile Size | Responsive: 32px-48px based on viewport |
| Gap | 4px between tiles |
| Numbering | 000-099 (cinema ticket style) |
| Container | Rounded 16px card with border |

#### Color States

| State | Background | Border | Text |
|-------|------------|--------|------|
| Available | #2A2A2A | #3D3D3D | rgba(255,255,255,0.5) |
| Hovered | #3A3A3A | #FF4900 | white |
| Booked | #FF4900 | #FF6B33 | white |
| Own Booked | #FF4900 | white (2px) | white |
| Winning | #FFD700 | white | black |

### Animations

1. **Idle State** - Subtle shimmer effect on tiles
2. **Hover** - Scale 1.05, orange glow, slight lift
3. **Booking Success** - Scale pulse (1.0 → 1.15 → 1.0)
4. **Booking Rejected** - Shake animation with red border
5. **Rush Mode (70%+ filled)** - Pulsing red border on grid
6. **Danger Mode (90%+ filled)** - Screen edge glow
7. **Draw** - Golden burst, confetti, winner reveal

---

## Payment Integration (dLocal)

### Top-up Flow
```
User → Selects amount → dLocal Pay-in (GPay/UPI)
     → Payment success → Webhook
     → Credits wallet (97% of paid amount)
```

### Withdrawal Flow
```
User → Requests withdrawal → System calculates fee (3%, min $1.20)
     → Debits wallet → dLocal Payouts API
     → Credits to UPI ID (97%)
```

---

## Admin Panel (/admin)

### Dashboard Stats
| Metric | Calculation |
|--------|-------------|
| Total Profit | Sum of all rakes collected |
| Current Float | Sum of active pool balances |
| Active Pools | Count of pools with status='active' |
| Total Users | Count of registered users |
| 24h Volume | Sum of transactions in last 24h |

---

## Deployment

### VPS Information
- **IP Address**: 72.61.244.195
- **Existing Sites**: bapx.in, indoglobalservices.in

### DNS Configuration
Add A record at domain registrar:
| Type | Name | Value | TTL |
|------|------|-------|-----|
| A | @ or squidgame100 | 72.61.244.195 | 300 |

### Nginx Configuration
```nginx
server {
    listen 80;
    server_name squidgame100.cloud;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /api {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }
}
```

### Environment Variables
```
# API (.env)
PORT=3001
DATABASE_URL=postgresql://user:pass@localhost:5432/squidgame100
JWT_SECRET=your_secret
DLOCAL_API_KEY=xxx
DLOCAL_API_SECRET=xxx

# Web (.env.local)
NEXT_PUBLIC_API_URL=https://squidgame100.cloud
```

---

## Implementation Phases

### Phase 1: Foundation ✅
- [x] SPEC.md creation
- [x] Project structure setup
- [x] PostgreSQL schema
- [x] Express API setup

### Phase 2: Core Game ✅
- [x] User registration/login (OTP)
- [x] Pool creation and management
- [x] Seat booking with animations
- [x] 6-hour timer draw system

### Phase 3: Payments
- [x] Wallet system
- [ ] dLocal top-up integration
- [ ] dLocal withdrawal integration

### Phase 4: Polish
- [x] Admin panel
- [x] Notification system
- [x] UI animations
- [ ] PWA manifest & icons
