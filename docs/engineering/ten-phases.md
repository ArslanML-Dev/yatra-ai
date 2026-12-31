# Switching on WhatsApp, payments and the backup

The code is live and waits for keys. Add each key in Vercel (Project, Settings, Environment Variables, Production, Sensitive), then redeploy. Never put a key in the code or in a chat.

## Groq (free)
1. console.groq.com, API Keys, Create.
2. `GROQ_API_KEY`. Without it, trips are made by Gemini.

## Razorpay
1. Sign up at razorpay.com as a sole proprietor. This needs your PAN and bank account.
2. `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` from Account & Settings, API Keys. Start with test keys.
3. Webhook URL: `https://yatra-ai-xi.vercel.app/webhook/razorpay`. Events: `payment_link.paid`, `payout.processed`, `payout.failed`, `payout.reversed`, `payout.rejected`, `fund_account.validation.completed`. Choose a long secret and save it as `RAZORPAY_WEBHOOK_SECRET`.
4. With these three, the free trip limit and the ₹49 trip switch on.
5. `RAZORPAYX_ACCOUNT` is the account number in RazorpayX. It switches on the ₹1 check and paying businesses through Yatranama. Before that, ask Razorpay in writing if you may collect money for other sellers and pay it out: India has rules for this, and their Route product may be the one you need.

Until step 5, travellers pay businesses straight by UPI, and you send the ₹1 by hand from `/dashboard`.

## WhatsApp
1. business.facebook.com, then developers.facebook.com: a Business app with WhatsApp added, and a phone number that isn't on WhatsApp already.
2. `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_APP_SECRET`, and `WHATSAPP_VERIFY_TOKEN` (any long word you make up).
3. `WHATSAPP_TOKEN_MADE` is the day you made the token, like 2027-01-15. From day 55 `/dashboard` warns you. A System User token doesn't expire; leave this empty then.
4. Webhook URL: `https://yatra-ai-xi.vercel.app/webhook/whatsapp`, field `messages`.
5. `NEXT_PUBLIC_WHATSAPP_NUMBER`, with 91 in front, shows the WhatsApp button on the home page.
6. Ask Meta to approve two templates in English:
   - `vendor_confirm`: "Namaste! We sent ₹1 to {{1}} from Yatranama. If it reached you, open this to put your listing up: {{2}} Thank you."
   - `trip_after`: "How was {{1}}? Was everything open?" with quick reply buttons Yes, Some were closed, I didn't go.

WhatsApp Channels can't be posted to by a program. Each Sunday four posts wait on `/dashboard` to copy.

## Weekly copy in Google Drive
1. script.google.com, New project, paste this, and change the word:
   ```js
   function doPost(e) {
     const b = JSON.parse(e.postData.contents);
     if (b.key !== 'a-long-word-you-make-up') return ContentService.createTextOutput('no');
     DriveApp.createFile(Utilities.newBlob(Utilities.base64Decode(b.data), 'application/gzip', b.name));
     return ContentService.createTextOutput('ok');
   }
   ```
2. Deploy, New deployment, Web app, run as you, access Anyone.
3. `BACKUP_URL` is its address and `BACKUP_KEY` is your word. The copy holds listings, places, trips and business phone numbers, so keep the file private.

## Uptime
uptimerobot.com, free plan: an HTTP monitor on `https://yatra-ai-xi.vercel.app/health` every 5 minutes. The site also checks itself every 10 minutes, which keeps the free database awake.
