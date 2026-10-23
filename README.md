1. CollabSpace

CollabSpace is a full-stack team collaboration platform that brings workspaces, Kanban task boards, and shared Markdown notes into one application.

2. Features

- User registration and login
- Workspace creation and collaboration
- Kanban boards and task management
- Markdown note creation and editing
- Real-time communication using Socket.IO
- API request validation and database persistence

3. Tech Stack

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS
- **Backend:** Node.js, Express.js, TypeScript
- **Database:** PostgreSQL, Prisma ORM
- **Real-time:** Socket.IO
- **Authentication:** JWT and password hashing
- **Validation:** Zod
- **Build tooling:** npm workspaces and Turborepo

4. Project Structure

```text
collabspace/
├── apps/
│   ├── web/          # Next.js frontend
│   └── api/          # Express API and Socket.IO
├── packages/
│   └── types/        # Shared TypeScript types
├── docs/
│   └── screenshots/
├── .env.example
└── package.json
```

5. Prerequisites

- Node.js and npm
- PostgreSQL
- Git

6. Local Setup

7. A. Clone the repository

```bash
git clone https://github.com/RookieCoder2004/collabspace.git
cd collabspace
npm ci
```

8. B. Configure environment variables

Create `apps/api/.env` and `apps/web/.env.local` using `.env.example` as a reference.

Configure the PostgreSQL connection string, unique JWT secrets, frontend URL, and frontend API/socket URLs for your local environment.

Never commit actual credentials.

9. C. Set up the database

Start PostgreSQL, create the `collabspace` database, and configure `DATABASE_URL`.

Run:

```bash
npm run db:push
```

If the project requires seed data, inspect `apps/api/prisma/seed.ts` and then run:

```bash
npm run db:seed
```

10. D. Start the development servers

```bash
npm run dev
```

The frontend is configured for `http://localhost:3000`, and the API defaults to port `4000`.

11. Screenshots

Add screenshots of the actual application here after testing the frontend.

12. Architecture

The Next.js frontend communicates with the Express API for authentication and data operations. Prisma connects the backend to PostgreSQL. Socket.IO supports real-time events between connected clients.

13. Security

- Keep `.env` files out of version control.
- Use unique, strong secrets.
- Validate API requests and enforce resource-level authorization.
- Never expose private credentials in frontend code.

14. Limitations

Document any incomplete features, known bugs, and setup requirements here.

15. Author

**Anshul Tickoo**