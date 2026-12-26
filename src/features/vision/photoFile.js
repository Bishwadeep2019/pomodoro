/** Turns a picked, dropped or pasted file into a photo that is small enough to keep. */
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const MAX_BYTES = 40 * 1024 * 1024;
const MAX_SIDE = 1200;
const QUALITY = 0.88;

const shortName = (name) => (name.length > 32 ? `${name.slice(0, 20)}…${name.slice(-9)}` : name) || 'That file';

/** Resolves to { blob, ratio }. Rejects with an Error whose message can be shown as it is. */
export async function readPhoto(file) {
  const name = shortName(file.name ?? '');
  if (!PHOTO_TYPES.includes(file.type)) throw new Error(`${name} is not a photo this board can use. Try a JPEG, PNG or WebP.`);
  if (file.size > MAX_BYTES) throw new Error(`${name} is over 40 MB. Try a smaller copy.`);

  let picture;
  try {
    picture = await createImageBitmap(file);
  } catch {
    throw new Error(`${name} could not be opened. It may be damaged or too large.`);
  }
  const { width, height } = picture;
  const shrink = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * shrink));
  canvas.height = Math.max(1, Math.round(height * shrink));
  const c = canvas.getContext('2d');
  c.fillStyle = 'white'; // JPEG has no transparency
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.imageSmoothingQuality = 'high';
  c.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', QUALITY));
  if (!blob) throw new Error(`${name} could not be opened. It may be damaged or too large.`);
  return { blob, ratio: width / height };
}
