# WhatsApp Auto-Reply Bot (Meta Cloud API)

A minimal webhook server that receives WhatsApp messages and sends automatic replies via Meta's WhatsApp Business Cloud API.

## 1. Install dependencies

```bash
npm install
```

## 2. Configure your credentials

```bash
cp .env.example .env
```

Fill in `.env` with:
- `WEBHOOK_VERIFY_TOKEN` — any random string you choose (you'll enter this same value into Meta's dashboard in step 4)
- `WHATSAPP_TOKEN` — from Meta App Dashboard → WhatsApp → API Setup (use a permanent System User token for production)
- `PHONE_NUMBER_ID` — also from API Setup, not your actual phone number

## 3. Run it locally

```bash
npm start
```

This starts the server on `http://localhost:3000`. Meta needs a **public HTTPS URL**, so for local testing use a tunnel:

```bash
npx ngrok http 3000
```

Copy the `https://...ngrok-free.app` URL it gives you — that's your webhook base URL.

## 4. Point Meta at your webhook

In Meta App Dashboard → WhatsApp → Configuration → Webhook:
- **Callback URL**: `https://<your-tunnel-or-domain>/webhook`
- **Verify token**: the exact same string you put in `WEBHOOK_VERIFY_TOKEN`

Click "Verify and save". If your server is running, this should succeed instantly.

Then subscribe to the **messages** field so incoming messages actually get delivered to you.

## 5. Test it

Message your WhatsApp test number from your own phone. You should see logs in your terminal, and get an automatic reply back within a couple seconds.

## 6. Customize the reply logic

Edit the `buildReply()` function in `server.js`. Right now it does simple keyword matching (hours, pricing, "talk to a human"). You can:
- Add more keyword rules
- Call an LLM API for smarter responses
- Look up order/customer data from your own systems
- Route certain messages to a human (e.g. log them somewhere, send a Slack alert)

Keep in mind: Meta's 2026 policy requires bots to serve **concrete business purposes** (support, bookings, order status, etc.) — open-ended free-form AI chat isn't allowed.

## 7. Deploy for production

Local + ngrok is fine for testing but not stable long-term (the URL changes each restart on the free tier). For production, deploy `server.js` to any Node-friendly host:
- Render, Railway, Fly.io — free/cheap tiers, simplest to set up
- A VPS with a reverse proxy (nginx) and HTTPS via Let's Encrypt

Once deployed, update the webhook Callback URL in Meta's dashboard to your permanent domain, and swap your `.env` token for a permanent System User token (Meta Business Suite → System Users) so it doesn't expire every 24 hours.

## Security notes

- Never commit `.env` or expose your access token — treat it like a password. If it's ever leaked (e.g. pasted in a screenshot or shared publicly), regenerate it immediately.
- For production, add signature verification on incoming webhook requests using the `X-Hub-Signature-256` header and your App Secret, to confirm requests genuinely come from Meta.
