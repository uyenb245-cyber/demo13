# Smart Library Management System

A full-featured library management platform with multi-role access (Admin, Librarian, User).

## Quick Start (Development)

```bash
npm install
npm run dev
# → http://localhost:3000
```

## Production Build & Run

```bash
npm install
npm run build   # compiles to dist/
npm start       # serves dist/ via Express on PORT (default 3000)
```

## Demo Accounts

| Role       | Username    | Password  |
|------------|-------------|-----------|
| Admin      | `admin`     | `admin123`|
| Librarian  | `librarian` | `lib123`  |
| Member     | `member`    | `mem123`  |

## Tech Stack

- **Frontend**: React 19 + TypeScript + Tailwind CSS v4
- **Bundler**: Vite 6
- **Server**: Express (static file serving for production)
- **State**: React Context + localStorage (client-side only)
- **Icons**: Lucide React

## Project Structure

```
src/
├── App.tsx                    # Root + hash-based router + role guards
├── main.tsx                   # React entry point
├── types.ts                   # TypeScript domain interfaces
├── data.ts                    # Seed data (INITIAL_STATE)
├── context/
│   └── DatabaseContext.tsx    # Global state + all business logic
├── utils/
│   └── security.ts            # generateId, validation helpers
└── components/
    ├── LandingPage.tsx        # Public home/catalog (no auth required)
    ├── AuthPage.tsx           # Login + register
    ├── ChangePasswordPage.tsx # First-login password change
    ├── UserPortal.tsx         # Member: browse, borrow, fines
    ├── LibrarianPortal.tsx    # Librarian: approve requests, process returns
    └── AdminPortal.tsx        # Admin: user management, system config
```

## Notes

- Data persists in `localStorage` (client-only, single browser)
- No backend API — suitable for demo/local use
- To reset all data: clear `smart_library_db` from localStorage
