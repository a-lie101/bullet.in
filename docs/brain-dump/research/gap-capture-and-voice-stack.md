# Gap report: capture surfaces and the voice stack for a self-hosted, cookie-auth web app

Date: 2026-12-11. Labels: **[D]** official docs, spec or browser-compat data; **[P]** paper or preprint; **[V]** vendor claim; **[M]** measured in this session; **[I]** my inference; **[U]** unverified. Sources from before 2025 are dated inline.

The shared web-search budget was used up before this agent ran, so every source was opened directly by URL. I found no independent 2025–2026 benchmarks of phone dictation accuracy or of cloud-STT hallucination rates.

## 1. Headline findings

1. **Claude can't take audio.** The Create Message reference lists text, image, document, search-result and tool blocks, with no audio block [D]. Voice always needs a separate speech-to-text (STT) step.
2. **On plain HTTP over a LAN, the production build probably doesn't load at all.** Helmet's default CSP includes `upgrade-insecure-requests`, which rewrites every `http` subresource to `https`, same-origin included [D]. A test page behind the repo's own `helmet()`, opened at `http://<LAN-IP>` in Chromium 156, failed to load its same-origin script (`ERR_SSL_PROTOCOL_ERROR`), and `navigator.mediaDevices` was undefined. On `http://localhost`, both worked [M]. Helmet's README warns that Safari also upgrades `http://localhost` [D]. Development works because Vite isn't behind helmet [I]. *Implication:* fix this bug first, then treat HTTPS as a prerequisite for capture.
3. **HTTPS unlocks everything else.** The microphone (`getUserMedia`) [D][M], service workers and Background Sync [D], and, since Safari 26, `SpeechRecognition` [D] all need a secure context. Tailscale Serve gives a home server an automatic certificate on a `*.ts.net` name, with no port forwarding, for tailnet devices [D]. *Implication:* document "reverse proxy with TLS" and "Tailscale Serve", and show a "voice and install need HTTPS" notice when `!isSecureContext`.
4. **Keyboard dictation into a textarea is the best version 1 voice path:** no integration, CSP change or vendor, and it works over HTTP [I]. iOS Keyboard Settings show whether dictation stays on-device; otherwise audio goes to Apple, unstored unless the user opts in [D]. Gboard has had an offline recognizer since 2019 (Pixel, US English first; older) [D]. No 2025–2026 accuracy data [U].

## 2. What phones can do (late 2026)

| Capability | iOS Safari / Home Screen app | Android Chrome |
|---|---|---|
| Install | Since iOS 26, every site added to the Home Screen opens as a web app by default [D] | Yes |
| Mic in standalone mode | Fixed in iOS 13.4 (WebKit bug 185448, 2020) [D] | Yes |
| Web Push | iOS 16.4+, only after Home Screen install, after a user gesture [D] | Yes |
| Web Share Target | **No** (Safari and iOS unsupported) [D] | Chrome Android 76+, installed apps only [D] |
| Manifest app shortcuts | **No** on iOS (Safari macOS 17.4 only) [D] | 84+ [D] |
| Background Sync | **No** (Safari, Firefox) [D] | 49+ [D] |
| Storage | Home Screen apps escape Safari's 7-day storage deletion (2020) [D]; `persist()` granted heuristically, e.g. for Home Screen apps [D] | Durable [U] |
| Screen Wake Lock, Badging | Yes, in Home Screen apps [D] | Yes |

**Outside the browser:**
- **iOS Shortcuts:** "Get Contents of URL" POSTs JSON, a form or a file; no OAuth [D]. The Action button (iPhone 15 Pro+), Back Tap, Siri and a widget can run a shortcut [D]. The headers field and "Dictate Text" action aren't in the page I opened [U].
- **Android:** the open-source HTTP Shortcuts app sends requests, with Bearer auth, from home-screen shortcuts and widgets [D].
- **Email-in:** needs an MX record (Cloudflare Email Workers receive raw MIME [D]) or IMAP polling of a dedicated mailbox [I].

*Implication:* none can send the session cookie; all need token auth (section 4).

## 3. Capture surfaces ranked by friction for a 1am phone dump

| Rank | Surface | Steps | Effort |
|---|---|---|---|
| 1 | iOS Action button, Back Tap or Siri → Shortcut (Dictate Text → POST `/api/capture`) | 1 gesture, then talk | S, plus a ~5-minute user recipe |
| 2 | Android HTTP Shortcuts widget (text prompt, Gboard mic) | 1 tap, mic, send | S (same route) |
| 3 | App icon → `/dump`, keyboard dictation, offline outbox | 2–3 taps | M |
| 4 | Share into bullet.in (Android share target; iOS share-sheet Shortcut) | Share, pick | M |
| 5 | Email-in | Write an email; minutes of lag | M (IMAP) to L (MX) |
| — | Web Push "close the day" nudge (a prompt, not capture) | — | M |

