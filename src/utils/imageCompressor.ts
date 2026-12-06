/**
 * WebP/JPEG Image Compression Utility
 * Sıkıştırma motoru: Yüklenen tüm fotoğrafları istemci tarafında WebP/JPEG formatına dönüştürüp
 * 100-200 KB hedef boyutuna küçültür ve sunucuya /public/uploads/ dizinine kaydeder.
 */

export interface CompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0.1 to 1.0 (default: 0.82)
  maxSizeBytes?: number; // default: 200 * 1024 (200 KB)
  mimeType?: 'image/webp' | 'image/jpeg';
}

export interface CompressedImageResult {
  file: File;
  dataUrl: string;
  sizeBytes: number;
  sizeKb: number;
  width: number;
  height: number;
  format: 'webp' | 'jpeg' | 'png';
  savedPercentage: number;
}

/**
 * Loads an image from a File, Blob, or Data URL.
 */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(new Error('Görsel yüklenemedi: ' + String(e)));
    img.src = src;
  });
}

/**
 * Calculates scaled dimensions while preserving aspect ratio.
 */
function calculateDimensions(
  origWidth: number,
  origHeight: number,
  maxWidth: number,
  maxHeight: number
): { width: number; height: number } {
  let width = origWidth;
  let height = origHeight;

  if (width > maxWidth) {
    height = Math.round((height * maxWidth) / width);
    width = maxWidth;
  }

  if (height > maxHeight) {
    width = Math.round((width * maxHeight) / height);
    height = maxHeight;
  }

  return { width, height };
}

/**
 * Compresses an image file/dataUrl to WebP (or JPEG fallback) under 200 KB.
 */
export async function compressImage(
  input: File | Blob | string,
  options: CompressionOptions = {}
): Promise<CompressedImageResult> {
  const {
    maxWidth = 1400,
    maxHeight = 1400,
    quality = 0.82,
    maxSizeBytes = 200 * 1024, // 200 KB limit
    mimeType = 'image/webp',
  } = options;

  let originalSize = 0;
  let originalName = 'image.webp';
  let srcUrl = '';

  if (typeof input === 'string') {
    srcUrl = input;
    originalSize = Math.round((input.length * 3) / 4);
  } else {
    originalSize = input.size;
    if ('name' in input) {
      originalName = (input as File).name;
    }
    srcUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(input);
    });
  }

  const img = await loadImage(srcUrl);
  const { width, height } = calculateDimensions(img.naturalWidth || img.width, img.naturalHeight || img.height, maxWidth, maxHeight);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas context oluşturulamadı.');
  }

  // Draw background white for transparent PNGs converted to JPEG/WebP if needed
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  // Determine browser WebP support
  let targetMime: string = mimeType;
  let dataUrl = canvas.toDataURL(targetMime, quality);

  // If browser returned png when webp requested, fallback to jpeg
  if (targetMime === 'image/webp' && dataUrl.startsWith('data:image/png')) {
    targetMime = 'image/jpeg';
    dataUrl = canvas.toDataURL(targetMime, quality);
  }

  // Iterative quality reduction if still > maxSizeBytes (200 KB)
  let currentQuality = quality;
  let attempts = 0;
  while (dataUrl.length * 0.75 > maxSizeBytes && currentQuality > 0.4 && attempts < 5) {
    currentQuality -= 0.1;
    attempts++;
    dataUrl = canvas.toDataURL(targetMime, currentQuality);
  }

  const finalSizeBytes = Math.round(dataUrl.length * 0.75);
  const sizeKb = Math.round(finalSizeBytes / 1024);
  const savedPercentage = originalSize > 0 ? Math.max(0, Math.round(((originalSize - finalSizeBytes) / originalSize) * 100)) : 0;

  // Convert to File object
  const ext = targetMime === 'image/webp' ? '.webp' : '.jpg';
  const baseName = originalName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const finalFileName = `${baseName}_${Date.now()}${ext}`;

  // DataURL to Blob to File
  const byteString = atob(dataUrl.split(',')[1]);
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  const blob = new Blob([ab], { type: targetMime });
  const file = new File([blob], finalFileName, { type: targetMime });

  return {
    file,
    dataUrl,
    sizeBytes: finalSizeBytes,
    sizeKb,
    width,
    height,
    format: targetMime === 'image/webp' ? 'webp' : 'jpeg',
    savedPercentage,
  };
}

/**
 * Uploads a compressed image directly to the server's /public/uploads/ directory.
 * Returns the public static URL (e.g. /uploads/member-photos/image.webp)
 */
export async function uploadAndCompressImage(
  input: File | Blob | string,
  category: 'member-photos' | 'site-assets' | 'instructor-photos' = 'site-assets',
  options: CompressionOptions = {}
): Promise<{ url: string; fileName: string; sizeKb: number; savedPercentage: number }> {
  // Compress first
  const compressed = await compressImage(input, options);

  // Send to server with authorization token
  const token =
    typeof window !== 'undefined'
      ? sessionStorage.getItem('bk_judo_session_token') || localStorage.getItem('bk_judo_session_token')
      : null;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch('/api/media/upload', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      category,
      fileName: compressed.file.name,
      fileData: compressed.dataUrl,
    }),
  });

  const json = await response.json();
  if (!json.success) {
    throw new Error(json.error || 'Görsel sunucuya yüklenemedi.');
  }

  return {
    url: json.file.url,
    fileName: json.file.fileName,
    sizeKb: compressed.sizeKb,
    savedPercentage: compressed.savedPercentage,
  };
}
