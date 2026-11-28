/**
 * Unit & Integration Tests for YouTube Transcript Extractor
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Innertube } from 'youtubei.js';
import {
  parseVideoId,
  formatTimestamp,
  extractChapters,
  assignChaptersToSegments,
  generateMarkdown,
  getTranscriptForVideo,
} from '../src/extractor.js';

test('parseVideoId should extract IDs from various formats', () => {
  assert.equal(parseVideoId('dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(parseVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(parseVideoId('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(parseVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(parseVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(parseVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s'), 'dQw4w9WgXcQ');
  assert.equal(parseVideoId('invalid-url-string'), null);
  assert.equal(parseVideoId(''), null);
  assert.equal(parseVideoId(null), null);
});

test('formatTimestamp should format ms correctly', () => {
  assert.equal(formatTimestamp(0), '00:00');
  assert.equal(formatTimestamp(5000), '00:05');
  assert.equal(formatTimestamp(65000), '01:05');
  assert.equal(formatTimestamp(3665000), '01:01:05');
  assert.equal(formatTimestamp(-100), '00:00');
  assert.equal(formatTimestamp(NaN), '00:00');
});

test('extractChapters should parse timestamps from description', () => {
  const desc = `
Check out this video!
00:00 - Introduction
01:45 Tools Needed
05:30 Building the App
12:15 Summary & Wrap-up
Follow on Twitter!
`;
  const chapters = extractChapters(desc);
  assert.equal(chapters.length, 4);
  assert.equal(chapters[0].title, 'Introduction');
  assert.equal(chapters[0].timestamp, '00:00');
  assert.equal(chapters[0].startMs, 0);

  assert.equal(chapters[1].title, 'Tools Needed');
  assert.equal(chapters[1].timestamp, '01:45');
  assert.equal(chapters[1].startMs, 105000);

  assert.equal(chapters[3].title, 'Summary & Wrap-up');
  assert.equal(chapters[3].timestamp, '12:15');
});

test('assignChaptersToSegments should tag segments with chapter names', () => {
  const chapters = [
    { title: 'Intro', startMs: 0, timestamp: '00:00' },
    { title: 'Part 1', startMs: 60000, timestamp: '01:00' },
  ];
  const segments = [
    { startMs: 1000, text: 'Hello' },
    { startMs: 65000, text: 'World' },
  ];
  const enriched = assignChaptersToSegments(segments, chapters);
  assert.equal(enriched[0].chapter, 'Intro');
  assert.equal(enriched[1].chapter, 'Part 1');
});

test('generateMarkdown should produce valid Markdown document', () => {
  const md = generateMarkdown({
    videoDetails: {
      id: 'test1234567',
      title: 'Sample Video',
      author: 'Tech Guy',
      duration: 120,
    },
    segments: [
      { timestamp: '00:05', text: 'First sentence.', chapter: 'Intro' },
      { timestamp: '01:10', text: 'Second sentence.', chapter: 'Main' },
    ],
    chapters: [
      { title: 'Intro', timestamp: '00:00', startMs: 0 },
      { title: 'Main', timestamp: '01:00', startMs: 60000 },
    ],
    language: 'English',
    includeTimestamps: true,
  });

  assert.ok(md.includes('# Sample Video'));
  assert.ok(md.includes('**Channel:** Tech Guy'));
  assert.ok(md.includes('## Chapters'));
  assert.ok(md.includes('### Intro'));
  assert.ok(md.includes('[00:05] First sentence.'));
  assert.ok(md.includes('### Main'));
  assert.ok(md.includes('[01:10] Second sentence.'));
});

test('Integration: getTranscriptForVideo should extract real captions from Me at the zoo', async () => {
  const yt = await Innertube.create({ generate_session_locally: true, retrieve_player: false });
  const result = await getTranscriptForVideo(yt, 'jNQXAC9IVRw', {
    preferredLanguage: 'en',
    includeTimestamps: true,
  });

  assert.equal(result.success, true);
  assert.equal(result.videoDetails.title, 'Me at the zoo');
  assert.ok(result.segmentsCount > 0);
  assert.ok(result.wordCount > 10);
  assert.ok(result.markdown.includes('# Me at the zoo'));
  assert.ok(result.markdown.includes('elephants'));
  assert.ok(result.plainText.includes('elephants'));
});

test('Integration: getTranscriptForVideo should extract real captions from Rick Astley', async () => {
  const yt = await Innertube.create({ generate_session_locally: true, retrieve_player: false });
  const result = await getTranscriptForVideo(yt, 'dQw4w9WgXcQ', {
    preferredLanguage: 'en',
    includeTimestamps: true,
  });

  assert.equal(result.success, true);
  assert.ok(result.videoDetails.title.includes('Rick Astley'));
  assert.ok(result.segmentsCount > 30);
  assert.ok(result.wordCount > 100);
  assert.ok(result.markdown.includes('strangers to love'));
});
