# Guardian

Health Budget Guardian: a mobile app that keeps your pantry, meals, workouts and grocery budget in one place, with an AI assistant that actually knows what's in your fridge.

## What's inside

```
frontend/   Expo / React Native app (Redux store, 30+ screens)
backend/    Express 5 + TypeScript API, PostgreSQL, Redis
```

Main features:

- Pantry tracking with barcode scanning and food-photo recognition
- Pantry Chef: recipes built from what you already have, with voice-guided cooking mode
- Weekly meal plans and smart grocery lists tied to a budget
- Workouts, wearable sync and a progress dashboard
- Conversational onboarding and an in-app AI chat (Gemini)

## Running it locally

Backend:

```bash
cd backend
cp .env.example .env        # set DB_*, REDIS_URL, GEMINI_API_KEY
docker compose up -d        # Postgres + Redis
npm install
npm run dev                 # http://localhost:3000
```

Frontend:

```bash
cd frontend
npm install
npx expo start
```

Point the app at your machine's IP in `frontend/src/constants` if you're testing on a physical device.

## Tests

```bash
cd backend && npm test
```
