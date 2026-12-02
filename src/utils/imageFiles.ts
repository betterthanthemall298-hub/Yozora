const IMAGE_EXTENSION_REGEX = /\.(jpe?g|png|webp|gif|bmp|avif|svg|heic|heif)$/i;

export interface FilteredImageFilesResult {
  validFiles: File[];
  rejectedCount: number;
}

/**
 * Filters a FileList or File array to valid image files (by MIME type or image file extension).
 */
export function filterImageFiles(
  files: FileList | File[] | null | undefined
): FilteredImageFilesResult {
  if (!files) {
    return { validFiles: [], rejectedCount: 0 };
  }

  const list = Array.from(files);
  const validFiles: File[] = [];
  let rejectedCount = 0;

  for (const file of list) {
    if (!file) continue;
    const type = String(file.type || '').toLowerCase();
    const name = String(file.name || '');
    const isImage = type.startsWith('image/') || IMAGE_EXTENSION_REGEX.test(name);
    if (isImage) {
      validFiles.push(file);
    } else {
      rejectedCount += 1;
    }
  }

  return { validFiles, rejectedCount };
}

/**
 * Checks whether a DragEvent's DataTransfer carries files.
 */
export function dataTransferHasFiles(
  dataTransfer?: { types?: ArrayLike<string> | DOMStringList } | null
): boolean {
  if (!dataTransfer?.types) return false;
  return Array.from(dataTransfer.types).includes('Files');
}

/**
 * Returns a new array with the item at `fromIndex` moved to `toIndex`.
 */
export function moveItemInArray<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Processes multiple image files with bounded concurrency, preserving original selection order
 * and reporting progress as each file completes.
 */
export async function processImageBatch<T>(
  files: File[],
  processor: (file: File, index: number) => Promise<T>,
  options?: {
    concurrency?: number;
    onProgress?: (done: number, total: number) => void;
  }
): Promise<{ results: T[]; failedCount: number }> {
  const total = files.length;
  if (total === 0) {
    return { results: [], failedCount: 0 };
  }

  const concurrency = Math.max(1, Math.min(options?.concurrency ?? 3, total));
  const orderedSlots: Array<{ ok: true; value: T } | { ok: false }> = new Array(total);
  let nextIndex = 0;
  let doneCount = 0;

  const runWorker = async () => {
    while (nextIndex < total) {
      const current = nextIndex;
      nextIndex += 1;
      try {
        const value = await processor(files[current], current);
        orderedSlots[current] = { ok: true, value };
      } catch {
        orderedSlots[current] = { ok: false };
      } finally {
        doneCount += 1;
        options?.onProgress?.(doneCount, total);
      }
    }
  };

  await Promise.all(Array.from({ length: concurrency }, () => runWorker()));

  const results: T[] = [];
  let failedCount = 0;
  for (const slot of orderedSlots) {
    if (slot?.ok) {
      results.push(slot.value);
    } else {
      failedCount += 1;
    }
  }

  return { results, failedCount };
}
