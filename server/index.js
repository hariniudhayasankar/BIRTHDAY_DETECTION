import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { lifeJourney } from '../src/data/lifeJourney.js';

const root = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(root, '..', '.env.local') });

const app = express();
const httpServer = createServer(app);
const twilioFields = ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_FROM_NUMBER'];
const completedJourneys = new Set();
let lastSmsSentAt = 0;
let smsInFlight = false;

app.disable('x-powered-by');
app.use(express.json({ limit: '4kb' }));

function normalizePhoneNumber(value) {
  const normalized = value?.trim().replace(/[\s()-]/g, '');
  return normalized && /^\+[1-9]\d{7,14}$/.test(normalized) ? normalized : null;
}

function isLocalRequest(req) {
  const origin = req.get('origin');
  if (!origin) return true;
  try {
    const hostname = new URL(origin).hostname;
    return ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
  } catch {
    return false;
  }
}

function smsConfiguration() {
  const missing = twilioFields.filter((field) => !process.env[field]?.trim());
  const recipient = process.env.BIRTHDAY_TO_NUMBER1?.trim() || process.env.DEMO_SMS_TO?.trim();
  if (!recipient) missing.push('BIRTHDAY_TO_NUMBER1');
  const invalid = [];
  for (const field of ['TWILIO_FROM_NUMBER', 'BIRTHDAY_TO_NUMBER1']) {
    const value = field === 'BIRTHDAY_TO_NUMBER1' ? recipient : process.env[field]?.trim();
    if (value && !normalizePhoneNumber(value)) invalid.push(`${field} must be a phone number with a country code (E.164 format).`);
  }
  if (process.env.TWILIO_ACCOUNT_SID && !/^AC[a-f\d]{32}$/i.test(process.env.TWILIO_ACCOUNT_SID.trim())) {
    invalid.push('TWILIO_ACCOUNT_SID must be a Twilio Account SID beginning with AC.');
  }
  const configured = missing.length === 0 && invalid.length === 0;
  return {
    configured,
    recipientLast4: configured ? normalizePhoneNumber(recipient).slice(-4) : null,
    message: configured
      ? 'Twilio trial SMS is ready.'
      : [...(missing.length ? [`Missing: ${missing.join(', ')}.`] : []), ...invalid, 'Set valid values in .env.local, verify the destination number in your Twilio trial account, then restart the app.'].join(' '),
  };
}

function formatTwilioError(code, providerMessage) {
  if (code === 21608) {
    return 'Twilio trial restrictions blocked this message. Verify the destination number in your Twilio Console under Phone Numbers > Manage > Verified Caller IDs, then retry.';
  }
  if (code === 21614) {
    return 'Twilio says the destination is not a valid SMS-capable mobile number. Check the destination number in .env.local.';
  }
  if (code === 21606) {
    return 'Twilio rejected the sender number. Use an active Twilio number that is SMS-enabled and permitted for this destination.';
  }
  if (code === 30034) {
    return 'Twilio blocked this US message because the sender is not registered for A2P 10DLC. Check the sender and messaging registration in Twilio.';
  }
  if (code === 30007) {
    return 'Twilio or the mobile carrier filtered this SMS. Check Twilio Messaging Logs for the delivery details.';
  }
  const suffix = providerMessage ? ` Twilio says: ${providerMessage.slice(0, 240)}` : '';
  return `Twilio rejected the SMS${code ? ` (error ${code})` : ''}.${suffix} Check Twilio Console > Monitor > Logs > Messaging for the specific reason, correct the account/recipient issue, then retry.`;
}

app.get('/api/sms/status', (req, res) => {
  if (!isLocalRequest(req)) return res.status(403).json({ configured: false, message: 'SMS configuration is available only to the local dashboard.' });
  res.json(smsConfiguration());
});

