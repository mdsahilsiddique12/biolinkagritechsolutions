# BioLink Agritech Solutions — B2B Telecalling CRM & AI Pitch Assistant

Lightweight, high-contrast, zero-build web application built with HTML5, CSS3, and Vanilla JavaScript for fast performance on older laptops and mobile browsers.

## Features Implemented
- **Products & Pre-Loaded Lab Test Sheets**: `Solid FOM` (Organic Carbon > 14%, Moisture < 25%, pH 6.5–8.0, C:N < 20:1), `Corn DDGS`, `Rice DDGS`, `Molasses`, and `Sea Buckthorn`.
- **Google Drive Cloud Sync & Audio Storage**:
  - Connects via Google Identity Services OAuth2 (`drive.file` scope) to auto-create `BioLink_Agritech_CRM/biolink_crm_leads.json` and `BioLink_Agritech_CRM/Call_Recordings/`.
  - Automatically syncs every added/edited lead, outcome tag, note, follow-up date, and CSV import to Google Drive.
  - Uploads `.mp3` / `.m4a` / `.wav` call recordings directly into Google Drive and streams them inline in the browser's `<audio>` player.
- **Authentication & Access Control**: Supports Google Sign-In via Firebase Auth OR Google Drive OAuth with an authorized agent/admin email allowlist, plus zero-config Local/Demo sign-in for immediate testing.
- **Two-Pane Agent Calling Dashboard**:
  - **Left Pane**: Mandatory Pitch Checklist (Product, Quoted Rate, MOQ 15 Tonnes, Transport Terms), Lab Test Sheet viewer with 1-click **Send Specs via WhatsApp**, and **Generate AI Call Script & Q&A** (Hinglish, Hindi, or English) powered by the Google Gemini API (with smart offline fallback if no key is configured).
  - **Right Pane**: 1-click color-coded outcome buttons (`Positive`, `Follow-up Needed`, `Negative`, `No Answer`, `Wrong Number`), audio recording upload + Google Drive link input with inline `<audio>` player, call notes, and next follow-up date.
- **Top Filter Bar & Bulk CSV Import/Export**: Filter leads by Call Status, Product, Follow-up Date (`Today`, `Overdue`, `Upcoming`, or exact date), search, import bulk customer lists via CSV, and export full CRM records to CSV.

## Quick Start
1. **Run Locally**:
   - `node server.cjs` (serves at `http://localhost:8123/`).
2. **Connect Google Drive (Database + Audio Recordings)**:
   - In Google Cloud Console, enable **Google Drive API** and create an **OAuth 2.0 Client ID (Web Application)** with Authorized JavaScript Origins including `http://localhost:8123` and your live Netlify/Vercel URL.
   - Open **Settings** in the app, paste your **Google OAuth Client ID**, and click **Connect & Sync Drive Now** (or use **Sign in & Sync with Google Drive** on the login card).
3. **Connect Google Gemini API (Free Tier)**:
   - Get a free key from Google AI Studio (`aistudio.google.com`) and paste it in **Settings**.
4. **Optional Firebase (Multi-Agent Real-Time Firestore)**:
   - Enable **Authentication (Google Provider)**, **Firestore Database**, and **Storage**, deploy `firestore.rules` and `storage.rules`, and paste your `firebaseConfig` snippet in **Settings**.
5. **Deploy (`etelecom` Branch)**:
   - Deploy the `etelecom` branch of `https://github.com/mdsahilsiddique12/biolinkagritechsolutions.git` directly to Netlify (`netlify.toml` publishes `.`) or Vercel without affecting the `main` branch.
