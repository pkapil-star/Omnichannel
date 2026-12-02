# WhatsApp bridge (laptop)

Links the owner's own WhatsApp number to the AWS backend, like WhatsApp Web. Used only for the demo.
Anyone who messages that number while demo mode is ON gets handled by the gate (auto-reply, urgent, or queue).

## Run
```bash
cd bridge
cp .env.example .env     # fill API_URL (ApiUrl from sam deploy) and SIMULATOR_SECRET
npm install
npm start
```
First run prints a QR: WhatsApp > Linked devices > Link a device. The login is saved in `bridge/auth/` (gitignored: it gives full access to the account, never commit it).

## Demo mode
Starts **OFF**: messages are ignored, nothing is sent. Type in the same terminal:
`on` start the demo, `off` stop, `status` show state.

## Notes
- Unofficial (WhatsApp Web protocol through Baileys): fine for a short demo, not for production. Use the official Cloud API for that.
- Laptop must stay on and online during the demo. Phone must be online too.
- Replies come only from the gated send Lambda. The bridge never decides anything; it delivers what the outbox holds. Replies older than 10 minutes expire.
- Groups, status updates, your own messages and non-text messages are ignored.
- `npm test` checks the message filtering.
