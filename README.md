# QuickForms

A lightweight form builder for creating, sharing and collecting responses.

## Features
- Build forms with short text, long text, email, number, select and checkbox fields.
- Mark fields required and edit labels/options.
- Preview forms before publishing.
- Share a portable form link (form schema is encoded in the URL fragment).
- Collect responses in the browser and export CSV.
- Responsive dashboard with no external service required.

## Run locally
```bash
npm install
npm run dev
```

## Data note
This first release stores submissions in the browser that receives them. It does not provide cross-device response syncing, user accounts or a central database. A production multi-user release should connect Supabase and add server-side validation and abuse protection.

## Deploy
Import this repository into Vercel. Framework preset: Vite. Build command: `npm run build`. Output directory: `dist`.
