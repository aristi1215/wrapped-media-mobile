# Wrapped Media — Driver App

> A React Native (Expo) mobile application for Wrapped Media's driver management platform. Handles driver onboarding, campaign matching, and passive GPS driving-session tracking.

---

## Overview

Wrapped Media is one of Canada's fastest-growing out-of-home (OOH) advertising companies, wrapping rideshare and delivery vehicles in brand ads across 160+ markets. This app is the primary driver-facing interface:

- **Drivers** sign up, get matched to advertising campaigns in their city, and passively log driving sessions that power impression-reporting delivered to clients.
- **GPS data** is collected every 30 seconds while a session is active, uploaded in real time, and buffered offline when connectivity is unavailable.

---

## Features

| Feature | Description |
|---|---|
| **Auth** | Email/password sign-up + sign-in via Supabase Auth. Tokens stored in device secure storage. |
| **Multi-step onboarding** | 4-step form: personal info → gig platforms → vehicle details → photo + hours |
| **Vehicle photo upload** | Camera capture or library picker, uploaded to Supabase Storage |
| **Campaign list** | Filtered by driver's city. Accept / decline campaigns. |
| **GPS tracking** | 30-second poll interval. Live map with route polyline, elapsed timer, distance, and estimated impressions. |
| **Offline GPS buffering** | Points queued in AsyncStorage while offline; batch-uploaded on reconnect. |
| **Session summary** | Total km, duration, and estimated impressions shown after each session. |
| **Profile screen** | Vehicle info, platform badges, session history, cumulative stats. |
| **Pending state** | Graceful "under review" screen while driver application is being assessed. |

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Mobile app | React Native + Expo SDK 56 | Single codebase for iOS + Android. Managed workflow for background GPS, camera, OTA updates. |
| Navigation | Expo Router (file-based) | Type-safe routing, zero-config deep links, intuitive layouts. |
| Backend / DB | Supabase (PostgreSQL + RLS) | Managed Postgres + Auth + Storage + Realtime. Row Level Security enforces per-driver access at the DB layer. |
| GPS | expo-location (background mode) | Background location permissions with battery-efficient polling. |
| Maps | react-native-maps | Cross-platform map with route polyline and dark custom style. |
| State | Zustand | Minimal, boilerplate-free global state for auth, driver, and tracking. |
| File storage | Supabase Storage | S3-compatible bucket for vehicle photos. |
| Offline | AsyncStorage | GPS point buffering while offline, flushed on reconnect. |
| Fonts | @expo-google-fonts/Inter | Consistent, legible sans-serif across platforms. |

---

## Project Structure

```
/
├── app/                        # Expo Router screens
│   ├── _layout.tsx             # Root layout (auth listener, fonts, splash)
│   ├── index.tsx               # Auth redirect gate
│   ├── (auth)/
│   │   ├── login.tsx
│   │   └── register.tsx
│   ├── (app)/                  # Authenticated tab layout
│   │   ├── _layout.tsx         # Bottom tab navigator
│   │   ├── campaigns.tsx       # Campaign list + accept/decline
│   │   ├── tracking.tsx        # GPS session tracking screen
│   │   ├── profile.tsx         # Driver profile + session history
│   │   └── pending.tsx         # Application under review
│   └── onboarding/             # Multi-step driver sign-up
│       └── index.tsx
├── components/
│   ├── ui/                     # Button, Input, Card, Badge, Spinner, Select, MultiSelect, Stepper
│   ├── CampaignCard.tsx
│   ├── SessionSummaryCard.tsx
│   └── StepIndicator.tsx
├── constants/
│   ├── theme.ts                # Colors, spacing, typography, shadows
│   └── cities.ts               # 35+ Canadian Wrapped Media markets
├── hooks/
│   └── useGPSTracking.ts       # GPS polling + offline buffering logic
├── lib/
│   ├── supabase.ts             # Supabase client (SecureStore adapter)
│   ├── offline.ts              # AsyncStorage GPS point buffer
│   └── utils.ts                # formatDuration, haversine distance, etc.
├── store/
│   ├── authStore.ts            # Zustand auth (session, user, signOut)
│   ├── driverStore.ts          # Zustand driver profile
│   └── trackingStore.ts        # Zustand GPS session state
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql   # Full DB schema + RLS + seed data
└── types/
    └── database.ts             # Full Supabase Database type schema
```

---

## Getting Started

### Prerequisites

- Node.js 22+
- Expo CLI (`npm install -g expo`)
- A Supabase project ([supabase.com](https://supabase.com))

### 1. Clone & install

```bash
git clone <repo>
cd wrapped-media-driver
npm install
```

### 2. Set up Supabase

1. Create a new Supabase project.
2. Run the migration in **Supabase SQL editor**:
   - Copy `supabase/migrations/001_initial_schema.sql` and paste it into the editor.
   - This creates all tables, RLS policies, and seed campaigns.
3. In Supabase → Settings → API, copy your **Project URL** and **anon/public key**.

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:
```
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
```

### 4. Run

```bash
# Start Expo dev server
npm start

# Or launch directly on a platform
npm run ios
npm run android
```

Scan the QR code with **Expo Go** (iOS/Android) to run on device.

---

## Database Schema

```
drivers           — driver profiles linked to auth.users
campaigns         — advertising campaigns with city targeting
driver_campaigns  — join table: which driver is on which campaign
gps_sessions      — one row per driving session
gps_points        — bulk GPS samples (lat, lng, speed, accuracy) per session
clients           — brand/client records
```

Row Level Security (RLS) is enabled on all tables. Drivers can only read/write their own data. Admin access requires a separate admin role (not included in this demo scope).

---

## App Flow

```
Launch → Auth check
  ├── No session → Login / Register
  ├── Session + no driver profile → Onboarding (4 steps)
  ├── Session + driver.status === 'pending' → Pending screen
  └── Session + driver.status === 'approved' → Main app (tabs)
        ├── Campaigns tab — available + active campaigns
        ├── Tracking tab  — start/stop GPS session, live map
        └── Profile tab   — vehicle info, session history, stats
```

---

## GPS Tracking Details

- **Poll interval**: every 30 seconds (battery-conscious; accuracy/battery tradeoff documented)
- **Data collected**: latitude, longitude, speed (km/h), accuracy (m), timestamp
- **Distance**: computed with Haversine formula between consecutive points
- **Impressions**: `total_km × impressions_per_km` (configurable, default 1,000/km)
- **Offline**: points queued in AsyncStorage, flushed on reconnect via NetInfo
- **Background mode**: configured for iOS `UIBackgroundModes: [location]` and Android `ACCESS_BACKGROUND_LOCATION`

---

## Roadmap (Post-Demo)

- Push notifications (payment confirmed, SWARM invitation, photo reminder)
- In-app photo verification (scheduled wrap condition checks)
- SWARM mode (geo-fenced route with hourly bonus pay)
- Earnings & payment history screen
- Referral system
- French language support (Quebec markets)
- Admin web tool (React + Vite, Mapbox heatmap, live vehicle dots)
- PDF campaign reports (Puppeteer server-side rendering)
