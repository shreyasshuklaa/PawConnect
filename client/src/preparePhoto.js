export function captureFrame(video) {
  if (!video?.videoWidth || !video.videoHeight || video.readyState < 2) {
    throw new Error("Camera not ready");
  }
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.84, 0.68, 0.48, 0.32]) {
    const photo = canvas.toDataURL("image/jpeg", quality);
    if (photo.length < 860000) return photo;
  }
  throw new Error("Camera frame too large");
}
