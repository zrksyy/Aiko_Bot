# Aiko WhatsApp Bot

Aiko connects to WhatsApp using Baileys and answers only when a group member
mentions the linked bot account or replies to one of Aiko's messages. AI
responses use the OpenAI API; a GitHub Copilot subscription is not an OpenAI API
key.

## Requirements and setup

- Node.js 20 or newer (the current project runtime, Node 26, is supported).
- A dedicated WhatsApp account for the bot.
- An OpenAI API key with API access and billing enabled.

Dependencies are already declared in `package.json`. Run `npm install` after
checking out the project. Edit the existing `.env` file and set:

```dotenv
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-4.1-mini
AIKO_MAX_RESPONSE_CHARS=2500
```

Keep the key private. `.env`, `auth_info/`, and `node_modules/` are excluded by
`.gitignore`; never commit the WhatsApp session or API key.

## Run

```sh
npm test
npm start
```

On first start, scan the QR code in the terminal from WhatsApp's **Linked
devices** screen. Add that account to the group. To trigger Aiko, use WhatsApp's
mention picker to select the bot contact, or reply directly to an Aiko message.
Typing `@Aiko` as plain text without selecting the contact does not count as a
mention. Other group messages are not answered.

The AI engine cannot answer until `OPENAI_API_KEY` is configured. WhatsApp can
still connect without it, but Aiko logs that AI replies are disabled.

## Project files

- `src/index.js` coordinates group messages, AI responses, and shutdown.
- `src/whatsapp.js` handles QR authentication, reconnects, and real-mention checks.
- `src/ai.js` calls OpenAI and limits response length.
- `src/personality.js` contains Aiko's system prompt.
- `src/memory.js` keeps a separate, bounded in-memory context for each group.
- `src/config.js` loads environment settings.
- `src/*.test.js` contains local tests; `src/test.js` is a live OpenAI smoke test.

For context, Aiko keeps up to the latest 12 text messages per group in RAM,
including messages that do not mention it. It only responds to a mention or a
reply to its message. Context is not persisted and is lost when the process
restarts.

## GitHub Copilot as an AI backend

GitHub Copilot does not provide a generic OpenAI-compatible API endpoint merely
because a user has a Copilot subscription. Microsoft does publish an official
Copilot SDK that drives the Copilot agent runtime and supports GitHub
authentication. It is a possible separate backend, but it is not wired into
this project; it is not a drop-in API key for the current OpenAI client.

- [Microsoft Copilot SDK](https://github.com/microsoft/copilot-sdk)
- [GitHub Copilot CLI documentation](https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-cli)

The current implementation uses OpenAI's supported API. To use Copilot instead,
the AI provider would need an explicit SDK integration and a signed-in,
authorized Copilot account. No Copilot CLI session scraping is used.

## Troubleshooting

- **`OPENAI_API_KEY belum dikonfigurasi`**: add a valid OpenAI API key to the
  existing `.env` file, then restart Aiko.
- **No QR code appears**: check the terminal output and network access. If the
  account was logged out, remove the local `auth_info/` directory only when you
  intend to link that account again.
- **Aiko ignores `@Aiko`**: select the bot from WhatsApp's actual mention
  suggestions; a typed name alone has no mention metadata.
- **WhatsApp disconnects repeatedly**: restart the process and check Baileys
  compatibility with the current WhatsApp Web version. Do not share `auth_info/`
  when requesting help.

Baileys is an unofficial, reverse-engineered WhatsApp Web library and is not
affiliated with WhatsApp. WhatsApp can change compatibility or restrict an
account using automation. Use a dedicated test account and avoid spam. For a
supported business integration, consider the official WhatsApp Business
Platform/Cloud API instead.
