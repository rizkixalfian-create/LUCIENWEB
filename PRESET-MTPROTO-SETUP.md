# Lucien Preset Sync — MTProto setup

## 1. Install dependencies

From the server Console, in `/home/container`, run:

```bash
npm install
```

## 2. One-time Telegram login

Run:

```bash
npm run preset:login
```

The script asks for API ID, API Hash (hidden input), Telegram phone number, login code, and 2FA password (hidden input) if enabled. Enter them only in the server Console. Never send these values to anyone or paste them into WhatsApp groups.

The script creates private files:

- `.secrets/telegram-preset.config.json`
- `.secrets/telegram-preset.session`

Do not include `.secrets/` in backups or share it. The backup implementation excludes this folder.

## 3. Restart Lucien Bot

After the login script prints `LOGIN MTProto BERHASIL`, stop and start the WhatsApp bot normally. Do not delete `session/` or WhatsApp credentials.

## 4. Test in a WhatsApp group

- `.preset status`
- `.preset sync`
- `.preset rechazame`

The scraper scans up to 3 batches of 100 Telegram messages per sync cycle, checkpoints the last message ID, and continues from that ID after restart. It also checks the newest 100 messages periodically.

## Important limits

- The Telegram account used for login must be able to access `@presetdizzy`.
- Deleted messages and content unavailable to that account cannot be recovered.
- Telegram may apply `FLOOD_WAIT`; the scraper records the error and retries in a later cycle rather than bypassing Telegram limits.
- The scraper indexes messages containing an Alight Motion share URL. Posts without such a URL are not stored as preset entries, though they are counted as scanned messages.
- Keep `.secrets/` private. Anyone with the session file may be able to use the Telegram account session.
