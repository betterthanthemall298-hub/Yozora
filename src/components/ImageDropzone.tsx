import React, { useRef, useState } from 'react';
import { Upload, ImagePlus } from 'lucide-react';
import { dataTransferHasFiles, filterImageFiles } from '../utils/imageFiles';

interface ImageDropzoneProps {
  id?: string;
  inputId?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  multiple?: boolean;
  disabled?: boolean;
  isProcessing?: boolean;
  progress?: { done: number; total: number } | null;
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  compact?: boolean;
  className?: string;
  children?: React.ReactNode;
  onFilesSelected: (files: File[]) => void | Promise<void>;
  onRejectedFiles?: (rejectedCount: number) => void;
}

export const ImageDropzone: React.FC<ImageDropzoneProps> = ({
  id,
  inputId,
  inputRef,
  multiple = true,
  disabled = false,
  isProcessing = false,
  progress = null,
  title,
  subtitle,
  buttonLabel,
  compact = false,
  className = '',
  children,
  onFilesSelected,
  onRejectedFiles
}) => {
  const internalInputRef = useRef(null as HTMLInputElement | null);
  const resolvedInputRef = inputRef || internalInputRef;
  const dragDepthRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const isBusy = disabled || isProcessing;

  const handlePickedFiles = (fileList: FileList | File[] | null | undefined) => {
    if (isBusy) return;
    const { validFiles, rejectedCount } = filterImageFiles(fileList);
    if (rejectedCount > 0) {
      onRejectedFiles?.(rejectedCount);
    }
    if (validFiles.length === 0) return;
    const filesToPass = multiple ? validFiles : validFiles.slice(0, 1);
    void onFilesSelected(filesToPass);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handlePickedFiles(e.target.files);
    e.target.value = '';
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    if (!dataTransferHasFiles(e.dataTransfer)) return;
    e.preventDefault();
    e.stopPropagation();
    if (isBusy) return;
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!dataTransferHasFiles(e.dataTransfer)) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = isBusy ? 'none' : 'copy';
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!dataTransferHasFiles(e.dataTransfer)) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (!dataTransferHasFiles(e.dataTransfer)) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    handlePickedFiles(e.dataTransfer.files);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const pastedFiles = e.clipboardData?.files;
    if (pastedFiles && pastedFiles.length > 0) {
      e.preventDefault();
      handlePickedFiles(pastedFiles);
    }
  };

  const openPicker = () => {
    if (isBusy) return;
    resolvedInputRef.current?.click();
  };

  const defaultTitle = multiple
    ? 'اسحب الصور وأفلتها هنا من جهازك'
    : 'اسحب الصورة وأفلتها هنا من جهازك';
  const defaultSubtitle = multiple
    ? 'يمكنك تحديد أو سحب عدة صور معاً في نفس الوقت — تُحفظ بدقة Full HD'
    : 'أو اضغط لاختيار صورة من جهازك';

  const progressPct =
    progress && progress.total > 0
      ? Math.min(100, Math.round((progress.done / progress.total) * 100))
      : 0;

  return (
    <div
      id={id}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onPaste={handlePaste}
      className={`relative rounded-2xl border-2 border-dashed transition-all duration-200 ${
        isDragging
          ? 'border-amber-400 bg-amber-500/10 ring-2 ring-amber-400/25 scale-[1.01]'
          : 'border-stone-700/90 hover:border-stone-500 bg-stone-950/75'
      } ${isBusy ? 'opacity-70' : ''} ${className}`}
    >
      <input
        id={inputId}
        ref={resolvedInputRef}
        type="file"
        accept="image/*"
        multiple={multiple}
        onChange={handleInputChange}
        className="hidden"
      />

      <button
        type="button"
        disabled={isBusy}
        onClick={openPicker}
        aria-label={title || defaultTitle}
        className={`w-full text-center cursor-pointer disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-2xl ${
          compact ? 'px-4 py-3.5' : 'px-4 py-5 sm:py-6'
        }`}
      >
        {isProcessing ? (
          <div className="flex flex-col items-center justify-center gap-2">
            <div className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-bold text-stone-100">
              {progress && progress.total > 1
                ? `جاري تجهيز ورفع ${progress.done} من ${progress.total} صور...`
                : 'جاري تجهيز الصورة بدقة Full HD...'}
            </span>
            {progress && progress.total > 1 && (
              <div className="w-48 max-w-full h-1.5 rounded-full bg-stone-800 overflow-hidden mt-0.5">
                <div
                  className="h-full bg-amber-400 transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            )}
          </div>
        ) : isDragging ? (
          <div className="flex flex-col items-center justify-center gap-1.5 pointer-events-none">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 flex items-center justify-center">
              <ImagePlus className="w-5 h-5" />
            </div>
            <p className="text-xs sm:text-sm font-black text-amber-300">
              {multiple ? 'أفلت الصور هنا لرفعها فوراً' : 'أفلت الصورة هنا لرفعها فوراً'}
            </p>
            <span className="text-[11px] text-amber-200/80">
              {multiple ? 'سيتم إضافة جميع الصور المختارة دفعة واحدة' : 'سيتم تحديث الصورة مباشرة'}
            </span>
          </div>
        ) : compact ? (
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-stone-900 border border-stone-700 text-stone-200 flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4" />
            </div>
            <div className="text-center sm:text-right">
              <p className="text-xs font-bold text-stone-100">{title || defaultTitle}</p>
              <p className="text-[11px] text-stone-400 mt-0.5">{subtitle || defaultSubtitle}</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2">
            <div className="w-11 h-11 rounded-2xl bg-stone-900 border border-stone-700/80 text-stone-200 flex items-center justify-center shadow-sm">
              <ImagePlus className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-xs sm:text-sm font-extrabold text-stone-100">
                {title || defaultTitle}
              </p>
              <p className="text-[11px] text-stone-400 leading-relaxed">
                {subtitle || defaultSubtitle}
              </p>
            </div>
            <span className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-100 text-[11px] font-bold">
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span>{buttonLabel || (multiple ? 'اختيار عدة صور من الجهاز' : 'اختيار صورة من الجهاز')}</span>
            </span>
          </div>
        )}
      </button>

      {children && (
        <div className="px-3 pb-3 pt-1 border-t border-stone-800/70">
          {children}
        </div>
      )}
    </div>
  );
};
