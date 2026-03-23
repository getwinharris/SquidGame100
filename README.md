# SquidGame100

A 100-seat lottery pool game with Squid Game glass bridge aesthetics. Book seats, wait for the draw, win 97% of the pool!

![SquidGame100](assets/cover.svg)

## 🎮 Overview

SquidGame100 is a web-based betting game inspired by the Netflix series "Squid Game". Players book seats on a 10×10 glass bridge grid, and when the pool fills (100 seats) OR after 6 hours, a random winner is selected to win 97% of the total pool.

## 💰 Financial Model (3-3-3 Structure)

| Action | Fee | User Gets/Pay |
|--------|-----|---------------|
| **Top-up** | 3% | Pay $1.03 → Get $1.00 credit |
| **Pool Draw Rake** | 3% | Winner receives 97% of pool |
| **Withdrawal** | 3% (min $1.20) | User receives 97% of amount |

## ⏱️ Draw System

- **Pool Filled**: When all 100 seats are booked, immediate draw
- **Timer Expired**: Every 6 hours, draw happens regardless of seats filled
- Partial pools (less than 100 seats) still have draws - winner gets 97% of whatever was collected

## 🏗️ Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (PWA), React 18, TypeScript, Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL 14+ |
| Payments | dLocal (GPay/UPI) |
| Domain | https://squidgame100.cloud |

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- PostgreSQL 14+

### 1. Clone the Repository

```bash
git clone https://github.com/getwinharris/SquidGame100.git
cd SquidGame100
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

### 4. Start Services

```bash
# API (Terminal 1)
cd apps/api && npm run dev

# Web (Terminal 2)
cd apps/web && npm run dev
```

## 🌐 Deployment

### DNS Configuration

Add A record at your domain registrar:
- **Type**: A
- **Name**: @ (or squidgame100)
- **Value**: YOUR_VPS_IP
- **TTL**: 300

### VPS Sites (Existing)
- bapx.in
- indoglobalservices.in

These sites are NOT affected by this deployment.

## 📁 Project Structure

```
squidgame100/
├── apps/
│   ├── web/              # Next.js PWA Frontend
│   └── api/              # Express API Backend
├── packages/
│   ├── shared/           # Shared types & constants
│   └── db/               # Database schema
├── deployment/           # Nginx configs
├── assets/               # Images & SVGs
├── SPEC.md              # Technical specification
└── README.md            # This file
```

## 🎨 UI Reference

![UI Reference](apps/web/public/ui-reference.png)

### Color Palette

| Element | Hex |
|---------|-----|
| Primary Orange | #FF4900 |
| Background Dark | #0D0D0D |
| Tile Available | #2A2A2A |
| Gold | #FFD700 |
| Success Green | #00D26A |

## 📄 License

MIT License
