# Trackoon

Mobile-first financial tracker for freelancers, small business owners, and individuals.

## Tech Stack

| Layer | Choice |
|-------|--------|
| Mobile | React Native + Expo (bare workflow) |
| Language | TypeScript |
| Local DB | WatermelonDB |
| Cloud | Supabase (PostgreSQL + Auth + Realtime) |
| Sync | WatermelonDB Sync Protocol + Supabase |
| State | Zustand |
| Navigation | React Navigation v7 |
| CI/CD | GitHub Actions + Expo EAS |

## Prerequisites

- Node.js 20+
- npm 10+
- Expo CLI (`npm install -g expo-cli`)
- EAS CLI (`npm install -g eas-cli`)
- iOS Simulator (macOS) or Android Studio

## Setup

1. **Clone and install**

```bash
git clone <repo-url>
cd trackoon
npm install
```

2. **Configure environment**

```bash
cp .env.example .env
```

Edit `.env` with your Supabase project credentials:
- `EXPO_PUBLIC_SUPABASE_URL` — from Supabase dashboard → Settings → API
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` — from Supabase dashboard → Settings → API

3. **Set up Supabase**

- Create a new project at [supabase.com](https://supabase.com)
- Apply the schema migrations (see `supabase/` directory)
- Enable email/password auth in Authentication → Providers

4. **Run the app**

```bash
# iOS simulator
npm run ios

# Android emulator
npm run android

# Web (limited features)
npm run web
```

## Project Structure

```
trackoon/
├── src/
│   ├── screens/
│   │   ├── auth/         # SignIn, SignUp
│   │   └── app/          # Dashboard, Transactions, Add, Profile
│   ├── navigation/       # RootNavigator, AuthStack, AppTabs
│   ├── store/            # Zustand stores (auth, transactions)
│   ├── lib/              # Supabase client, WatermelonDB setup
│   ├── types/            # Shared TypeScript types
│   └── hooks/            # Custom React hooks
├── .github/workflows/    # CI configuration
├── .env.example          # Environment variable template
├── eas.json              # Expo EAS build config
└── App.tsx               # Entry point
```

## Development Workflow

- `main` branch — production-ready code
- `develop` branch — integration branch
- Feature branches: `feat/your-feature-name`
- PR into `develop`, then `develop` → `main` for releases

## Building for Distribution

```bash
# Install EAS CLI
npm install -g eas-cli

# Login
eas login

# Build for preview (internal testing)
eas build --profile preview --platform all

# Build for production
eas build --profile production --platform all
```

## Architecture Decisions

See [ADR-001](https://github.com/<org>/trackoon) for the full technical stack decision and rationale.
