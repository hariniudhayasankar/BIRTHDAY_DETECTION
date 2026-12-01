# Tumblast Dashboard Demo

This project recreates the supplied Tumblast dashboard layout and uses local, simulated readings only. It never connects to a PLC, gateway, cloud service, or production API.

## Run locally

```powershell
npm install
npm run dev
```

Open `http://localhost:4173`.

The parameter cards, machine status and chart update locally. Clicking any parameter tile adds an `Investigation required` item to the bell notification panel. Choose **Investigate** to review the five Life Journey events in order. Only after completing all five can you explicitly press **Send single SMS**.

## Optional Twilio trial SMS

Configure the local `.env.local` file using the variable names in `.env.example`:

1. In your Twilio trial console, copy your Account SID and Auth Token, and select the trial sender number.
2. Verify the destination number in Twilio's trial console. A trial account generally cannot message unverified destinations.
3. Set `BIRTHDAY_TO_NUMBER1` to the intended destination number. The legacy `DEMO_SMS_TO` name is also accepted when `BIRTHDAY_TO_NUMBER1` is absent.
4. Restart `npm run dev`.
5. Click a dashboard parameter, open the notification bell, select **Investigate**, and press **Investigate & send SMS**.

Credentials are read by the local Node server only and are never sent to the browser. The full five-event story stays in the dashboard. The outgoing single-segment SMS is a short project-investigation completion notice and is labeled as a demo. Sending is limited to one SMS per minute and one send per investigation. Twilio trial accounts may only message verified recipients.