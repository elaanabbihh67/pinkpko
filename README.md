# EnglishMap

**Your English. Your Level. Your Path.**

## [▶ Try EnglishMap Live · جرّب المنصة الآن](https://shariefabdelmonem.github.io/EnglishMap/)

ابدأ من المتصفح من غير تسجيل أو تحميل واختار العربية من أعلى الصفحة وتقدمك بيتحفظ على نفس المتصفح

Start without signing in or downloading anything. Your progress stays in this browser.

EnglishMap is a bilingual Arabic and English self-study app for English learners. The core lessons run without an API key or paid model. The optional AI Teacher API requires a server-side provider configuration; never place provider keys in browser code.

منصة مفتوحة المصدر لتعلم الإنجليزية ذاتيا من خلال تشخيص أولي وخطة أسبوعية ومراجعة للتعبيرات وتدريبات استماع وكتابة ومحادثة

## Run locally

From the repository root with Python 3 installed

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory web
```

Open [localhost](http://127.0.0.1:8080) and select العربية to switch language. Serve the contents of web/ on any static host for a device-local deployment. For local hosting serve only the web/ directory. The GitHub Pages demo redirects to web/ and excludes server and test files from the build.

## Focused shadowing and conference-English practice\n\nThe Shadowing Lab adds American and British speech playback, adjustable playback speed, sentence-by-sentence repetition, and speech-to-text comparison where the browser supports it. The comparison checks recognised words only; it is not a phonetic pronunciation assessment. The speaking coach includes conference-panel, diplomatic-reception and policy-negotiation role-plays. Generated coaching feedback still depends on the browser's built-in LanguageModel being available; otherwise the app uses guided dialogue and limited rule-based writing checks.\n\n## Daily sessions

Choose your goal, skill, interest and time or start with a diagnostic. Resume today's five steps from Home. Practice includes short plans for interviews, travel, hotels, meetings and exams. Save phrases from the video library and retry missed checks from Practice. Progress distinguishes self-reviewed work from correct choices.

This public edition links the six diagnostic listening tasks to VOA lesson pages. Use the indicated time range in the original audio and confirm listening on return. The 15 practice clips are included locally. Embedded YouTube playback and captions depend on the publisher. Opening a video loads YouTube's player.

في النسخة المفتوحة افتح رابط درس VOA واستمع للتوقيت المحدد في التسجيل الصوتي ثم ارجع للمنصة وأكد الاستماع لإكمال التشخيص

## Learn

1. Pick a goal and daily study time. Complete the 38 objective items and two self-assessed tasks. The reading indicator is experimental and cannot certify a CEFR level.
2. Start the seven-day plan. Keep a notebook and try a new situation after a unit.
3. Check My phrases for scheduled retrieval and Progress for completed weeks.
4. Explore 16 core units across A1–B2 and 24 transfer challenges with optional C1–C2 samples. Advanced samples are not full courses.
5. Use the practice studio for conversation, writing and word recognition. An already installed, available browser LanguageModel can provide generated feedback. Otherwise the app uses guided scenarios and limited writing rules. Word matching is not a phonetic assessment.

## Privacy and scope

Static mode stores answers and drafts in localStorage on the current browser. Separate learners should use different browser profiles. Clearing site data deletes local progress. Microphone use is optional. Browser speech recognition may use an external vendor service. Voice recordings are not stored in the progress database. Opening external sources visits their respective sites.

The optional Worker in worker.mjs is for deployments behind a trusted authentication gateway only. It trusts the gateway-supplied oai-authenticated-user-id header. Never expose it directly or trust browser-provided user IDs. The gateway must strip client identity headers and supply verified identity. Bind a D1 database as DB and apply the migration in drizzle/0000_progress.sql. The worker build embeds the client with hosted mode enabled. The hosted deployment manifest is deliberately excluded. Sync is optional and checks revisions before writes. There is no paid language model API in this repository.

## Teacher adapter development

The optional typed teacher adapter uses TypeScript, Zod and esbuild. Install dependencies, then run the full checks:

```sh
npm install
npm test
```

`npm run build` bundles the adapter into `web/teacher-adapter.js` for the existing static asset pipeline. The optional hybrid teacher supports two Cloudflare Workers AI binding routes: `@cf/zai-org/glm-4.7-flash` for text coaching and `@cf/openai/whisper-large-v3-turbo` for user-initiated audio transcription. In the Worker deployment, add a Workers AI binding named `AI`; the code defaults to these model IDs and needs no provider API key. Cloudflare documents a shared 10,000-Neuron daily free allocation, subject to model eligibility, account limits and change; requests stop when the free allocation is exhausted unless a paid plan is enabled. Keep spending disabled unless an adult account owner explicitly approves it. The older OpenAI-compatible provider remains an optional server-only fallback.

The recording control captures up to two minutes and sends the recording only after the learner presses stop. Audio is sent to the configured transcription provider and is not written to the app's progress database by this feature. The learner reviews the transcript before submitting it to the tutor. Browser speech synthesis remains the no-cost spoken-response fallback. Transcription is not pronunciation assessment: acoustic phoneme, stress and intonation scores remain unassessed (`transcript_heuristic_fallback`) and are never fabricated. The current app still does not provide full-duplex, real-time voice conversation.

## Tests

Use Node.js 24. The checks cover content validation, the build, storage/API isolation, static assets and the teacher adapter contract.

The tests cover the learning flows, reading response patterns, weekly rollover, reviews, transfer tasks, audio ranges, asset integrity, account isolation and conflicting saves with local SQLite. Browser capabilities and real learner outcomes need separate verification.

## Contribute

Please test both languages. Include the learning objective, source attribution, accepted answer and a new scenario for each proposed activity. Never submit learner responses, contact details, keys or private site configuration. Report issues with fictional examples only.

## License

MIT for the software and original documentation. See [NOTICE.md](NOTICE.md) for audio attribution and third-party material. The project is independent of the referenced publishers.
