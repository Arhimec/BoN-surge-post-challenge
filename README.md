```
███████╗██╗   ██╗██████╗ ███████╗██████╗ ██████╗  █████╗ ██████╗ ███████╗██████╗ ███████╗ █████╗ ██████╗ ███████╗
██╔════╝██║   ██║██╔══██╗██╔════╝██╔══██╗██╔══██╗██╔══██╗██╔══██╗██╔════╝██╔══██╗██╔════╝██╔══██╗██╔══██╗██╔════╝
███████╗██║   ██║██████╔╝█████╗  ██████╔╝██████╔╝███████║██████╔╝█████╗  ██████╔╝█████╗  ███████║██████╔╝███████╗
╚════██║██║   ██║██╔═══╝ ██╔══╝  ██╔══██╗██╔══██╗██╔══██║██╔══██╗██╔══╝  ██╔══██╗██╔══╝  ██╔══██║██╔══██╗╚════██║
███████║╚██████╔╝██║     ███████╗██║  ██║██║  ██║██║  ██║██║  ██║███████╗██║  ██║███████╗██║  ██║██║  ██║███████║
╚══════╝ ╚═════╝ ╚═╝     ╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝
```

# 🐻 SuperRareBears

### Battle of Nodes — Guild Wars · Challenge 2: Supernova Surge

![Network](https://img.shields.io/badge/Network-MultiversX%20Supernova-23A1F1?style=for-the-badge)
![Chain](https://img.shields.io/badge/Chain%20ID-B-00D4FF?style=for-the-badge)
![Block Time](https://img.shields.io/badge/Block%20Time-600ms-00FF88?style=for-the-badge)
![Wallets](https://img.shields.io/badge/Wallets-1000-FF6B35?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-purple?style=for-the-badge)

---

## ⚡ What Is This

**SuperRareBears'** high-throughput transaction toolkit for [Battle of Nodes Guild Wars](https://bon.multiversx.com/guild-wars) — Challenge 2: **Supernova Surge**.

The Supernova upgrade dropped block times from **6 seconds → 600 milliseconds** (10× faster). This toolkit pushes that to the limit: **1,000 concurrent wallets**, mempool-aware nonce pipelining, and a **live TPS dashboard** for real-time monitoring.

---

## 🏆 Challenge Overview

| Parameter        | Value                                    |
|------------------|------------------------------------------|
| 🌐 Network      | Post-Supernova MultiversX shadow fork    |
| ⏱ Block time    | **600ms** (was 6s in Challenge 1)        |
| 💼 Wallets      | **1,000** unique sending wallets         |
| 🎯 Milestone    | 2,500,000 transactions                   |
| 🏁 Window A     | 16:00 – 16:30 UTC · 2,000 EGLD budget   |
| 🏁 Window B     | 17:00 – 17:30 UTC · 500 EGLD budget     |

---

## 🔢 Configuration

```
Wallets         :   1,000
Gas per tx      :   50,000 (minimum — no data field)
Cost per tx     :   0.00005 EGLD
Mempool window  :   96 nonces (node limit: ~100)
Batch size      :   100 txs per POST
Stats server    :   http://localhost:8420/stats
```

---

## 🚀 Quick Start

### Prerequisites

```
go 1.22+
```

### 1. Generate Wallets

```bash
go run generate_wallets.go
```

Outputs:
- `wallets.json` — 1,000 private keys (**keep secret, never commit**)
- `addresses.json` — 1,000 bech32 wallet addresses

### 2. Build

```bash
go build -o bon-surge main.go
```

**Windows:**
```powershell
go build -o bon-surge.exe main.go
```

### 3. Fund Wallets

Run at **15:45 UTC** when the guild leader wallet receives EGLD:

```bash
./bon-surge fund
```

Default: **2.5 EGLD** per wallet. Custom amount:

```bash
./bon-surge fund 4000000000000000000   # 4 EGLD per wallet
```

### 4. Spam — Window A

Run at **16:00 UTC**:

```bash
./bon-surge spam <leader_address> 1800 "Window A"
```

### 5. Spam — Window B

Run at **17:00 UTC**:

```bash
./bon-surge spam <leader_address> 1800 "Window B"
```

---

## 📊 TPS Dashboard

The spam command automatically starts a stats server on `http://localhost:8420/stats`.

The included React dashboard (`tps-dashboard.jsx`) provides:
- Real-time TPS counter
- Peak/average rate tracking
- 2.5M milestone progress bar
- TPS-over-time chart
- Active wallet count
- Countdown timer

---

## 🏗 Architecture

```
leader.pem
    │
    ▼  fund (2.5 EGLD × 1,000)
┌───────────────────────────────────────────────────────┐
│  1,000 Sending Wallets                                │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐                 │
│  │ W001 │ │ W002 │ │ W003 │ │ W004 │ ... × 1000      │
│  └──┬───┘ └──┬───┘ └──┬───┘ └──┬───┘                 │
└─────┼────────┼────────┼────────┼─────────────────────┘
      │        │        │        │
      ▼        ▼        ▼        ▼
   MoveBalance txs (1 attoEGLD each)
      │        │        │        │
      └────────┴────────┴────────┘
               │
               ▼
        leader address  ← receives tiny amounts back
        fees burned     ← counted for your score
```

### Nonce Pipeline

Each wallet goroutine maintains a sliding window of **96 pending nonces**:

```
confirmed nonce: 1000
send nonce:      1096  ← 96 ahead (mempool window full)
                  │
                  ▼
           poll on-chain nonce
           wait for confirmation
           refill window → repeat
```

1,000 wallets × 96 nonces = **96,000 transactions in flight** at saturation.

---

## 📁 Files

| File                   | Description                                  |
|------------------------|----------------------------------------------|
| `main.go`              | Core toolkit — `fund` and `spam` commands    |
| `generate_wallets.go`  | Generates 1,000 ed25519 keypairs             |
| `tps-dashboard.jsx`    | React TPS dashboard (polls stats server)     |
| `addresses.json`       | 1,000 wallet addresses (safe to commit)      |
| `wallets.json`         | ⚠️ Private keys — **gitignored**            |
| `leader.pem`           | ⚠️ Guild leader key — **gitignored**        |

---

## 🔗 Links

| Resource              | URL                                                        |
|-----------------------|------------------------------------------------------------|
| 🏟 Guild Wars Portal | [bon.multiversx.com/guild-wars](https://bon.multiversx.com/guild-wars) |
| 🔍 Explorer          | [bon-explorer.multiversx.com](https://bon-explorer.multiversx.com)     |
| 📡 API               | [api.battleofnodes.com](https://api.battleofnodes.com/docs)           |
| 🐻 Guild             | SuperRareBears                                             |

---

**SuperRareBears** · Battle of Nodes Guild Wars 2026

*Built for speed. Optimized for Supernova. 1,000 wallets deep.*