**Risk for ranks 1–2:** if the home server is unreachable, the request fails and Shortcuts has no queue [I]. *Implication:* the recipe copies the text to a note on failure. Only the installed app can queue locally.

## 4. Non-browser auth: capture tokens

**Design:** GitHub-style prefix plus checksum (`bic_` + base62 random + CRC32), which makes leaks scannable and lets scanners reject fakes offline [D]. Store only a hash and show the token once [I]. Each token has a name, `lastUsedAt` and one-click revoke. The default scope, `capture:append`, creates a raw dump and nothing else: no board reads, card edits or settings.

**Risks:**
- **Spend:** a leaked token can burn the self-hoster's Anthropic key. Queue raw text; extract only under a daily cap or when the user opens review [I].
- **Spam:** per-token rate limit; existing 100kb body cap.
- **Tokens in URLs** leak through logs, history and Referer. The W3C TAG advises HTTPS, unguessable values, revocation and expiry (2014 draft) [D]. Prefer an `Authorization` header; helmet already sends `Referrer-Policy: no-referrer` [D].
- **Prompt injection** in shared text: see ai.md.

## 5. Never losing a dump offline

1. Autosave every keystroke to IndexedDB under a client UUID.
2. Keep an outbox; delete the local copy only after a 2xx that returns the server id.
3. The server upserts on a unique `(userId, clientId)`, so retries never duplicate.
4. Use Background Sync on Android [D]. iOS has none [D], so retry on app open, `online` and `visibilitychange`; Workbox's fallback replays its queue whenever the service worker starts [D].
5. Call `navigator.storage.persist()`, show "2 dumps waiting to send", and store recorded audio chunks in IndexedDB before upload.

## 6. Speech-to-text paths

| Path | Privacy | Cost | Accuracy evidence | Live partials | Setup | Platforms |
|---|---|---|---|---|---|---|
| OS keyboard dictation | On-device where the OS says so; else Apple or Google [D] | Free | None independent [U] | Yes, text appears as you speak | None | All, including HTTP |
| Web Speech API | Browser decides; may go to a server. Chrome 139+ desktop can force on-device (`processLocally`); Chrome Android can't. Safari uses the Siri engine, needs Siri on [D] | Free | None [U] | `interimResults` [U] | None; no CSP change | Chrome/Edge; Safari (`webkit` prefix, secure context only from Safari 26) [D]; Firefox desktop 160, likely early 2027 [D][I]; not Firefox Android |
| In-browser model (transformers.js WebGPU, whisper.cpp WASM, Moonshine) | Audio never leaves the device | Free | Moonshine: 5× less compute than Whisper tiny on 10 s clips, WER no worse (2024) [P] | Moonshine is built for streaming [V] | Weights: whisper.cpp tiny 75 MiB, base 142 MiB, small 466 MiB [D]. Needs `'wasm-unsafe-eval'`; WebGPU in iOS Safari 26, Chrome Android 121 [D] | Speed on a mid-range phone unmeasured [U] |
| Self-hosted server | Stays at home | Hardware | Open ASR Leaderboard average WER: Parakeet TDT 0.6B v3 6.32% (RTFx 3330), Canary-Qwen 2.5B 5.63%, Whisper large-v3 7.44% (RTFx 146) [P] | Parakeet streams via NeMo [D] | Docker sidecar. Parakeet v3: 25 European languages, CC BY 4.0, GPU preferred [D]. whisper.cpp server: "OAI-like" API, Silero VAD [D] | Any client |
| Cloud API, proxied by the server | Vendor terms. OpenAI: no training by default; transcription is zero-retention-eligible; realtime keeps 30-day abuse logs [D] | Per minute: OpenAI gpt-4o-mini-transcribe $0.003, gpt-4o-transcribe $0.006, live $0.017. Deepgram Nova-3 $0.0043 batch / $0.0048 streaming. Per hour: AssemblyAI $0.15–0.21 batch, $0.30 realtime; ElevenLabs Scribe v2 $0.20 [D]. Voxtral from $0.001/min, Apache-2.0 weights (2025) [V] | Scribe v2 5.83%, AssemblyAI Universal 3 Pro 6.21%, Chirp v2 6.42% [P] | Yes, through the vendor's streaming API | A key and a base URL | Any client |

