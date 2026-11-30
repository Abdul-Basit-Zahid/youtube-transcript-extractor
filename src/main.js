/**
 * YouTube Clean Transcript & Chapter Extractor
 * Apify Actor Main Entrypoint
 */
import { Actor } from 'apify';
import { Innertube } from 'youtubei.js';
import { parseVideoId, getTranscriptForVideo } from './extractor.js';

await Actor.init();

// Switched off on 30 Nov 2026. Do not remove this without a data source that permits the use.
await Actor.fail("SWITCHED OFF: YouTube's terms restrict automated access without permission. No website is contacted and no results are charged.");

try {
  const input = (await Actor.getInput()) || {};
  const {
    videoUrls = ['https://www.youtube.com/watch?v=jNQXAC9IVRw'],
    preferredLanguage = 'en',
    includeTimestamps = true,
    maxVideos = 100,
  } = input;

  // Normalize input URLs / strings
  const rawList = Array.isArray(videoUrls) ? videoUrls : [videoUrls].filter(Boolean);
  const targetUrls = [];

  for (const item of rawList) {
    if (typeof item === 'string') {
      // Split by comma or newlines if user pasted multiple
      const splitItems = item.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
      targetUrls.push(...splitItems);
    } else if (item && typeof item === 'object' && item.url) {
      targetUrls.push(item.url.trim());
    }
  }

  const uniqueUrls = [...new Set(targetUrls)].slice(0, maxVideos);

  if (uniqueUrls.length === 0) {
    console.log('No valid YouTube video URLs provided in input.');
    await Actor.exit();
  }

  console.log(`Starting extraction for ${uniqueUrls.length} YouTube video(s)...`);

  // Initialize Innertube client with local session generation (avoids datacenter IP blocking)
  const yt = await Innertube.create({
    generate_session_locally: true,
    retrieve_player: false,
  });

  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < uniqueUrls.length; i++) {
    const rawUrl = uniqueUrls[i];
    const videoId = parseVideoId(rawUrl);

    if (!videoId) {
      console.warn(`[${i + 1}/${uniqueUrls.length}] Skipping invalid URL: ${rawUrl}`);
      failCount++;
      await Actor.pushData({
        url: rawUrl,
        success: false,
        error: 'Invalid YouTube video URL or ID format.',
      });
      continue;
    }

    console.log(`[${i + 1}/${uniqueUrls.length}] Processing video ID: ${videoId}...`);

    try {
      const result = await getTranscriptForVideo(yt, videoId, {
        preferredLanguage,
        includeTimestamps,
      });

      if (result.success) {
        // Charge Pay-Per-Event: 1 transcript extracted
        try {
          await Actor.charge({ eventName: 'transcript' });
        } catch {
          // Charging is skipped in local runs or unmonetized test runs
        }

        await Actor.pushData({
          url: `https://www.youtube.com/watch?v=${videoId}`,
          videoId,
          title: result.videoDetails.title,
          author: result.videoDetails.author,
          channelUrl: result.videoDetails.channelUrl,
          duration: result.videoDetails.duration,
          language: result.selectedLanguage,
          availableLanguages: result.availableLanguages,
          chaptersCount: result.chapters.length,
          chapters: result.chapters,
          segmentsCount: result.segmentsCount,
          wordCount: result.wordCount,
          markdown: result.markdown,
          plainText: result.plainText,
          segments: result.segments,
          extractedAt: new Date().toISOString(),
        });

        successCount++;
        console.log(`✓ Successfully extracted "${result.videoDetails.title}" (${result.wordCount} words, ${result.chapters.length} chapters)`);
      } else {
        failCount++;
        console.warn(`✗ ${result.error} (Video: ${videoId})`);
        await Actor.pushData({
          url: `https://www.youtube.com/watch?v=${videoId}`,
          videoId,
          title: result.videoDetails?.title,
          success: false,
          error: result.error,
          availableLanguages: result.availableLanguages,
        });
      }
    } catch (err) {
      failCount++;
      console.error(`✗ Error processing ${videoId}:`, err.message);
      await Actor.pushData({
        url: `https://www.youtube.com/watch?v=${videoId}`,
        videoId,
        success: false,
        error: err.message,
      });
    }
  }

  console.log(`\n========================================`);
  console.log(`Extraction Finished: ${successCount} succeeded, ${failCount} failed.`);
  console.log(`========================================`);
} catch (err) {
  console.error('Fatal Actor error:', err);
  throw err;
} finally {
  await Actor.exit();
}
