# The Travel Diaries

Premium travel booking website and operations platform.

## Local setup

1. Copy `.env.example` to `.env` and `backend/.env` if needed.
2. Start databases:

```bash
docker compose up -d postgres redis
```

3. Install, migrate, and seed:

```bash
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
```

4. Run the apps:

```bash
npm run dev:backend
npm run dev:frontend
```

- Website: http://localhost:5173
- API health: http://localhost:4000/api/v1/health
- API ready: http://localhost:4000/api/v1/ready

Local Super Admin (development only):

- Email: `workwiththetraveldiaries@gmail.com`
- Password: `ChangeMeNow!23`

Change this password before any shared or production use.

## Business contacts

Owner: Amit Kumar  
Phone / WhatsApp: +91 91033 69258  
Support: workwiththetraveldiaries@gmail.com  
Default advance: ₹1,000 per person

## Tests

```bash
npm run test:coverage
```

Coverage must stay above 95% for backend and frontend statements and lines.

## Social login

Create OAuth apps for Google, Facebook, and Instagram, then set the matching keys in `.env`.

Authorized redirect URIs:

- `http://localhost:4000/api/v1/auth/oauth/google/callback`
- `http://localhost:4000/api/v1/auth/oauth/facebook/callback`
- `http://localhost:4000/api/v1/auth/oauth/instagram/callback`

Until those keys are present, the login page keeps the social buttons visible and explains that the provider is not configured yet.

Phase 1 planning is in [`docs/phase-1`](./docs/phase-1/README.md).