**Hallucination:** mid-2023 Whisper invented phrases in about 1% of transcriptions, 38% of them harmful, more often with long pauses [P]. Barański et al. (ICASSP 2025) found non-speech sounds trigger recurring Whisper hallucinations and filtered them with a "bag of hallucinations" [P]. SHALLOW (2025) finds WER stops tracking hallucinations as quality degrades [P]. I found **no** independent rates for gpt-4o-transcribe, Scribe, Nova-3 or Parakeet [U]. *Implications:* trim silence with VAD (ADHD dumps pause a lot), filter known phantom phrases, keep audio until the transcript is reviewed, and never create cards from ASR text without review.

**Cost is trivial:** 150 minutes a month is about $0.45 on gpt-4o-mini-transcribe [I]. *Implication:* one "OpenAI-compatible STT base URL + key" setting covers OpenAI and a whisper.cpp server [I], and the browser never holds a vendor key.

## 7. Web platform constraints

- **getUserMedia** needs HTTPS, `localhost` or `file:` [D][M].
- **iOS MediaRecorder** produces MP4/AAC (2020); Safari 26 adds ALAC and PCM [D]. Check `isTypeSupported`; record in 1-second slices and save each [I].
- **Screen lock** probably suspends iOS capture [U]. Hold a Screen Wake Lock [D] and show "recording paused" on `visibilitychange` [I].
- **What helmet's CSP blocks:** WASM (`script-src 'self'` lacks `'wasm-unsafe-eval'`) [D]; every cross-origin fetch (`connect-src` falls back to `default-src 'self'`) [D]; plain-HTTP subresources [M]; probably `blob:` audio playback and blob workers, by fallback rules [I].
- **Smallest safe relaxation:** for version 1, `'upgrade-insecure-requests': null` when not on HTTPS, plus `media-src 'self' blob:`. For in-browser models, add `'wasm-unsafe-eval'` and `worker-src 'self' blob:`, and serve weights from bullet.in so `connect-src` stays `'self'`. **Never** add vendor STT hosts to `connect-src`; proxy audio through the server.

## 8. Live correction like Ramble's

Ramble uses a live-audio Gemini model making tool calls (products.md). Claude needs no audio for "no wait, Thursday", because the repair is in the transcript. Pipeline: streaming STT partials; on each ~0.8 s pause, send the transcript so far plus current proposals; Haiku returns add, update and remove operations (the shape ai.md recommends). **Estimated latency** is STT finalization (0.3–1 s) plus Haiku's first token, thinking and item tokens: roughly 1.5–4 s per update [I]. Haiku 5.5 speed is unpublished, so measure it. Lost versus live audio: prosody and barge-in. *Implication:* version 1 shows the live transcript and extracts after Done; live preview is version 2.

## 9. Codebase changes per surface

- **`src/app.ts`:** `helmet({ contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': https ? [] : null, 'media-src': ["'self'", 'blob:'] } } })`, optionally `Permissions-Policy: microphone=(self)`. Mount `/api/capture` **before** `createSessionMiddleware()`.
- **`CaptureToken` model** (`userId`, `name`, `prefix`, `hash`, `scopes`, `lastUsedAt`, `expiresAt?`, `revokedAt?`) with session-only `GET/POST/DELETE /api/settings/capture-tokens`.
- **`POST /api/capture`:** JSON `{text, clientId, capturedAt, source}` or `text/plain` (`express.text`). Creates a `queued` dump and returns 202. Per-token rate limit; unique `{userId, clientId}`, which `POST /api/dumps` shares.
- **Web:** `web/public/manifest.webmanifest` (`display: standalone`, `start_url: /dump`, 192/512 and maskable icons, `shortcuts`); `<link rel="manifest">`, `apple-touch-icon` and `theme-color` in `web/index.html`; a service worker (shell cache, outbox replay) served `no-cache` [I]. The SPA fallback already serves `/dump`.
- **Version 2:** `POST /api/dumps/:id/audio` (`express.raw({ type: 'audio/*' })`, size cap, delete after review); Web Push (VAPID keys, subscription model, `web-push`) [I]; an Android share target handled inside the service worker, which avoids SameSite cookie questions [I].

## 10. Recommendation

**Version 1, with Brain dump:** fix the CSP bug and document HTTPS. Add a `/dump` page with an autosaved textarea and keyboard dictation ("tap your keyboard's mic"), a manifest and service worker with an IndexedDB outbox, and capture tokens with `POST /api/capture` plus iOS Shortcut and Android HTTP Shortcuts recipes. No STT vendor.