app.post('/api/sms/investigate', async (req, res) => {
  if (!isLocalRequest(req)) return res.status(403).json({ message: 'SMS sending is available only to the local dashboard.' });

  const { journeyId, completedEvents } = req.body ?? {};
  if (typeof journeyId !== 'string' || journeyId.length < 1 || journeyId.length > 100 || completedEvents !== lifeJourney.length) {
    return res.status(400).json({ message: 'Complete all five life journey events before requesting the project investigation SMS.' });
  }
  if (completedJourneys.has(journeyId)) return res.status(409).json({ message: 'This life journey investigation has already sent an SMS.' });

  const configuration = smsConfiguration();
  if (!configuration.configured) return res.status(503).json({ message: configuration.message });
  if (smsInFlight) return res.status(429).json({ message: 'An investigation SMS is already being sent. Please wait.' });

  const cooldown = 60_000 - (Date.now() - lastSmsSentAt);
  if (cooldown > 0) return res.status(429).json({ message: `SMS trial cooldown: wait ${Math.ceil(cooldown / 1000)} seconds before sending another message.` });
  if (completedJourneys.size > 2000) completedJourneys.clear();

  smsInFlight = true;
  try {
    const accountSid = process.env.TWILIO_ACCOUNT_SID.trim();
    const authorization = Buffer.from(`${accountSid}:${process.env.TWILIO_AUTH_TOKEN.trim()}`).toString('base64');
    const recipient = process.env.BIRTHDAY_TO_NUMBER1?.trim() || process.env.DEMO_SMS_TO?.trim();
    const body = new URLSearchParams({
      To: normalizePhoneNumber(recipient),
      From: normalizePhoneNumber(process.env.TWILIO_FROM_NUMBER),
      Body: 'Project investigation complete: 5 life journey events reviewed. Initial, Learning, Growth, Achievement, Leadership. Demo notification only.',
    });
    const twilioResponse = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authorization}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
      signal: AbortSignal.timeout(15_000),
    });
    const rawResponse = await twilioResponse.text();
    let responseBody;
    try {
      responseBody = JSON.parse(rawResponse);
    } catch (error) {
      console.error('Twilio returned an unreadable SMS response.', error);
      return res.status(502).json({ message: 'Twilio returned an unreadable response. Check the Twilio console before retrying.' });
    }
    if (!twilioResponse.ok) {
      const parsedCode = Number(responseBody.code);
      const code = Number.isSafeInteger(parsedCode) && responseBody.code != null ? parsedCode : null;
      const message = formatTwilioError(code, responseBody.message);
      console.error(message, { status: twilioResponse.status, code: responseBody.code ?? 'unknown' });
      return res.status(502).json({ message, code, moreInfo: responseBody.more_info ?? null });
    }

    lastSmsSentAt = Date.now();
    completedJourneys.add(journeyId);
    return res.json({ success: true, messageSid: responseBody.sid ?? null, status: responseBody.status ?? 'queued' });
  } catch (error) {
    console.error('Twilio SMS request failed.', error);
    return res.status(502).json({ message: 'Could not reach Twilio. Check the connection and try again.' });
  } finally {
    smsInFlight = false;
  }
});

async function start() {
  const production = process.env.NODE_ENV === 'production';
  if (production) {
    const dist = path.resolve(root, '..', 'dist');
    app.use(express.static(dist));
    app.use((req, res, next) => {
      if (req.method !== 'GET') return next();
      res.sendFile(path.join(dist, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      configFile: path.resolve(root, '..', 'vite.config.js'),
      root: path.resolve(root, '..'),
      server: { middlewareMode: true, hmr: { server: httpServer } },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT ?? 4173);
  httpServer.listen(port, '127.0.0.1', () => {
    console.log(`Tumblast dashboard running at http://localhost:${port}`);
    if (!smsConfiguration().configured) console.log('Twilio trial SMS is not configured. See .env.example.');
  });
}

start().catch((error) => {
  console.error('Dashboard server failed to start.', error);
  process.exitCode = 1;
});
