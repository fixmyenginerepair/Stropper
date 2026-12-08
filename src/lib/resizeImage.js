// Photo sizing, taken from Dad's stropper_change.php:
//  - upload_picture() accepted only JPG, PNG and GIF.
//  - createthumb() fit every picture inside a 400 x 400 box, keeping its shape:
//    the longest side becomes 400 px and the other side is scaled to match. Nothing is cropped.
//  - GIFs were stored as uploaded (createthumb skipped them).
// One change: a picture already smaller than the box is left alone rather than enlarged,
// so it does not go blurry.
export const MAX_SIDE = 400;
export const MAX_PHOTOS = 4;
const ALLOWED = ['image/jpeg', 'image/pjpeg', 'image/png', 'image/x-png', 'image/gif'];

export function isAllowedPhoto(file) {
  return ALLOWED.includes(file.type) || /\.(jpe?g|png|gif)$/i.test(file.name || '');
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not read ${file.name}`));
    };
    img.src = url;
  });
}

export async function resizePhoto(file, maxSide = MAX_SIDE) {
  if (file.type === 'image/gif' || /\.gif$/i.test(file.name || '')) return file;
  const { img, url } = await loadImage(file);
  try {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const scale = Math.min(1, maxSide / Math.max(w, h));
    if (scale === 1 && file.size < 500 * 1024) return file;
    const tw = Math.round(w * scale);
    const th = Math.round(h * scale);
    const canvas = document.createElement('canvas');
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    const png = file.type.includes('png');
    if (!png) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, tw, th);
    }
    ctx.drawImage(img, 0, 0, tw, th);
    const type = png ? 'image/png' : 'image/jpeg';
    const blob = await new Promise((r) => canvas.toBlob(r, type, 0.9));
    const name = (file.name || 'photo').replace(/\.[^.]+$/, '') + (png ? '.png' : '.jpg');
    return new File([blob], name, { type });
  } finally {
    URL.revokeObjectURL(url);
  }
}
