# BioLink Agritech Solutions — B2B Telecalling CRM & AI Pitch Assistant

Lightweight, high-contrast, zero-build web application built with HTML5, CSS3, and Vanilla JavaScript for fast performance on older laptops and mobile browsers.

## Architecture (Netlify Shared Team Mode + Local Mode)
- **Netlify Shared Team Mode (Recommended for All Users)**:
  - Serverless functions in `netlify/functions/crm.js` and `netlify/functions/gemini.js` connect **all authorized calling agents and admins** to **one shared company Google Drive folder** (`BioLink_Agritech_CRM/biolink_crm_leads.json` + `Call_Recordings/`) and **one shared Gemini API key**.
  - Agents simply open the Netlify URL, click **Sign in with Google (BioLink Team Shared Drive)**, and immediately share live leads & call recordings—**zero manual settings entry required on any agent's laptop or phone**.
- **Local Mode (`node server.cjs`)**:
  - Works out of the box at `http://localhost:8123/` using `localStorage` + `IndexedDB` (with optional personal Google Drive OAuth or Firebase).

## Detailed Netlify Deployment & Shared Google Drive Setup (All Users)

### 1. Google Cloud Console Setup (One-Time)
1. Go to [Google Cloud Console](https://console.cloud.google.com/) and create/select a project.
2. **Enable Google Drive API**: `APIs & Services -> Library -> Google Drive API -> Enable`.
3. **Configure OAuth Consent Screen**:
   - `APIs & Services -> OAuth consent screen -> External`.
   - Add App Name (`BioLink Agritech CRM`), support email, and save.
   - Add **all authorized agents' & admins' Gmail addresses** under **Test users** (or publish the app).
4. **Create OAuth 2.0 Web Client**:
   - `APIs & Services -> Credentials -> + CREATE CREDENTIALS -> OAuth client ID -> Web application`.
   - Under **Authorized JavaScript origins**, add:
     - `https://<your-netlify-site>.netlify.app`
     - `http://localhost:8123`
   - Under **Authorized redirect URIs**, add:
     - `https://developers.google.com/oauthplayground` *(used once in Step 2 below to generate the Drive Refresh Token)*
   - Save and copy your **Client ID** and **Client Secret**.

### 2. Generate the Company Google Drive Refresh Token (One-Time)
1. Open [Google OAuth 2.0 Playground](https://developers.google.com/oauthplayground/).
2. Click the **Gear icon (top right)** -> check **"Use your own OAuth credentials"** -> paste your **OAuth Client ID** and **OAuth Client Secret**.
3. On the left under Step 1, enter scope:
   `https://www.googleapis.com/auth/drive.file`
   and click **Authorize APIs**.
4. Sign in with the **company Gmail account** whose Google Drive will store all CRM data and recordings, and allow access.
5. In Step 2, click **Exchange authorization code for tokens** and copy the **`Refresh token`**.

### 3. Deploy the `etelecom` Branch on Netlify
1. In Netlify Dashboard -> **Add new site -> Import an existing project -> GitHub** -> select `mdsahilsiddique12/biolinkagritechsolutions`.
2. Set **Branch to deploy**: `etelecom` *(leaves `main` untouched for your primary BioLink website)*.
   - **Build command**: *(leave empty)*
   - **Publish directory**: `.`
   - **Functions directory**: `netlify/functions`
3. Go to **Site configuration -> Environment variables** and add:
   - `GOOGLE_CLIENT_ID` = *(your OAuth Client ID)*
   - `GOOGLE_CLIENT_SECRET` = *(your OAuth Client Secret)*
   - `DRIVE_REFRESH_TOKEN` = *(refresh token from Step 2)*
   - `DRIVE_FOLDER_NAME` = `BioLink_Agritech_CRM` *(optional, or set `DRIVE_FOLDER_ID`)*
   - `AUTHORIZED_EMAILS` = `admin@gmail.com:admin, agent1@gmail.com:agent, agent2@gmail.com:agent`
   - `GEMINI_API_KEY` = *(your Google AI Studio Gemini API key)*
4. Click **Deploys -> Trigger deploy -> Deploy site**.

Every authorized agent can now open your Netlify URL, sign in with Google in 1 click, and share the same central Google Drive database, call recordings, and Gemini AI Pitch Assistant.
