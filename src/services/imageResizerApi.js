import { AWS_CONFIG } from '../config/awsConfig';

/**
 * Resolve API endpoint paths for either:
 * 1. Production AWS API Gateway URL (VITE_API_BASE_URL set) -> `${base}/presign`, `${base}/status`
 * 2. Local development server via Vite proxy (VITE_API_BASE_URL empty) -> `/api/presign`, `/api/status`
 */
function getApiEndpoint(route) {
  if (AWS_CONFIG.apiBaseUrl) {
    return `${AWS_CONFIG.apiBaseUrl}/${route}`;
  }
  return `/api/${route}`;
}

/**
 * Step 1: Request a short-lived S3 pre-signed PUT URL from the secure backend / API Gateway.
 */
export async function requestPresignedUpload(file) {
  const endpoint = getApiEndpoint('presign');

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fileName: file.name,
        contentType: file.type,
        fileSize: file.size,
      }),
    });
  } catch {
    throw new Error(
      'Unable to reach the backend API. Make sure the local API server (`npm run server`) is running or `VITE_API_BASE_URL` points to your deployed AWS API Gateway endpoint.'
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(
      data?.error || `Backend failed to issue an upload URL (HTTP ${response.status}).`
    );
  }

  if (!data?.uploadUrl || !data?.objectKey) {
    throw new Error('Backend returned an invalid pre-signed URL response.');
  }

  return data;
}

/**
 * Step 2: Upload the image directly to the private input S3 bucket using the pre-signed PUT URL.
 * Uses XMLHttpRequest so the UI can show real byte-level upload progress.
 */
export function uploadFileToS3PresignedUrl(uploadUrl, file, onProgress, signal) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', file.type);

    if (signal) {
      if (signal.aborted) {
        reject(new Error('Upload cancelled.'));
        return;
      }
      signal.addEventListener(
        'abort',
        () => {
          xhr.abort();
          reject(new Error('Upload cancelled.'));
        },
        { once: true }
      );
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        const percent = Math.round((event.loaded / event.total) * 100);
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        if (typeof onProgress === 'function') onProgress(100);
        resolve();
      } else {
        reject(
          new Error(
            `S3 upload failed with HTTP ${xhr.status}. Verify the input bucket CORS rules and pre-signed URL expiry.`
          )
        );
      }
    };

    xhr.onerror = () => {
      reject(
        new Error(
          'Network or CORS error while uploading directly to Amazon S3. Ensure the input S3 bucket has CORS configured for PUT requests from this origin.'
        )
      );
    };

    xhr.ontimeout = () => {
      reject(new Error('S3 upload timed out. Please check your internet connection and retry.'));
    };

    xhr.timeout = 60000;
    xhr.send(file);
  });
}

/**
 * Step 3: Poll the secure backend status endpoint until SuvoImageResizerFn writes
 * the optimized object into the private output S3 bucket.
 */
export async function pollForProcessedImage(
  objectKey,
  { intervalMs = 1500, timeoutMs = 45000, onPollUpdate, signal } = {}
) {
  const startedAt = Date.now();
  let attempt = 0;

  while (Date.now() - startedAt < timeoutMs) {
    if (signal?.aborted) {
      throw new Error('Processing check cancelled.');
    }

    attempt += 1;
    const elapsedSeconds = Math.floor((Date.now() - startedAt) / 1000);
    if (typeof onPollUpdate === 'function') {
      onPollUpdate({ attempt, elapsedSeconds });
    }

    const endpoint = `${getApiEndpoint('status')}?key=${encodeURIComponent(objectKey)}`;

    let response;
    try {
      response = await fetch(endpoint, { method: 'GET', cache: 'no-store', signal });
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error('Processing check cancelled.');
      }
      throw new Error(
        'Network error while checking image processing status from the backend API.'
      );
    }

    let data;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      throw new Error(
        data?.error || `Failed to check output bucket status (HTTP ${response.status}).`
      );
    }

    if (data?.status === 'completed' && data?.cloudfrontUrl) {
      return data;
    }

    await new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, intervalMs);
      if (signal) {
        signal.addEventListener(
          'abort',
          () => {
            clearTimeout(timer);
            reject(new Error('Processing check cancelled.'));
          },
          { once: true }
        );
      }
    });
  }

  throw new Error(
    `Processing timed out after ${Math.round(
      timeoutMs / 1000
    )} seconds. The optimized image was not found in the output bucket (${AWS_CONFIG.outputBucketDisplay}/resized/). Please check AWS Lambda (${AWS_CONFIG.lambdaFunctionDisplay}) CloudWatch logs and S3 event trigger configuration.`
  );
}

/**
 * Step 4: Confirm the CloudFront URL actually loads a valid image and extract its dimensions.
 * Called ONLY after S3 HeadObject confirms the output object exists (preventing CloudFront 403/404 negative caching).
 */
export function verifyCloudFrontImage(cloudfrontUrl, retries = 3) {
  return new Promise((resolve, reject) => {
    let attemptsLeft = retries;

    const attemptLoad = () => {
      const img = new Image();
      // Bust cache only on retry if an edge node was still propagating
      const urlToLoad =
        attemptsLeft < retries ? `${cloudfrontUrl}?retry=${Date.now()}` : cloudfrontUrl;

      img.onload = () => {
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      };

      img.onerror = () => {
        attemptsLeft -= 1;
        if (attemptsLeft > 0) {
          setTimeout(attemptLoad, 1200);
        } else {
          reject(
            new Error(
              'The resized image was created in S3, but CloudFront could not deliver it yet. Verify CloudFront Origin Access Control (OAC) permissions on the output bucket.'
            )
          );
        }
      };

      img.src = urlToLoad;
    };

    attemptLoad();
  });
}

/**
 * Download the optimized image cleanly via Blob when CloudFront CORS is enabled,
 * falling back to opening the CloudFront asset in a new tab if CORS blocks fetch().
 */
export async function downloadOptimizedImage(cloudfrontUrl, downloadFilename) {
  try {
    const response = await fetch(cloudfrontUrl, { mode: 'cors' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = downloadFilename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
    return { method: 'blob' };
  } catch {
    // Fallback if CloudFront does not have CORS headers configured yet
    const anchor = document.createElement('a');
    anchor.href = cloudfrontUrl;
    anchor.download = downloadFilename;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    return { method: 'redirect' };
  }
}
