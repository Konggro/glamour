'use client';

// Shrinks phone photos in the browser before upload (Vercel limits uploads to ~4.5 MB).
export async function compressImage(file, maxSize = 1600, quality = 0.82) {
  if (!file || !file.type?.startsWith('image/')) {
    throw new Error('Зөвхөн зураг оруулна уу.');
  }

  let source;
  try {
    source = await createImageBitmap(file);
  } catch {
    source = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Зургийг уншиж чадсангүй. Өөр зураг сонгоно уу.'));
      img.src = URL.createObjectURL(file);
    });
  }

  const w = source.width;
  const h = source.height;
  const scale = Math.min(1, maxSize / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  if (!blob) throw new Error('Зургийг боловсруулж чадсангүй.');
  return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
}
