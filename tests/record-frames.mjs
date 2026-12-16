// Encode actual compositor or canvas frames on their original timeline.
// Waiting for decoded images before starting VP8 avoids dropping the initial
// keyframe while rendering an active, GPU-backed board at the same time.
export async function recordFrames(page, frames, width, height) {
  const webm = await page.evaluate(
    async ({ frames, width, height }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp8',
        videoBitsPerSecond: 1800000,
      });
      const chunks = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      const done = new Promise((resolve) => (recorder.onstop = resolve));
      const images = await Promise.all(
        frames.map(async ({ data }) => {
          const img = new Image();
          img.src = 'data:image/jpeg;base64,' + data;
          await img.decode();
          return img;
        }),
      );
      ctx.drawImage(images[0], 0, 0, width, height);
      recorder.start(250);
      // Frame capture starts asynchronously on Chromium. Confirm that the
      // encoder has produced a video cluster before replaying a short clip.
      const limit = performance.now() + 8000;
      while (!chunks.some((c) => c.size > 256) && performance.now() < limit) {
        ctx.drawImage(images[0], 0, 0, width, height);
        await new Promise((r) => setTimeout(r, 40));
      }
      const start = performance.now();
      for (const [i, f] of frames.entries()) {
        const dt = (f.at - frames[0].at) * 1000 - (performance.now() - start);
        if (dt > 1) await new Promise((r) => setTimeout(r, dt));
        ctx.drawImage(images[i], 0, 0, width, height);
      }
      await new Promise((r) => setTimeout(r, 460));
      recorder.stop();
      await done;
      for (const track of stream.getTracks()) track.stop();
      const blob = new Blob(chunks, { type: 'video/webm' });
      return new Promise((resolve) => {
        const fr = new FileReader();
        fr.onload = () => resolve(fr.result.split(',')[1]);
        fr.readAsDataURL(blob);
      });
    },
    { frames, width, height },
  );
  const bytes = Buffer.from(webm, 'base64');
  if (bytes.length < 10000) throw Error('Empty recording: ' + bytes.length);
  const decoded = await page.evaluate(async (webm) => {
    const video = document.createElement('video');
    video.muted = true;
    video.src = 'data:video/webm;base64,' + webm;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Video playback timed out')), 15000);
      video.onended = () => {
        clearTimeout(timer);
        resolve([
          video.videoWidth,
          video.videoHeight,
          video.getVideoPlaybackQuality().totalVideoFrames,
        ]);
      };
      video.onerror = () => reject(new Error('Video did not decode'));
      video.playbackRate = 2;
      video.play().catch(reject);
    });
  }, webm);
  if (decoded[0] !== width || decoded[1] !== height || decoded[2] < 8)
    throw Error('Incomplete playback: ' + decoded);
  console.log('Decoded', decoded[2], 'frames at', width, height);
  return bytes;
}
