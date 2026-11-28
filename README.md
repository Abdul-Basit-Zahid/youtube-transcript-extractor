# YouTube Clean Transcript & Chapter Extractor

[![Apify Store](https://img.shields.io/badge/Apify%20Store-Run%20Actor-FF9800?style=for-the-badge&logo=apify&logoColor=white)](https://apify.com/abzalp/youtube-transcript-extractor)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![Free Tier Supported](https://img.shields.io/badge/Free%20Tier-5%20USD%20Monthly-brightgreen?style=for-the-badge)](https://apify.com/abzalp/youtube-transcript-extractor)

> 🚀 **[Run this Actor on Apify Store](https://apify.com/abzalp/youtube-transcript-extractor)** — Instant cloud execution with zero setup, zero proxies needed, and free monthly credits.



Extract clean, structured video transcripts, timestamps, and chapters from any YouTube video in seconds. Formatted in beautiful **Markdown** ready to feed directly into **ChatGPT, Claude, NotebookLM, or RAG AI pipelines**, with full raw JSON data included.

---

## ⚡ Why Use This Instead of Other Transcript Scrapers?

Most YouTube transcript scrapers dump thousands of lines of unformatted, broken text with missing timestamps and fail on non-English subtitles.

* **✨ Formatted Markdown for AI:** Outputs structured Markdown with video metadata, chapter headings, and timestamps. Perfect for one-click pasting into LLMs.
* **📑 Chapter Detection:** Automatically parses video chapters from the description and groups the transcript under each chapter title.
* **🌐 Multi-Language with Fallback:** Select your preferred language (English, Spanish, German, etc.). If manual subtitles are unavailable, it automatically falls back to auto-generated captions.
* **⚡ Blazing Fast & Lightweight:** Fetches subtitles directly via lightweight HTTP requests without running slow, memory-heavy browsers. Runs in 1–2 seconds per video.
* **💰 Cost-Effective:** Charges only **\$0.005 per transcript** (\$5 per 1,000 videos).

---

## 📥 Input Parameters

| Parameter | Type | Default | Description |
|---|---|---|---|
| `videoUrls` | Array | `["https://www.youtube.com/watch?v=jNQXAC9IVRw"]` | List of YouTube URLs (standard, youtu.be, shorts, embeds) or video IDs. |
| `preferredLanguage` | String | `"en"` | Subtitle language code (e.g., `en`, `es`, `fr`, `de`, `ja`, `pt`). |
| `includeTimestamps` | Boolean | `true` | Include `[MM:SS]` timestamps in the Markdown transcript text. |
| `maxVideos` | Integer | `100` | Maximum number of videos to process in one run. |

---

## 📤 Output Dataset Format

For each video, the Actor outputs:

```json
{
  "videoId": "jNQXAC9IVRw",
  "url": "https://www.youtube.com/watch?v=jNQXAC9IVRw",
  "title": "Me at the zoo",
  "author": "jawed",
  "channelUrl": "https://www.youtube.com/channel/UC4QobU6ST3KWwg8C2YLn5vg",
  "duration": 19,
  "language": {
    "code": "en",
    "name": "English"
  },
  "chaptersCount": 0,
  "chapters": [],
  "wordCount": 54,
  "segmentsCount": 6,
  "markdown": "# Me at the zoo\n- **Channel:** jawed\n- **Duration:** 00:19\n- **Language:** English\n- **URL:** https://www.youtube.com/watch?v=jNQXAC9IVRw\n\n## Transcript\n[00:01] All right, so here we are, in front of the elephants...\n[00:05] the cool thing about these guys is that they have really...\n[00:07] really really long trunks...",
  "plainText": "All right, so here we are, in front of the elephants the cool thing about these guys is that they have really... really really long trunks...",
  "segments": [
    {
      "startMs": 1200,
      "durationMs": 4118,
      "timestamp": "00:01",
      "text": "All right, so here we are, in front of the elephants"
    }
  ],
  "extractedAt": "2026-11-28T14:40:00.000Z"
}
```

---

## 💡 How to Use the Markdown with AI

Simply export the dataset as Markdown or copy the `markdown` field and paste it directly into your prompt:

> *"Here is the transcript of a video I watched. Please summarize the key takeaways and list the action items: \n\n[PASTE MARKDOWN HERE]"*

---

## ⚖️ Legal & Privacy Notice

This Actor extracts publicly available captions and subtitle tracks provided by content creators and YouTube. It does not access private videos or collect personal user data. Users are responsible for complying with applicable copyright and local data privacy laws (e.g. GDPR).


---

## 🔗 Related Developer Tools & Ecosystem

Extend your automation workflows with our companion tools on the Apify Store:

* 📄 **[YouTube Transcript & Subtitle Extractor](https://apify.com/abzalp/youtube-transcript-extractor)** — Extract clean video transcripts in Markdown & JSON for AI and LLMs.
* 📊 **[Google Sheets Sync & Importer](https://apify.com/abzalp/google-sheets-sync)** — Automatically export and append Apify dataset rows directly to Google Sheets.
* 📑 **[Dataset to Excel Report Generator](https://apify.com/abzalp/dataset-to-excel-report)** — Convert raw scraping datasets into styled, formatted Excel (.xlsx) reports with auto-filters.
* 📸 **[Website Screenshot & PDF Capture API](https://apify.com/abzalp/website-screenshot)** — Capture full-page screenshots and PDFs with mobile/retina presets and ad-blocking.
* 🖼️ **[AI Image Upscaler & Enhancer](https://apify.com/abzalp/ai-image-upscaler)** — Upscale low-resolution photos and images to 4K Ultra HD.
* 🎥 **[Video Compressor & Audio Extractor](https://apify.com/abzalp/video-compressor-converter)** — Fast video compression, format conversion, and clean MP3 audio extraction.
