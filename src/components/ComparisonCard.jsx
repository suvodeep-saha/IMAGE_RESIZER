import { useState } from 'react';
import {
  Download,
  ExternalLink,
  Copy,
  Check,
  Columns2,
  SlidersHorizontal,
  ArrowDownRight,
  RotateCcw,
  Sparkles,
  Info,
} from 'lucide-react';
import {
  buildDownloadFilename,
  calculateSpaceSaved,
  formatBytes,
} from '../utils/imageHelpers';
import { downloadOptimizedImage } from '../services/imageResizerApi';

export default function ComparisonCard({
  originalFile,
  originalPreviewUrl,
  originalDimensions,
  result,
  onReset,
}) {
  const [viewMode, setViewMode] = useState('side-by-side'); // 'side-by-side' | 'slider'
  const [sliderPos, setSliderPos] = useState(50);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadNote, setDownloadNote] = useState('');

  const savings = calculateSpaceSaved(originalFile.size, result.optimizedSize);
  const downloadFilename = buildDownloadFilename(originalFile.name, result.outputKey);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(result.cloudfrontUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    setDownloadNote('');
    try {
      const outcome = await downloadOptimizedImage(result.cloudfrontUrl, downloadFilename);
      if (outcome.method === 'redirect') {
        setDownloadNote(
          'Opened CloudFront image in a new tab (enable CloudFront CORS headers for direct one-click file downloads).'
        );
      }
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Metrics & Actions Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              Optimization Complete
            </div>
            <h3 className="mt-2 text-lg font-bold text-slate-900">
              Before &amp; After Comparison
            </h3>
            <p className="text-sm text-slate-500">
              Processed by <span className="font-mono text-slate-700">SuvoImageResizerFn</span> and
              delivered via Amazon CloudFront.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60 transition-colors"
            >
              <Download className="h-4 w-4" />
              {downloading ? 'Preparing Download...' : 'Download Optimized Image'}
            </button>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              Resize Another
            </button>
          </div>
        </div>

        {downloadNote && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-800">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{downloadNote}</span>
          </div>
        )}

        {/* 4 Summary Metric Tiles */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="text-xs font-medium text-slate-500">Original File Size</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {formatBytes(originalFile.size)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {originalDimensions
                ? `${originalDimensions.width} × ${originalDimensions.height} px`
                : 'Original'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="text-xs font-medium text-slate-500">Optimized File Size</p>
            <p className="mt-1 text-lg font-bold text-indigo-700">
              {formatBytes(result.optimizedSize)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {result.optimizedDimensions
                ? `${result.optimizedDimensions.width} × ${result.optimizedDimensions.height} px`
                : 'Resized'}
            </p>
          </div>

          <div
            className={`rounded-xl border p-3.5 ${
              savings.isSmaller
                ? 'border-emerald-200 bg-emerald-50/70'
                : 'border-amber-200 bg-amber-50/70'
            }`}
          >
            <p
              className={`text-xs font-medium ${
                savings.isSmaller ? 'text-emerald-700' : 'text-amber-800'
              }`}
            >
              Space Saved (%)
            </p>
            <p
              className={`mt-1 text-lg font-bold flex items-center gap-1 ${
                savings.isSmaller ? 'text-emerald-700' : 'text-amber-800'
              }`}
            >
              {savings.isSmaller ? (
                <>
                  <ArrowDownRight className="h-4 w-4" />
                  {savings.percentage.toFixed(1)}%
                </>
              ) : savings.isEqual ? (
                '0.0%'
              ) : (
                `+${Math.abs(savings.percentage).toFixed(1)}%`
              )}
            </p>
            <p
              className={`mt-0.5 text-xs ${
                savings.isSmaller ? 'text-emerald-700' : 'text-amber-800'
              }`}
            >
              {savings.isSmaller
                ? `${formatBytes(savings.bytesSaved)} reduced`
                : savings.isEqual
                ? 'Same file size'
                : 'Input was already compressed'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="text-xs font-medium text-slate-500">Output Object Key</p>
            <p
              className="mt-1 truncate font-mono text-xs font-semibold text-slate-800"
              title={result.outputKey}
            >
              {result.outputKey}
            </p>
            <p className="mt-1 text-xs text-slate-500">CloudFront CDN Ready</p>
          </div>
        </div>

        {/* Non-smaller info notice when original image was already smaller/heavily compressed */}
        {!savings.isSmaller && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
            <p>
              <strong>Note:</strong> This image was already smaller than 800 × 800 px or heavily
              compressed before upload, so re-encoding with Pillow (JPEG quality 85 / PNG
              optimization) produced a file of equal or slightly larger byte size. Try uploading a
              larger high-resolution photo (e.g., 2000 × 1500 px) to see significant size
              reduction.
            </p>
          </div>
        )}
      </div>

      {/* View Mode Switcher + Preview Area */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setViewMode('side-by-side')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'side-by-side'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              Side-by-Side
            </button>
            <button
              type="button"
              onClick={() => setViewMode('slider')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'slider'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Comparison Slider
            </button>
          </div>

          {/* CloudFront Delivery Link */}
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
            <span className="font-medium text-slate-500">CDN URL:</span>
            <span
              className="max-w-[200px] sm:max-w-[280px] truncate font-mono text-slate-700"
              title={result.cloudfrontUrl}
            >
              {result.cloudfrontUrl}
            </span>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-indigo-600 hover:bg-indigo-50 font-medium"
              title="Copy CloudFront URL"
            >
              {copiedUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedUrl ? 'Copied' : 'Copy'}
            </button>
            <a
              href={result.cloudfrontUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center text-slate-500 hover:text-indigo-600"
              title="Open CloudFront image in new tab"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {viewMode === 'side-by-side' ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Original Card */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Original Image
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                  {formatBytes(originalFile.size)}
                </span>
              </div>
              <div className="checkerboard-bg flex h-72 items-center justify-center p-4 sm:h-80">
                <img
                  src={originalPreviewUrl}
                  alt="Original uploaded preview"
                  className="max-h-full max-w-full rounded-lg object-contain shadow-sm"
                />
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
                <span className="truncate max-w-[180px]" title={originalFile.name}>
                  {originalFile.name}
                </span>
                <span className="font-mono">
                  {originalDimensions
                    ? `${originalDimensions.width} × ${originalDimensions.height} px`
                    : '—'}
                </span>
              </div>
            </div>

            {/* Optimized Card */}
            <div className="overflow-hidden rounded-xl border border-indigo-200 bg-indigo-50/20">
              <div className="flex items-center justify-between border-b border-indigo-100 bg-white px-4 py-2.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
                  Optimized Image (CloudFront)
                </span>
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                  {formatBytes(result.optimizedSize)}
                </span>
              </div>
              <div className="checkerboard-bg flex h-72 items-center justify-center p-4 sm:h-80">
                <img
                  src={result.cloudfrontUrl}
                  alt="Optimized resized preview from CloudFront"
                  className="max-h-full max-w-full rounded-lg object-contain shadow-sm"
                />
              </div>
              <div className="flex items-center justify-between border-t border-indigo-100 bg-white px-4 py-2.5 text-xs text-slate-600">
                <span className="font-medium text-indigo-700">{savings.label}</span>
                <span className="font-mono">
                  {result.optimizedDimensions
                    ? `${result.optimizedDimensions.width} × ${result.optimizedDimensions.height} px`
                    : '—'}
                </span>
              </div>
            </div>
          </div>
        ) : (
          /* Interactive Slider Comparison View */
          <div className="space-y-3">
            <div className="relative mx-auto h-80 w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 checkerboard-bg select-none sm:h-96">
              {/* Optimized (Underlay - Right Side) */}
              <img
                src={result.cloudfrontUrl}
                alt="Optimized"
                className="absolute inset-0 h-full w-full object-contain p-4"
              />

              {/* Original (Clipped Overlay - Left Side) */}
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
              >
                <img
                  src={originalPreviewUrl}
                  alt="Original"
                  className="h-full w-full object-contain p-4"
                />
              </div>

              {/* Divider Line */}
              <div
                className="pointer-events-none absolute inset-y-0 w-0.5 bg-indigo-600 shadow"
                style={{ left: `${sliderPos}%` }}
              >
                <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-indigo-200 bg-white px-2 py-1 text-[10px] font-bold text-indigo-700 shadow-md">
                  ↔
                </div>
              </div>

              {/* Corner Badges */}
              <span className="pointer-events-none absolute left-3 top-3 rounded-md bg-slate-900/75 px-2.5 py-1 text-[11px] font-semibold text-white">
                Original ({formatBytes(originalFile.size)})
              </span>
              <span className="pointer-events-none absolute right-3 top-3 rounded-md bg-indigo-600/90 px-2.5 py-1 text-[11px] font-semibold text-white">
                Optimized ({formatBytes(result.optimizedSize)})
              </span>
            </div>

            <div className="mx-auto flex max-w-2xl items-center gap-3">
              <span className="text-xs font-medium text-slate-500">Original</span>
              <input
                type="range"
                min={0}
                max={100}
                value={sliderPos}
                onChange={(e) => setSliderPos(Number(e.target.value))}
                aria-label="Comparison slider"
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600"
              />
              <span className="text-xs font-medium text-indigo-600">Optimized</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
