# HotelInsight — Setup Guide

## Prerequisites
- Node.js 18+
- PostgreSQL 14+ (or SQL Server via `provider = "sqlserver"` in schema.prisma)

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env — set DATABASE_URL and NEXTAUTH_SECRET
```

### 3. Create database & push schema
```bash
npm run db:push
```

### 4. Seed demo data
```bash
npm run db:seed
```

### 5. Start development server
```bash
npm run dev
```

Open http://localhost:3000

---

## Demo Login

| Role    | Email                         | Password     |
|---------|-------------------------------|--------------|
| Manager | manager@grandhotel.com        | manager123   |
| Staff   | staff@grandhotel.com          | staff123     |

---

## Pages

| Route      | Description                              |
|------------|------------------------------------------|
| `/`        | Dashboard — KPIs, trend chart, peak hours |
| `/rooms`   | Room Map — 2D floor view, clickable rooms |
| `/reports` | Reports — date-range revenue breakdown   |

---

## Future Oracle Integration

The data model mirrors Oracle Hospitality's transaction structure.  
To connect to SQL Server (used by many Oracle OHIP installations):

1. Change `schema.prisma` datasource to `sqlserver`
2. Update `DATABASE_URL` to a SQL Server connection string
3. Run `npx prisma db push` to migrate

---

## Data Model

```
Hotel → Rooms → Transactions
              → Complaints
Hotel → Users (Manager / Staff)
```

Key transaction fields: `date`, `hour`, `revenue`, `type` (ROOM/FOOD/SERVICE), `roomId`
