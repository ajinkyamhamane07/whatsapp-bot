require('dotenv').config();
const express = require('express');
const app = express();

app.use(express.json());

const {
  WEBHOOK_VERIFY_TOKEN,
  WHATSAPP_TOKEN,
  PHONE_NUMBER_ID,
  PORT = 3000,
} = process.env;

// ---------------------------------------------------------------------------
// STEP A: Webhook verification (Meta calls this once when you save the URL,
// and periodically after that). It sends a GET request with a challenge —
// you must echo it back exactly, but only if the verify token matches.
// ---------------------------------------------------------------------------
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === WEBHOOK_VERIFY_TOKEN) {
    console.log('Webhook verified successfully.');
    return res.status(200).send(challenge);
  }

  console.warn('Webhook verification failed. Check your verify token.');
  return res.sendStatus(403);
});

// ---------------------------------------------------------------------------
// STEP B: Receiving messages. Meta POSTs here whenever a user messages you
// (or a message status changes — delivered, read, etc). We only care about
// actual incoming text messages for the auto-reply.
// ---------------------------------------------------------------------------
app.post('/webhook', async (req, res) => {
  // Always acknowledge receipt immediately — Meta will retry/disable the
  // webhook if you don't respond 200 quickly.
  res.sendStatus(200);

  try {
    const entry = req.body.entry?.[0];
    const change = entry?.changes?.[0];
    const value = change?.value;
    const message = value?.messages?.[0];

    if (!message) {
      // This POST was a status update (sent/delivered/read), not a new message.
      return;
    }

    const from = message.from; // sender's phone number, no "+" or spaces
    const messageType = message.type;

    console.log(`Incoming ${messageType} message from ${from}`);

    // Build a reply based on the message content. Extend this function to
    // add keyword rules, call an LLM, look up order status, etc.
    const replyText = buildReply(message);

    await sendTextMessage(from, replyText);
  } catch (err) {
    console.error('Error handling incoming webhook payload:', err);
  }
});

// ---------------------------------------------------------------------------
// Reply logic — swap this out for whatever "smart" behavior you want.
// Keep in mind Meta requires bots to perform concrete tasks (support Q&A,
// order status, booking, etc.) rather than open-ended free chat.
// ---------------------------------------------------------------------------
function buildReply(message) {
  if (message.type !== 'text') {
    return "Thanks for your message! Right now I can only read text messages, but a team member will follow up shortly.";
  }

  const text = message.text.body.trim().toLowerCase();

  if (text.includes('hours') || text.includes('open')) {
    return "We're open Mon–Sat, 9am–6pm IST. How else can I help?";
  }
  if (text.includes('price') || text.includes('cost')) {
    return "You can view pricing here: https://example.com/pricing — let me know if you'd like a walkthrough.";
  }
  if (text.includes('human') || text.includes('agent') || text.includes('help')) {
    return "Got it — I've flagged this for a team member to follow up with you shortly.";
  }

  return "Thanks for reaching out! We've received your message and will get back to you shortly.";
}

// ---------------------------------------------------------------------------
// Sending a message back via the Graph API.
// ---------------------------------------------------------------------------
async function sendTextMessage(to, body) {
  const url = `https://graph.facebook.com/v23.0/${PHONE_NUMBER_ID}/messages`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${WHATSAPP_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to,
      type: 'text',
      text: { body },
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    console.error('Failed to send message:', JSON.stringify(data));
  } else {
    console.log('Reply sent:', data.messages?.[0]?.id);
  }

  return data;
}

app.get('/', (req, res) => {
  res.send('WhatsApp auto-reply bot is running.');
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
