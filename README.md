# Dimanov Guest Info App

A modern **Next.js 16 app** to collect guest information for the Dimanov apartments. Supports multiple guests, Bulgarian/foreign forms, dark/light theme toggle, and stores data in **Firebase Firestore**.

## Features

- Multi-guest form with dynamic “Submit & Next” flow
- Bulgarian and English forms with translation support
- Dark/light theme toggle
- Firebase Firestore integration for storing guest information
- Guests listing with filter by apartment
- Thank-you page after final submission
- Responsive design with mobile-friendly forms

---

## 🛠 Technologies Used

- [Next.js 16](https://nextjs.org/) – React framework for full-stack apps
- [TypeScript](https://www.typescriptlang.org/) – Type-safe JavaScript
- [Tailwind CSS](https://tailwindcss.com/) – Utility-first styling
- [Firebase Firestore](https://firebase.google.com/docs/firestore) – Cloud database
- [Vercel](https://vercel.com/) – Deployment platform

---

## Prerequisites

- [Node.js](https://nodejs.org/) 20.9 or newer (required by Next.js 16)
- npm (bundled with Node.js)
- A Firebase project with Firestore enabled and a service account key

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Create a `.env.local` file in the project root:

   ```env
   # Full service account JSON (single line) from Firebase Console
   # Project settings -> Service accounts -> Generate new private key
   FIREBASE_SERVICE_ACCOUNT_KEY_JSON={"type":"service_account","project_id":"...","private_key":"..."}

   # Code used to access the admin area
   ADMIN_ACCESS_CODE=your-secret-code

   # SMTP account used to email the check-in information to guests
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=you@example.com
   SMTP_PASS=your-app-password
   SMTP_FROM=Dimanov Apartments <you@example.com>
   ```

   | Variable                            | Description                                              |
   | ----------------------------------- | -------------------------------------------------------- |
   | `FIREBASE_SERVICE_ACCOUNT_KEY_JSON` | Firebase Admin service account credentials (JSON string) |
   | `ADMIN_ACCESS_CODE`                 | Access code for the admin pages and protected API routes |
   | `SMTP_HOST` / `SMTP_PORT` | SMTP server used to send emails (port defaults to 587) |
   | `SMTP_USER` / `SMTP_PASS` | SMTP credentials |
   | `SMTP_FROM` | Optional sender address (defaults to `SMTP_USER`) |

   Never commit `.env.local` or the service account key.

3. **Start the development server**

   ```bash
   npm run dev
   ```

   The app is available at [http://localhost:3000](http://localhost:3000) with hot reload.

## Available Commands

| Command         | Description                                            |
| --------------- | ------------------------------------------------------ |
| `npm run dev`   | Start the development server on port 3000              |
| `npm run build` | Create an optimized production build                   |
| `npm run start` | Serve the production build (run `npm run build` first) |
| `npm run lint`  | Run ESLint on the project                              |

To use a different port:

```bash
npm run dev -- -p 3001
```

## Production Build

```bash
npm run build
npm run start
```

## Project Structure

```
app/            Next.js App Router pages and API routes
  admin/        Admin area (dashboard, bookings, guests, earnings, expenses, calculation)
  api/          Route handlers (admin verify, bookings, calculations, earnings, expenses, guests)
  context/      Language and apartment React contexts
  guests/       Guest check-in form
  rules/        House rules
  wifi/         Wi-Fi information
  contacts/     Contact information
  thank-you/    Page shown after final submission
components/     Reusable UI components
lib/            Data access helpers and Firebase Admin setup
public/         Static assets (apartment images, flags)
styles/         Theme styles
```

## Deployment

The app is designed to be deployed on [Vercel](https://vercel.com/). Import the repository, add the environment variables listed above in the project settings, and deploy. Every push to the main branch triggers a new deployment.
