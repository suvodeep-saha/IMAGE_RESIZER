import { useEffect, useRef, useState } from 'react';
import {
  UploadCloud,
  FileImage,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
  ShieldCheck,
  Zap,
  Maximize2,
  ArrowRight,
} from 'lucide-react';
import { AWS_CONFIG } from '../config/awsConfig';
import {
  formatBytes,
  readImageDimensions,
  validateImageFile,
} from '../utils/imageHelpers';
import {
  pollForProcessedImage,
  requestPresignedUpload,
  uploadFileToS3PresignedUrl,
  verifyCloudFrontImage,
} from '../services/imageResizerApi';
import ComparisonCard from './ComparisonCard';

const PIPELINE_STEPS = [
  { id: 'presign', label: 'Request Secure Upload URL' },
  { id: 'uploading', label: 'Upload to Private S3 Input' },
  { id: 'processing', label: 'Lambda + Pillow Resize' },
  { id: 'verifying', label: 'CloudFront CDN Delivery' },
];

export default function ResizerWorkspace() {
  const fileInputRef = useRef(null);
  const abortControllerRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [originalDimensions, setOriginalDimensions] = useState(null);

  const [isDragging, setIsDragging] = useState(false);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'ready' | 'presign' | 'uploading' | 'processing' | 'verifying' | 'completed' | 'error'
  const [uploadProgress, setUploadProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [result, setResult] = useState(null);

  // Clean up object URL on file change or unmount
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const clearSelection = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    setOriginalDimensions(null);
    setPhase('idle');
    setUploadProgress(0);
    setStatusMessage('');
    setErrorMessage('');
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileSelection = async (file) => {
    if (!file) return;

    // Reset previous results/errors before validating
    setResult(null);
    setErrorMessage('');
    setUploadProgress(0);

    const validation = validateImageFile(file);
    if (!validation.valid) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setSelectedFile(null);
      setPreviewUrl('');
      setOriginalDimensions(null);
      setPhase('error');
      setErrorMessage(validation.error);
      return;
    }

    const nextPreviewUrl = URL.createObjectURL(file);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(nextPreviewUrl);
    setPhase('ready');
    setStatusMessage('Image validated and ready to upload to AWS S3.');

    try {
      const dims = await readImageDimensions(nextPreviewUrl);
      setOriginalDimensions(dims);
    } catch {
      setOriginalDimensions(null);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    const droppedFile = event.dataTransfer?.files?.[0];
    if (droppedFile) handleFileSelection(droppedFile);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleUploadAndResize = async () => {
    if (!selectedFile) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setErrorMessage('');
    setResult(null);
    setUploadProgress(0);

    try {
      // 1. Request short-lived pre-signed URL from secure backend
      setPhase('presign');
      setStatusMessage('Requesting a short-lived pre-signed S3 upload URL...');
      const presignData = await requestPresignedUpload(selectedFile);

      // 2. Upload directly to private S3 input bucket via pre-signed PUT URL
      setPhase('uploading');
      setStatusMessage(`Uploading image directly to ${AWS_CONFIG.inputBucketDisplay}...`);
      await uploadFileToS3PresignedUrl(
        presignData.uploadUrl,
        selectedFile,
        (percent) => setUploadProgress(percent),
        controller.signal
      );

      // 3. Poll secure backend until SuvoImageResizerFn writes the resized object to S3 output
      setPhase('processing');
      setStatusMessage(
        `S3 event triggered ${AWS_CONFIG.lambdaFunctionDisplay}. Waiting for Pillow resize...`
      );
      const statusData = await pollForProcessedImage(presignData.objectKey, {
        intervalMs: 1500,
        timeoutMs: 45000,
        signal: controller.signal,
        onPollUpdate: ({ elapsedSeconds }) => {
          setStatusMessage(
            `AWS Lambda (${AWS_CONFIG.lambdaFunctionDisplay}) is resizing your image... (${elapsedSeconds}s elapsed)`
          );
        },
      });

      // 4. Verify CloudFront actually delivers the resized image before showing success
      setPhase('verifying');
      setStatusMessage(
        `Optimized image detected in S3 output. Loading from ${AWS_CONFIG.cloudfrontDistributionDisplay}...`
      );
      const optimizedDimensions = await verifyCloudFrontImage(statusData.cloudfrontUrl);

      setResult({
        ...statusData,
        optimizedDimensions,
      });
      setPhase('completed');
      setStatusMessage('Image successfully resized by AWS Lambda and delivered via CloudFront.');
    } catch (err) {
      if (err?.message === 'Upload cancelled.' || err?.message === 'Processing check cancelled.') {
        setPhase('ready');
        setUploadProgress(0);
        setStatusMessage('Upload cancelled. You can try again or select another image.');
        return;
      }
      setPhase('error');
      setStatusMessage('');
      setErrorMessage(
        err?.message || 'An unexpected error occurred during AWS image processing.'
      );
    } finally {
      abortControllerRef.current = null;
    }
  };

  const isBusy =
    phase === 'presign' ||
    phase === 'uploading' ||
    phase === 'processing' ||
    phase === 'verifying';

  const currentStepIndex = PIPELINE_STEPS.findIndex((s) => s.id === phase);

  return (
    <section className="space-y-8">
      {/* Compact SaaS Hero Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Zap className="h-3.5 w-3.5" />
              Event-Driven Serverless Pipeline
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Serverless Image Resizer Using AWS
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              Upload a JPG, JPEG, or PNG image securely to Amazon S3. AWS Lambda automatically
              resizes and optimizes it with Python &amp; Pillow, then delivers the result globally
              through Amazon CloudFront.
            </p>
          </div>

          {/* Pipeline Spec Pills */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2 lg:w-72 shrink-0">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">Formats</p>
              <p className="text-xs font-bold text-slate-800">JPG, JPEG, PNG</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">Max Size</p>
              <p className="text-xs font-bold text-slate-800">{AWS_CONFIG.maxFileSizeMB} MB</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">Max Dimensions</p>
              <p className="text-xs font-bold text-slate-800">{AWS_CONFIG.maxDimensions}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">Compression</p>
              <p className="text-xs font-bold text-slate-800">JPEG Q{AWS_CONFIG.jpegQuality} / PNG</p>
            </div>
          </div>
        </div>
      </div>

      {/* Global Error Alert */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-rose-900">Processing Error</h2>
              <p className="mt-1 text-sm text-rose-800">{errorMessage}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage('')}
            className="rounded-lg p-1 text-rose-600 hover:bg-rose-100"
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Success Banner (only after real CloudFront verification) */}
      {phase === 'completed' && result && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 shadow-sm"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
          <div>
            <h2 className="text-sm font-bold text-emerald-900">
              Image Resized &amp; Verified Successfully
            </h2>
            <p className="mt-0.5 text-sm text-emerald-800">{statusMessage}</p>
          </div>
        </div>
      )}

      {/* Upload Dropzone & Pre-Upload Preview (shown when not yet completed) */}
      {phase !== 'completed' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
          {/* Drag-and-Drop Zone */}
          {!selectedFile ? (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-14 text-center transition-all ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50/70'
                  : 'border-slate-300 bg-slate-50/50 hover:border-indigo-400 hover:bg-indigo-50/30'
              }`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 transition-transform group-hover:scale-105">
                <UploadCloud className="h-7 w-7" />
              </div>

              <h2 className="mt-4 text-base font-bold text-slate-900 sm:text-lg">
                Drag and drop your image here
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Supports <span className="font-medium text-slate-700">JPG, JPEG, PNG</span> up to{' '}
                <span className="font-medium text-slate-700">{AWS_CONFIG.maxFileSizeMB} MB</span>
              </p>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
              >
                <FileImage className="h-4 w-4" />
                Browse Files
              </button>

              <div className="mt-6 flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Uploaded directly to private S3 via short-lived pre-signed URL
              </div>
            </div>
          ) : (
            /* Selected Image Preview + Action + Live Pipeline Progress */
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
              {/* Preview Box */}
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <div className="checkerboard-bg flex h-64 items-center justify-center p-4">
                    <img
                      src={previewUrl}
                      alt="Selected image preview"
                      className="max-h-full max-w-full rounded-lg object-contain shadow-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Metadata & Action Controls */}
              <div className="space-y-5 lg:col-span-7">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                      Ready for AWS Processing
                    </span>
                    <h2
                      className="mt-2 truncate max-w-md text-lg font-bold text-slate-900"
                      title={selectedFile.name}
                    >
                      {selectedFile.name}
                    </h2>
                  </div>

                  {!isBusy && (
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                {/* Pre-upload file details */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[11px] font-medium text-slate-500">File Size</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {formatBytes(selectedFile.size)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[11px] font-medium text-slate-500">Dimensions</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {originalDimensions
                        ? `${originalDimensions.width} × ${originalDimensions.height}`
                        : 'Reading...'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[11px] font-medium text-slate-500">Target Max</p>
                    <p className="mt-0.5 text-sm font-bold text-indigo-700 flex items-center gap-1">
                      <Maximize2 className="h-3.5 w-3.5" />
                      800 × 800
                    </p>
                  </div>
                </div>

                {/* Progress Pipeline & Status Message */}
                {(isBusy || statusMessage) && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="flex items-center gap-2 text-slate-800">
                        {isBusy && <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />}
                        {statusMessage}
                      </span>
                      {phase === 'uploading' && (
                        <span className="font-mono font-bold text-indigo-600">
                          {uploadProgress}%
                        </span>
                      )}
                    </div>

                    {/* Upload Progress Bar */}
                    {phase === 'uploading' && (
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all duration-200"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    )}

                    {/* 4-Stage Pipeline Tracker */}
                    {isBusy && (
                      <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
                        {PIPELINE_STEPS.map((step, index) => {
                          const done = currentStepIndex > index;
                          const active = currentStepIndex === index;
                          return (
                            <div
                              key={step.id}
                              className={`rounded-lg border px-2.5 py-2 text-[11px] font-medium transition-colors ${
                                done
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : active
                                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                                  : 'border-slate-200 bg-white text-slate-400'
                              }`}
                            >
                              <span className="block font-bold">
                                {done ? '✓ Done' : active ? '● Active' : `Step ${index + 1}`}
                              </span>
                              <span className="block truncate mt-0.5">{step.label}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleUploadAndResize}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Processing on AWS...
                      </>
                    ) : (
                      <>
                        Upload &amp; Resize Image
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>

                  {isBusy ? (
                    <button
                      type="button"
                      onClick={() => abortControllerRef.current?.abort()}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Choose Different File
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            onChange={(e) => handleFileSelection(e.target.files?.[0])}
            className="hidden"
          />
        </div>
      )}

      {/* Before & After Comparison Card */}
      {phase === 'completed' && result && selectedFile && (
        <ComparisonCard
          originalFile={selectedFile}
          originalPreviewUrl={previewUrl}
          originalDimensions={originalDimensions}
          result={result}
          onReset={clearSelection}
        />
      )}
    </section>
  );
}
