# Stack Overflow Clone

A community Q&A app built with Next.js, React, Tailwind CSS, and Appwrite. Browse and search questions, filter by answer status, create an account, ask questions with tags, post answers, and switch between system-aware light and dark themes.

## Getting started

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Create a local `.env.local` file with your Appwrite project settings:

```env
NEXT_PUBLIC_APPWRITE_HOST_URL=https://cloud.appwrite.io/v1
NEXT_PUBLIC_APPWRITE_PROJECT_ID=your-project-id
APPWRITE_API_KEY=your-server-api-key
```

Keep `APPWRITE_API_KEY` private and do not expose it with a `NEXT_PUBLIC_` prefix. Configure the Appwrite database and collections using the existing setup in `src/models/server`.

Open [http://localhost:3000](http://localhost:3000) to use the app.