**Version 2:** an in-app record button through a server-proxied, OpenAI-compatible STT setting (cloud or self-hosted), with VAD, phantom-phrase filtering and audio kept until review. Add opt-in Web Speech for live partials (`processLocally` where supported), a Ramble-style live preview built on operations, an Android share target, Web Push nudges and email-in by IMAP.

**Version 3:** on-device private mode (Moonshine or Whisper on WebGPU) after measuring phone speed.

## Sources

- Anthropic, Create a Message: https://platform.claude.com/docs/en/api/messages/create.md
- Helmet README: https://github.com/helmetjs/helmet/blob/main/README.md
- W3C, Upgrade Insecure Requests: https://www.w3.org/TR/upgrade-insecure-requests/
- MDN, getUserMedia: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
- MDN, Using the Web Speech API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API
- MDN, CSP script-src: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src
- MDN, Background Synchronization API: https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API
- MDN, share_target: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/share_target
- MDN browser-compat-data: https://raw.githubusercontent.com/mdn/browser-compat-data/main/manifests/webapp/share_target.json, …/manifests/webapp/shortcuts.json, …/api/SyncManager.json, …/api/SpeechRecognition.json, …/api/GPU.json
- Web Speech on-device explainer: https://github.com/WebAudio/web-speech-api/blob/main/explainers/on-device-speech-recognition.md
- WebKit, Web Push for Web Apps on iOS (2023): https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
- WebKit, Safari 26 (WWDC25): https://webkit.org/blog/16993/news-from-wwdc25-web-technology-coming-this-fall-in-safari-26-beta/
- WebKit, Storage policy (2023): https://webkit.org/blog/14403/updates-to-storage-policy/
- WebKit, 7-day storage cap (2020): https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/
- WebKit, Safari 14.1 (2021): https://webkit.org/blog/11648/new-webkit-features-in-safari-14-1/
- WebKit, MediaRecorder (2020): https://webkit.org/blog/11353/mediarecorder-api/
- WebKit bug 185448: https://bugs.webkit.org/show_bug.cgi?id=185448
- Apple, Siri and Dictation privacy: https://www.apple.com/legal/privacy/data/en/ask-siri-dictation/
- Apple Shortcuts guide: https://support.apple.com/guide/shortcuts/request-your-first-api-apd58d46713f/ios ; https://support.apple.com/guide/shortcuts/api-limitations-apd891a6c84e/ios ; https://support.apple.com/guide/shortcuts/run-shortcuts-with-the-action-button-apdfea15680b/ios ; https://support.apple.com/guide/shortcuts/welcome/ios
- Google Research, on-device recognizer (2019): https://research.google/blog/an-all-neural-on-device-speech-recognizer/
- HTTP Shortcuts: https://http-shortcuts.rmy.ch/
- Workbox background sync: https://developer.chrome.com/docs/workbox/modules/workbox-background-sync
- GitHub token formats (2021, updated 2023): https://blog.github.com/engineering/platform-security/behind-githubs-new-authentication-token-formats/
- W3C TAG, Capability URLs (2014 draft): https://www.w3.org/TR/capability-urls/
- Tailscale Serve: https://tailscale.com/kb/1312/serve
- Cloudflare Email Workers: https://developers.cloudflare.com/email-routing/email-workers/
- Hugging Face, transformers.js WebGPU: https://huggingface.co/docs/transformers.js/guides/webgpu
- whisper.cpp: https://github.com/ggml-org/whisper.cpp
- Moonshine repo: https://github.com/moonshine-ai/moonshine ; paper (2024): https://arxiv.org/abs/2410.15608
- NVIDIA Parakeet TDT 0.6B v3: https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3
- Open ASR Leaderboard paper (2025–26): https://arxiv.org/abs/2510.06961 ; https://arxiv.org/html/2510.06961
- Koenecke et al., Careless Whisper (2024): https://arxiv.org/abs/2402.08021
- Barański et al., ICASSP 2025: https://arxiv.org/abs/2501.11378
- Koudounas et al., SHALLOW (2025): https://arxiv.org/abs/2510.16567
- OpenAI pricing: https://developers.openai.com/api/docs/pricing ; data controls: https://developers.openai.com/api/docs/guides/your-data
- Deepgram pricing: https://deepgram.com/pricing
- AssemblyAI pricing: https://www.assemblyai.com/pricing
- ElevenLabs API pricing: https://elevenlabs.io/pricing/api ; STT docs: https://elevenlabs.io/docs/capabilities/speech-to-text
- Google Chirp 3: https://docs.cloud.google.com/speech-to-text/v2/docs/chirp_3-model (pricing page didn't render)
- Mistral, Voxtral (2025): https://mistral.ai/news/voxtral
