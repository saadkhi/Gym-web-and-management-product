# Fit Tribe Health & Fitness

Gym website and management dashboard. The application is in [armstrong-gym-management-system](./armstrong-gym-management-system/).

## Local development

Use Node.js 22 and PostgreSQL. For the included Docker database, start Docker first.

```bash
cd armstrong-gym-management-system
npm ci
cp .env.example .env
```

Configure the database connection and other required values in `.env` using the [application setup guide](./armstrong-gym-management-system/README.md#quick-start-local). Then initialize the database and start the app.

```bash
npm run db:init
npm run dev
```

The frontend runs at http://localhost:5173. The API runs on port 3001.

For Docker setup, deployment and available scripts, see the [application README](./armstrong-gym-management-system/README.md).
