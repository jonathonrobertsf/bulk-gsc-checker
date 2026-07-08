# Setup Guide

## 1. Create a `.env.local` file

In the `bulk-gsc-checker` folder, create a file called `.env.local` with:

```
AUTH_SECRET=<generate with: openssl rand -base64 32>
AUTH_GOOGLE_ID=<your Google OAuth Client ID>
AUTH_GOOGLE_SECRET=<your Google OAuth Client Secret>
```

## 2. Set up Google Cloud Project

1. Go to https://console.cloud.google.com/
2. Create a new project (or select an existing one)
3. Enable these APIs:
   - **Google Search Console API**
   - **Web Search Indexing API**
4. Go to **APIs & Services → OAuth consent screen**
   - Choose "External" user type
   - Fill in app name, support email
   - Add scopes: `../auth/webmasters.readonly` and `../auth/indexing`
   - Add your Google account as a test user
5. Go to **APIs & Services → Credentials → Create Credentials → OAuth 2.0 Client ID**
   - Application type: **Web application**
   - Authorised redirect URIs: `http://localhost:3000/api/auth/callback/google`
   - Copy the Client ID and Client Secret into `.env.local`

## 3. Run the app

```bash
npm run dev
```

Open http://localhost:3000
