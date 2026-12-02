/**
 * High-fidelity image processor for Beyond Store.
 * Preserves uploaded image quality at Full HD (FHD 1080p / 1920px max dimension)
 * and ultra-crisp WebP fidelity (90%), maintaining sharp fabric textures,
 * intricate garment prints, and true-to-life colors.
 */
import { storage } from "./firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { computeSquareCropRect } from "../utils/imageFiles";

export interface ImageProcessOptions {
  square?: boolean;
}

// Remove any legacy local storage flag that previously locked out storage
if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem('firebase_storage_disabled');
  } catch {}
}

/**
 * High-performance image processor for Beyond Store.
 * Delivers razor-sharp Retina/Full-HD clarity (1440px max dimension, or 1:1 square when options.square is true)
 * with lightweight modern WebP compression (~80KB-120KB per image).
 * Prevents site heaviness while keeping fabric textures and prints crystal clear.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1440,
  quality = 0.82,
  options?: ImageProcessOptions
): Promise<string> {
  return new Promise((resolve, reject) => {
    // If SVG or animated GIF, read as data URL directly without modification
    if (file.type === "image/svg+xml" || (file.type === "image/gif" && file.size < 512 * 1024)) {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (e) => reject(e);
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      const img = new Image();
      img.onload = () => {
        const originalWidth = img.naturalWidth || img.width;
        const originalHeight = img.naturalHeight || img.height;
        const forceSquare = Boolean(options?.square);

        // If the file is already small (under 120KB) and matches shape/dimensions,
        // preserve original bytes
        if (
          originalWidth <= maxDimension &&
          originalHeight <= maxDimension &&
          (!forceSquare || originalWidth === originalHeight) &&
          file.size <= 120 * 1024 &&
          (file.type === 'image/webp' || file.type === 'image/jpeg')
        ) {
          resolve(readerEvent.target?.result as string);
          return;
        }

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { alpha: true });
        if (!ctx) {
          resolve(readerEvent.target?.result as string);
          return;
        }

        // High quality bicubic filtering
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";

        if (forceSquare) {
          const { sx, sy, sw, sh, targetSize } = computeSquareCropRect(
            originalWidth,
            originalHeight,
            maxDimension
          );
          canvas.width = targetSize;
          canvas.height = targetSize;
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetSize, targetSize);
        } else {
          let width = originalWidth;
          let height = originalHeight;

          // Scale down smoothly to maxDimension if exceeding
          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(img, 0, 0, width, height);
        }

        // Convert to WebP first with crisp fidelity (0.82)
        let dataUrl = canvas.toDataURL("image/webp", quality);
        if (!dataUrl.startsWith("data:image/webp")) {
          dataUrl = canvas.toDataURL("image/jpeg", quality);
        }

        // Adaptive safety: ensure each image stays under ~130KB base64
        // so a product with 5-6 images stays under 600KB total, well within Firestore 1MB limits
        if (dataUrl.length > 160000) {
          let tuned = canvas.toDataURL("image/webp", 0.78);
          if (tuned.startsWith("data:image/webp") && tuned.length < dataUrl.length) {
            dataUrl = tuned;
          }
        }
        if (dataUrl.length > 140000) {
          let tuned = canvas.toDataURL("image/webp", 0.74);
          if (tuned.startsWith("data:image/webp") && tuned.length < dataUrl.length) {
            dataUrl = tuned;
          }
        }

        resolve(dataUrl);
      };
      img.onerror = () => {
        resolve(readerEvent.target?.result as string);
      };
      img.src = readerEvent.target?.result as string;
    };
    reader.onerror = (e) => reject(e);
    reader.readAsDataURL(file);
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, b64] = dataUrl.split(",");
  const mime = meta.match(/data:(.*);base64/)?.[1] || "image/jpeg";
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/**
 * Uploads an image with optimized Full HD resolution and crisp quality.
 * If Firebase Storage is accessible, uploads the WebP blob and returns the CDN URL;
 * otherwise instantly returns the optimized WebP data URL.
 */
export async function uploadImageFile(
  file: File,
  maxDimension = 1440,
  quality = 0.82,
  options?: ImageProcessOptions
): Promise<string> {
  const compressed = await compressImageFile(file, maxDimension, quality, options);

  // 1. Upload to backend /api/upload-image for instant static serving and 30-day browser caching
  try {
    const res = await fetch('/api/upload-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl: compressed })
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.url) return data.url;
    }
  } catch (e) {
    console.warn('Backend image upload fallback:', e);
  }

  // 2. Fallback to Firebase Storage if reachable
  try {
    const blob = dataUrlToBlob(compressed);
    const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
    const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const fileRef = ref(storage, path);
    const uploadPromise = uploadBytes(fileRef, blob, { contentType: blob.type }).then(() => getDownloadURL(fileRef));
    const timeoutPromise = new Promise<string>((_, reject) =>
      setTimeout(() => reject(new Error("Storage timeout - fallback to inline")), 1500)
    );
    const downloadUrl = await Promise.race([uploadPromise, timeoutPromise]);
    return downloadUrl;
  } catch {
    // 3. Last fallback to compressed WebP data URL
    return compressed;
  }
}

/**
 * Compress an existing base64 string if it exceeds FHD dimensions
 */
export async function compressDataUrl(
  dataUrl: string,
  maxDimension = 1440,
  quality = 0.82
): Promise<string> {
  if (!dataUrl.startsWith("data:image")) {
    return dataUrl;
  }
  // If small already (< 100KB), return as is
  if (dataUrl.length < 120000) {
    return dataUrl;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;
      if (width <= maxDimension && height <= maxDimension) {
        resolve(dataUrl);
        return;
      }
      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d", { alpha: true });
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, width, height);

      let res = canvas.toDataURL("image/webp", quality);
      if (!res.startsWith("data:image/webp")) {
        res = canvas.toDataURL("image/jpeg", quality);
      }
      resolve(res);
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
