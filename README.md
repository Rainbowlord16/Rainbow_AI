# 🌈 Rainbow AI Ecosystem

Rainbow AI is a connected set of browser-based tools built around one shared workspace. The project is intentionally built with HTML, CSS, and JavaScript on the frontend, with a separate optional Python/FastAPI adapter for model inference.

## Project pages

| File | Purpose |
|---|---|
| `homepage.html` | Rainbow portal and discovery homepage |
| `index.html` | Main Rainbow AI workspace: chat, projects, agents, knowledge tools, Nova, Prompt Studio, Canvas, and Rainbow Hub |
| `languagebook.html` | Language-learning studio with courses, lessons, practice tests, progress, and vocabulary |
| `calculator.html` | Scientific calculator with keyboard input, expression history, and number-to-words conversion |

The shared [`css/marketing/ecosystem.css`](css/marketing/ecosystem.css) and [`js/marketing/ecosystem.js`](js/marketing/ecosystem.js) modules provide consistent navigation and contextual handoff between the tools. The **Ask Rainbow** action prepares a prompt containing the current page context in the main workspace; it does not send the prompt automatically.

## Frontend architecture

The frontend is organised into responsibility-based CSS and JavaScript modules. See [ARCHITECTURE.md](ARCHITECTURE.md) for the loading order, theme ownership, runtime bridge, PWA cache contract, and rules for adding new modules.

## Mobile app

The main Rainbow AI workspace can also be installed as a PWA or packaged for Android and iOS with Capacitor. The mobile bundle includes the existing portal, workspace, Language Book, and Calculator pages while keeping the model gateway as a separate backend service.

See [README-MOBILE.md](README-MOBILE.md) for PWA installation, Android APK builds, iOS setup, and device gateway configuration.

## Rainbow AI workspace

The main workspace includes:

- Chat interface, conversation history, model/persona controls, and settings.
- Rainbow Agents Studio with configurable agents and sequential prompt workflows.
- Prompt Studio, Projects, Rainbow Canvas, Study Mode, Nova voice companion, and other workspace modules.
- Knowledge Graph and Memory Vault for locally stored notes and relationships.
- Rainbow Hub tools such as File Hub, FlowForge, Code Arena, Rainbow Simulator, StoryWorld, API Playground, Focus Mode, and Personal Dashboard.
- TruthLens interface for evidence review, with backend availability clearly indicated.

### Model backend and stable Colab gateway

The main workspace uses the stable Cloudflare Worker gateway:

- Public gateway: `https://holy-mode-e139.herish-kondeti.workers.dev`
- Inference route: `POST /call/predict`
- Health route: `GET /health`
- Colab runs llama.cpp on port `8081` and the FastAPI adapter on port `8000`.
- Cloudflare KV stores the current Quick Tunnel origin under `BACKEND_URL`; the browser never needs the temporary `trycloudflare.com` address.

The Worker source is maintained in [`backend/worker.js`](backend/worker.js). Its KV binding is named `BACKEND_CONFIG`. The authenticated update endpoint is `PUT /_admin/backend-url`; it accepts only HTTPS Cloudflare Quick Tunnel origins and requires the Worker secret `BACKEND_UPDATE_TOKEN`.

**One-time security setup**

1. In Cloudflare, open Workers & Pages → `holy-mode-e139` → Settings → Variables and Secrets. Add a secret named `BACKEND_UPDATE_TOKEN`.
2. Generate a random value locally (for example, with Python's `secrets.token_urlsafe(32)`). Do not commit it or paste it into source code.
3. Add the exact same value as a Colab Secret named `RAINBOW_BACKEND_UPDATE_TOKEN`, with notebook access enabled.
4. The Worker already has its `BACKEND_CONFIG` KV binding. Do not remove it.

**Starting Colab**

After the Colab runtime has access to the model and llama.cpp binary, expose the Colab secret to the launcher and run:

```python
from google.colab import userdata
import os

os.environ["RAINBOW_BACKEND_UPDATE_TOKEN"] = userdata.get("RAINBOW_BACKEND_UPDATE_TOKEN")
!bash /content/Rainbow_AI/backend/start_colab.sh
```

The launcher starts or reuses llama.cpp, starts FastAPI, creates a Quick Tunnel, and securely updates the stable Worker gateway. On later Colab restarts, repeat the launch cell. The frontend URL and its saved gateway setting stay unchanged.

The optional legacy `adapter_chat.py` remains separate. The maintained launcher uses `backend/rainbow_fastapi.py`, whose health route is `GET /health` and whose frontend-compatible inference route is `POST /call/predict`.

Never put the update token or any Cloudflare API token in browser JavaScript, GitHub files, or notebook output. If the Colab runtime is stopped, the public gateway remains stable but inference is unavailable until the launcher reconnects it.

## Local data and file handling

- Conversation and tool data may be stored in browser `localStorage`; it is local to that browser profile and is not automatically synced between devices.
- The file intake layer extracts text from supported text formats, PDF, DOCX, and XLSX/XLSM spreadsheets when the optional parsers are available.
- Image attachments are sent to the Rainbow gateway for OCR text extraction only. The text-only model does not understand visual image details. Audio and video uploads are not supported yet; transcription and video analysis are not connected.
- FlowForge currently saves and hands off workflow plans; it does not execute arbitrary external actions.
- Code Arena runs the local preview in a sandboxed iframe.
- Rainbow Simulator is an educational queue/capacity model, not a production load-testing service.
- TruthLens analysis requires its corresponding backend route, which is not included in the current adapter.

## Security notes

- Calculator expressions are evaluated by a restricted arithmetic parser, not JavaScript `eval()` or `Function()`.
- AI-rendered Markdown is sanitized before being inserted into the chat interface.
- User-provided code previews are isolated in a sandboxed iframe.
- Keep backend credentials on the server, validate gateway URLs, and use HTTPS for deployed services.

## Run the frontend

1. Clone or download this repository.
2. Start a local static web server (for example, VS Code Live Server).
3. Open `homepage.html` to explore the portal, or open `index.html` to enter the AI workspace.
4. Open `languagebook.html` or `calculator.html` directly, or navigate to them using the shared Rainbow bar.

A local server is recommended over opening files directly with `file://`, especially for browser storage, module scripts, and speech permissions.

## Branding

The primary website brand mark is `rainbow-logo-polished.svg`, a clean transparent vector version used across the portal, workspace, authentication, page favicons, and installed-app manifest. The site-wide brand typography is Outfit, loaded from Google Fonts with system fallbacks. The legacy PNG icon files remain in the repository for compatibility, but new website surfaces should use the polished SVG mark. `icon-new.png` is obsolete and must not be referenced or reintroduced.

## Rainbow AI assistance across the ecosystem

The shared ecosystem script adds page-aware AI actions:

- **Language Book:** explain the current question, generate a step-by-step tutorial from visible lesson content, create practice questions with an answer key, and explain selected text.
- **Calculator:** request a worked solution for the current expression or generate similar practice problems.
- **Homepage:** ask Rainbow AI to recommend a learning/building path through the available tools.
- **AI handoff:** actions prepare a contextual prompt in the main workspace composer; the user reviews and sends it. A working model backend is still required for generated answers.
- **Workspace navigation:** the Explore button expands the collapsed sidebar and exposes chat search/history and module navigation.

Rainbow-generated tutorials and answers are produced only when the Rainbow model gateway is online. The existing local lessons and calculator continue to work independently.
