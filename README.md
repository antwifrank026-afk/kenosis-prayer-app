# Kenosis Prayer App

A full-featured prayer meeting management app for Kenosis Ministry.

## Features
- Attendance register with date picker
- AI-powered prayer point generator (with Bible version selector)
- AI chat assistant for scripture lookup and session summaries
- Session history log
- Member management (add, edit, remove)
- Export attendance report

## Deploy to Vercel (Step-by-Step)

### Step 1 — Upload to GitHub
1. Go to github.com and create a free account
2. Click "New Repository" → name it `kenosis-prayer-app` → Create
3. Upload all these files to the repository

### Step 2 — Deploy on Vercel
1. Go to vercel.com → Sign up with your GitHub account
2. Click "Add New Project"
3. Select your `kenosis-prayer-app` repository
4. Click Deploy

### Step 3 — Add your API Key
1. In Vercel, go to your project → Settings → Environment Variables
2. Add: `ANTHROPIC_API_KEY` = your key from console.anthropic.com
3. Redeploy the project

Your app will be live at `https://kenosis-prayer-app.vercel.app`

## Getting an Anthropic API Key
1. Go to console.anthropic.com
2. Sign up for a free account
3. Go to API Keys → Create Key
4. Copy and paste into Vercel environment variables
