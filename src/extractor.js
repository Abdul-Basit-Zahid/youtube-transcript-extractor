/**
 * Core YouTube Transcript & Chapter Extraction Logic
 */
import { Innertube } from 'youtubei.js';

/**
 * Extracts YouTube 11-character video ID from various URL formats or raw ID.
 * @param {string} input - YouTube URL or video ID.
 * @returns {string|null} - 11-char video ID or null if invalid.
 */
export function parseVideoId(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();

  // If already an 11-char video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  // Handle various URL formats: watch, youtu.be, embed, shorts, live
  const patterns = [
    /(?:v=|\/v\/|\/embed\/|\/shorts\/|\/live\/)([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

/**
 * Formats milliseconds into human-readable [HH:MM:SS] or [MM:SS].
 * @param {number} ms - Milliseconds.
 * @returns {string} - Formatted time string.
 */
export function formatTimestamp(ms) {
  if (typeof ms !== 'number' || isNaN(ms) || ms < 0) return '00:00';
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');

  if (hours > 0) {
    const hh = String(hours).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

/**
 * Parses timestamps and chapter titles from video description text.
 * @param {string} description - Video description.
 * @returns {Array<{title: string, startMs: number, timestamp: string}>}
 */
export function extractChapters(description) {
  if (!description || typeof description !== 'string') return [];
  const chapters = [];
  const lines = description.split('\n');

  // Match: "00:00 Intro", "01:25 - Topic", "(01:25) Topic", "1:25:00 Topic"
  const regex = /(?:^|\s|\()(\d{1,2}:)?(\d{1,2}):(\d{2})(?:\)|\s|-)*(.*)$/;

  for (const line of lines) {
    const match = line.trim().match(regex);
    if (match) {
      const hours = match[1] ? parseInt(match[1].replace(':', ''), 10) : 0;
      const minutes = parseInt(match[2], 10);
      const seconds = parseInt(match[3], 10);
      const title = match[4].replace(/^[-:–—\s]+/, '').trim();

      const totalMs = (hours * 3600 + minutes * 60 + seconds) * 1000;
      if (title.length > 0) {
        chapters.push({
          title,
          startMs: totalMs,
          timestamp: formatTimestamp(totalMs),
        });
      }
    }
  }

  // Ensure sorted by start time and deduplicated
  return chapters.sort((a, b) => a.startMs - b.startMs);
}

/**
 * Associates each segment with its corresponding video chapter.
 * @param {Array} segments - Transcript segments.
 * @param {Array} chapters - Video chapters.
 * @returns {Array} - Enriched segments.
 */
export function assignChaptersToSegments(segments, chapters) {
  if (!chapters || chapters.length === 0) return segments;

  return segments.map(seg => {
    let currentChapter = chapters[0].title;
    for (const ch of chapters) {
      if (seg.startMs >= ch.startMs) {
        currentChapter = ch.title;
      } else {
        break;
      }
    }
    return { ...seg, chapter: currentChapter };
  });
}

/**
 * Decodes XML entities and cleans up text.
 * @param {string} str - Raw XML string.
 * @returns {string} - Clean decoded text.
 */
export function decodeXmlEntities(str) {
  if (!str) return '';
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parses YouTube timedtext XML format into structured transcript segments.
 * Supports both <text start="1.23" dur="4.56"> and <p t="1230" d="4560"> XML formats.
 * @param {string} xml - Timedtext XML string.
 * @returns {Array<Object>} - Transcript segments.
 */
export function parseXmlTranscript(xml) {
  const segments = [];

  // Format 1: <text start="1.36" dur="1.68">...</text>
  const textTagRegex = /<text\s+start="([\d.]+)"(?:\s+dur="([\d.]+)")?[^>]*>([\s\S]*?)<\/text>/gi;
  let match;
  while ((match = textTagRegex.exec(xml)) !== null) {
    const startSec = parseFloat(match[1]) || 0;
    const durSec = parseFloat(match[2] || '0') || 0;
    const startMs = Math.round(startSec * 1000);
    const durationMs = Math.round(durSec * 1000);
    const rawText = match[3] || '';
    const text = decodeXmlEntities(rawText);
    if (text.length > 0) {
      segments.push({
        startMs,
        durationMs,
        timestamp: formatTimestamp(startMs),
        text,
      });
    }
  }

  if (segments.length > 0) {
    return segments;
  }

  // Format 2: <p t="18640" d="3240">...</p>
  const pTagRegex = /<p\s+t="(\d+)"(?:\s+d="(\d+)")?[^>]*>([\s\S]*?)<\/p>/gi;
  while ((match = pTagRegex.exec(xml)) !== null) {
    const startMs = parseInt(match[1], 10) || 0;
    const durationMs = parseInt(match[2] || '0', 10) || 0;
    const rawText = match[3] || '';
    const text = decodeXmlEntities(rawText);
    if (text.length > 0) {
      segments.push({
        startMs,
        durationMs,
        timestamp: formatTimestamp(startMs),
        text,
      });
    }
  }

  return segments;
}

/**
 * Generates beautifully formatted Markdown for AI context.
 */
export function generateMarkdown({ videoDetails, segments, chapters, language, includeTimestamps = true }) {
  const parts = [];

  parts.push(`# ${videoDetails.title}`);
  parts.push(`- **Channel:** ${videoDetails.author || 'Unknown'}`);
  parts.push(`- **Duration:** ${formatTimestamp((videoDetails.duration || 0) * 1000)}`);
  parts.push(`- **Language:** ${language}`);
  parts.push(`- **URL:** https://www.youtube.com/watch?v=${videoDetails.id}`);
  parts.push('');

  if (chapters && chapters.length > 0) {
    parts.push('## Chapters');
    for (const ch of chapters) {
      parts.push(`- [${ch.timestamp}] ${ch.title}`);
    }
    parts.push('');
  }

  parts.push('## Transcript');

  if (chapters && chapters.length > 0) {
    let currentChapter = null;

    for (const seg of segments) {
      if (seg.chapter && seg.chapter !== currentChapter) {
        currentChapter = seg.chapter;
        parts.push(`\n### ${currentChapter}\n`);
      }
      const timeTag = includeTimestamps ? `[${seg.timestamp}] ` : '';
      parts.push(`${timeTag}${seg.text}`);
    }
  } else {
    for (const seg of segments) {
      const timeTag = includeTimestamps ? `[${seg.timestamp}] ` : '';
      parts.push(`${timeTag}${seg.text}`);
    }
  }

  return parts.join('\n');
}

/**
 * Fetches video metadata, chapters, and transcript for a given video ID with multi-client fallback.
 * @param {Innertube} yt - Innertube client instance.
 * @param {string} videoId - 11-char YouTube video ID.
 * @param {Object} options - Options { preferredLanguage, includeTimestamps }.
 */
export async function getTranscriptForVideo(yt, videoId, options = {}) {
  const { preferredLanguage = 'en', includeTimestamps = true } = options;

  // Multi-client fallback strategy (IOS -> ANDROID -> ANDROID_VR -> MWEB -> WEB)
  const clientTiers = ['IOS', 'ANDROID', 'ANDROID_VR', 'MWEB', 'WEB'];
  let info = null;
  let captionTracks = [];

  for (const clientName of clientTiers) {
    try {
      const candidateInfo = await yt.getBasicInfo(videoId, { client: clientName });
      const tracks = candidateInfo.captions?.caption_tracks || [];
      if (tracks.length > 0) {
        info = candidateInfo;
        captionTracks = tracks;
        break;
      }
      if (!info) {
        info = candidateInfo;
      }
    } catch {
      // Continue to next client tier
    }
  }

  if (!info) {
    throw new Error('Failed to retrieve video information from YouTube.');
  }

  const videoDetails = {
    id: videoId,
    title: info.basic_info.title || 'Untitled Video',
    author: info.basic_info.author || '',
    duration: info.basic_info.duration || 0,
    viewCount: info.basic_info.view_count || 0,
    description: info.basic_info.short_description || '',
    channelUrl: info.basic_info.channel_id ? `https://www.youtube.com/channel/${info.basic_info.channel_id}` : '',
  };

  const chapters = extractChapters(videoDetails.description);

  const availableLanguages = captionTracks.map(t => ({
    code: t.language_code,
    name: t.name?.text || t.language_code,
    isAutoGenerated: (t.kind === 'asr' || (t.name?.text && t.name.text.toLowerCase().includes('auto'))),
  }));

  if (captionTracks.length === 0) {
    return {
      success: false,
      videoDetails,
      error: 'No subtitles/captions found for this video.',
      availableLanguages: [],
    };
  }

  let selectedTrack = captionTracks.find(t => t.language_code.toLowerCase() === preferredLanguage.toLowerCase());

  if (!selectedTrack) {
    selectedTrack = captionTracks.find(t => t.language_code.toLowerCase().startsWith(preferredLanguage.toLowerCase()));
  }

  if (!selectedTrack) {
    selectedTrack = captionTracks.find(t => t.kind !== 'asr') || captionTracks[0];
  }

  // Fetch transcript content (handles both XML and JSON3 formats seamlessly)
  let rawBody = '';
  let res = await fetch(selectedTrack.base_url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    },
  });

  if (res.ok) {
    rawBody = await res.text();
  }

  // If initial body is empty or failed, try with &fmt=json3
  if (!rawBody || rawBody.length === 0) {
    res = await fetch(selectedTrack.base_url + '&fmt=json3', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });
    if (res.ok) {
      rawBody = await res.text();
    }
  }

  if (!rawBody || rawBody.length === 0) {
    throw new Error('Caption track returned empty response from YouTube.');
  }

  let rawSegments = [];
  const trimmedBody = rawBody.trim();

  if (trimmedBody.startsWith('<')) {
    // Standard timedtext XML format
    rawSegments = parseXmlTranscript(trimmedBody);
  } else {
    // JSON3 format
    try {
      const json = JSON.parse(trimmedBody);
      const rawEvents = json.events || [];
      rawSegments = rawEvents
        .filter(event => event.segs && event.segs.length > 0)
        .map(event => {
          const text = event.segs.map(s => s.utf8).join('').replace(/\n+/g, ' ').trim();
          const startMs = event.tStartMs || 0;
          const durationMs = event.dDurationMs || 0;
          return {
            startMs,
            durationMs,
            timestamp: formatTimestamp(startMs),
            text,
          };
        })
        .filter(seg => seg.text.length > 0);
    } catch {
      rawSegments = parseXmlTranscript(trimmedBody);
    }
  }

  rawSegments = assignChaptersToSegments(rawSegments, chapters);

  const plainText = rawSegments.map(s => s.text).join(' ');

  const markdown = generateMarkdown({
    videoDetails,
    segments: rawSegments,
    chapters,
    language: selectedTrack.name?.text || selectedTrack.language_code,
    includeTimestamps,
  });

  return {
    success: true,
    videoDetails,
    selectedLanguage: {
      code: selectedTrack.language_code,
      name: selectedTrack.name?.text || selectedTrack.language_code,
    },
    availableLanguages,
    chapters,
    segmentsCount: rawSegments.length,
    wordCount: plainText.split(/\s+/).filter(Boolean).length,
    plainText,
    markdown,
    segments: rawSegments,
  };
}
