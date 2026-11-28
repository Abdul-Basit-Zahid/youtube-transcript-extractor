# Publishing Details: YouTube Clean Transcript & Chapter Extractor

## Actor Settings
- **Name:** `youtube-transcript-extractor`
- **Title:** `YouTube Clean Transcript & Chapter Extractor`
- **Description:** `Fast YouTube video transcript, chapter, and timestamp extractor. Formats clean Markdown ready for ChatGPT, Claude, and LLMs with automatic language fallback.`
- **Default Memory:** 512 MB
- **Restart on error:** Disabled
- **Permissions:** Limited permissions

## Pay-Per-Event (PPE) Monetization Settings
- **Primary Event:**
  - Event Name: `transcript`
  - Event Title: `Transcript extracted`
  - Event Description: `Charged per successfully extracted YouTube video transcript.`
  - Price: `$0.005` ($5.00 per 1,000 video transcripts)
- **Start Event:**
  - Event Name: `apify-actor-start`
  - Price: `$0.00005` (standard platform start event per GB)
- **Minimum Max Total Charge (Spending Limit):** `$0.01`

## Competitive Advantage
- Outputs formatted **Markdown** with video chapters and timestamps (ready for one-click copy into ChatGPT/Claude).
- Works with standard videos, Shorts, and playlists.
- Automatic multi-language and auto-generated subtitle fallback.
- Runs via lightweight HTTP in 1–2 seconds per video ($0 proxy cost).
