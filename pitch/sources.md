# Sources (all pages fetched 30 Nov 2026)

Every third-party statement in the deck comes from one of these pages.

## Market
- UNFPA India, "India Ageing Report 2023: Caring for Our Elders: Institutional Responses" (full PDF, text extracted, PDF page 20): https://india.unfpa.org/sites/default/files/pub-pdf/iar_2023_rgb_web.pdf
  - 149 million aged 60+ in 2022 (as on 1 July), about 10.5 percent of population; by 2050 share doubles to 20.8 percent, 347 million.
- UNFPA India news page (2023): https://india.unfpa.org/en/news/india-ageing-elderly-make-20-population-2050-unfpa-report
  - Share projected to double to over 20 percent; elderly projected to exceed children by 2046.
- ThePrint, UNFPA report coverage (2023): https://theprint.in/india/indias-elderly-population-to-double-by-2050-will-exceed-children-by-2046-says-unfpa-report/1780515
  - Gives 10.8 percent for 2022 (differs from the report's 10.5 percent; deck uses the report's own figure).
- ORF, "Screen time may be rising steadily among older Indians": https://www.orfonline.org/expert-speak/screen-time-may-be-rising-steadily-among-older-indians
  - Quotes NITI Aayog position paper on senior care reforms (2024): "only 13 percent of Indians aged 60 or older have ever used the internet".
  - Quotes LASI 2020 report: mobile phone access in households with members aged 45+: 93.6 percent urban, 84.1 percent rural.
  - Quotes MoSPI household telecom survey 2025: about 85.5 percent of all households have at least one smartphone (not 60+ specific).
- No credible smartphone-ownership figure for 60+ specifically was found. The deck says so.

## Speech and model providers
- Sarvam AI pricing: https://www.sarvam.ai/api-pricing
  - Speech to text, pay-as-you-go: Rs 0.49 per minute (real-time and batch). Bulbul V3 TTS Rs 3.00 per 1,000 characters; Bulbul V4 Flash Rs 2.00 per 1,000 characters. Rs 100 free credit on signup. No rate-limit numbers published on the page; higher limits are custom or Enterprise. The page does not use the name "saarika".
- Sarvam docs, models: https://docs.sarvam.ai/api-reference-docs/getting-started/models
  - Saaras v4 is the latest and default ASR model (23 languages incl. Hindi). Bulbul v4 Flash (latest TTS) and Bulbul v3 (stable) support Hindi (hi-IN). No rate-limit or latency info on the page.
- Claude API pricing: https://platform.claude.com/docs/en/about-claude/pricing
  - Claude Haiku 5.5: $0.10 per MTok input, $0.50 per MTok output for prompts up to 100,000 tokens ($0.50 / $2.50 above). Model id claude-haiku-5-5 and the same prices confirmed by the claude-api skill's cached table (2026-11-03).
- MDN, SpeechRecognition: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition
  - Not Baseline; on some browsers audio is sent to a web service and recognition does not work offline.
- MDN, Using the Web Speech API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API
  - Depending on the browser, audio may go to a server-based recognition service; offline does not work; `processLocally` needs a language pack.
- Can I use, speech recognition: https://caniuse.com/speech-recognition
  - Chrome partial support from 25; Firefox disabled by default; Safari partial from 14.1.
- Chrome developers blog: https://developer.chrome.com/blog/voice-driven-web-apps-introduction-to-the-web-speech-api
  - Works in Chrome 25+, experimental, vendor-prefixed.

## Policy
- Google Play Console Help, Accessibility API policy: https://support.google.com/googleplay/android-developer/answer/10964491
  - Non-accessibility apps need a prominent in-app disclosure with affirmative user action and a Play Console declaration plus video; autonomous actions prohibited; general voice assistants and automation tools are not treated as accessibility tools; apps whose primary purpose is helping people with disabilities may declare isAccessibilityTool.
- Rapido terms: https://www.rapido.bike/Terms
  - Users' terms for Auto and Cab, Section VI.5.6.4: no launching "an automated program or script, including, but not limited to, web spiders, web crawlers", or any program that may make multiple server requests per second; VI.5.3 no tool to interfere with the Platform. Termination clauses VI.8 and XI.1.

## Not verified on a fetched page
- That Chrome's Web Speech audio is processed specifically by Google's cloud, and that no SLA exists. MDN only says "server-based". The deck says "server-based, operated by the browser vendor; we found no service commitment" and does not name Google.
- 2025 or later smartphone ownership among 60+. Not found.
- Real latency of our pipeline. Not measured; the deck states it as a measurement to publish, not a result.
