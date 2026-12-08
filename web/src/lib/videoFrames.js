// Takes a few still frames out of a video on the phone, so each can be checked like a picture.
// Catches clips made fully by AI (Sora, Veo...) better than face swaps on a real video.

const AT = [0.1, 0.5, 0.9] // start, middle, end
const MAX_SIDE = 1280
const WAIT_MS = 8000

function once(el, event) {
  return new Promise((ok, fail) => {
    const timer = setTimeout(() => fail(new Error(`timeout: ${event}`)), WAIT_MS)
    el.addEventListener(event, () => { clearTimeout(timer); ok() }, { once: true })
    el.addEventListener('error', () => { clearTimeout(timer); fail(new Error('video error')) }, { once: true })
  })
}

/** Returns JPEG blobs (up to 3). Throws if the phone can't open the video. */
export async function videoFrames(file) {
  const url = URL.createObjectURL(file)
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  video.src = url
  try {
    await once(video, 'loadeddata')
    const k = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(video.videoWidth * k)
    canvas.height = Math.round(video.videoHeight * k)
    const ctx = canvas.getContext('2d')
    const frames = []
    for (const at of AT) {
      video.currentTime = (video.duration || 0) * at
      await once(video, 'seeked')
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.9))
      if (blob) frames.push(blob)
    }
    return frames
  } finally {
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}
