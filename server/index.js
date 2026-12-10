/**
 * Local Backend API Server for Serverless Image Resizer Using AWS
 * ----------------------------------------------------------------
 * Mirrors the AWS API Gateway + Lambda endpoints (/api/presign, /api/status, /api/health)
 * for local development using `npm run server` or `npm run dev:all`.
 *
 * Security:
 * - Reads AWS credentials strictly from the server environment (~/.aws/credentials or private .env).
 * - Never exposes AWS keys or secret configuration to the Vite frontend bundle.
 * - Keeps both S3 buckets private and validates file type & size before issuing a pre-signed URL.
 */

import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { S3Client, PutObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const PORT = Number(process.env.PORT || 3001);
const AWS_REGION = process.env.AWS_REGION || 'ap-south-1';
const INPUT_BUCKET = process.env.INPUT_BUCKET_NAME || 'suvo-img-resizer-input-20261202-7391';
const OUTPUT_BUCKET = process.env.OUTPUT_BUCKET_NAME || 'suvo-img-resizer-output-20261202-7391';
const CLOUDFRONT_DOMAIN = (
  process.env.CLOUDFRONT_DOMAIN || 'https://d2ctgkyt6k7su.cloudfront.net'
).replace(/\/+$/, '');
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'http://localhost:5173';
const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_BYTES || 5 * 1024 * 1024);
const PRESIGN_EXPIRY_SECONDS = 120;

const ALLOWED_CONTENT_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

const SAFE_KEY_PATTERN = /^[a-zA-Z0-9._-]{1,120}\.(jpg|jpeg|png)$/i;

const s3Client = new S3Client({ region: AWS_REGION });

const app = express();
app.use(
  cors({
    origin: ALLOWED_ORIGIN === '*' ? true : ALLOWED_ORIGIN.split(',').map((s) => s.trim()),
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  })
);
app.use(express.json({ limit: '16kb' }));

function sanitizeStem(filename) {
  const base = path.basename(filename || 'image');
  const parsed = path.parse(base);
  const cleaned = parsed.name
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '')
    .toLowerCase();
  return (cleaned || 'image').slice(0, 48);
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'suvo-image-resizer-local-api',
    region: AWS_REGION,
    inputBucket: INPUT_BUCKET,
    outputBucket: OUTPUT_BUCKET,
  });
});

app.post('/api/presign', async (req, res) => {
  try {
    const { fileName, contentType, fileSize } = req.body || {};

    if (typeof fileName !== 'string' || !fileName.trim()) {
      return res.status(400).json({ error: 'fileName is required.' });
    }

    const normalizedType = typeof contentType === 'string' ? contentType.trim().toLowerCase() : '';
    if (!ALLOWED_CONTENT_TYPES[normalizedType]) {
      return res.status(400).json({
        error: 'Unsupported file type. Only JPG, JPEG, and PNG images are allowed.',
      });
    }

    const numericSize = Number(fileSize);
    if (!Number.isFinite(numericSize) || numericSize <= 0 || numericSize > MAX_UPLOAD_BYTES) {
      return res.status(400).json({
        error: `File size must be between 1 byte and ${Math.floor(MAX_UPLOAD_BYTES / (1024 * 1024))} MB.`,
      });
    }

    const ext = ALLOWED_CONTENT_TYPES[normalizedType];
    const safeStem = sanitizeStem(fileName);
    const shortId = crypto.randomBytes(4).toString('hex');
    const objectKey = `${Math.floor(Date.now() / 1000)}-${shortId}-${safeStem}${ext}`;
    const expectedOutputKey = `resized/${objectKey}`;

    const command = new PutObjectCommand({
      Bucket: INPUT_BUCKET,
      Key: objectKey,
      ContentType: normalizedType,
    });

    const uploadUrl = await getSignedUrl(s3Client, command, {
      expiresIn: PRESIGN_EXPIRY_SECONDS,
    });

    return res.json({
      uploadUrl,
      objectKey,
      expectedOutputKey,
      expiresIn: PRESIGN_EXPIRY_SECONDS,
      contentType: normalizedType,
    });
  } catch (err) {
    console.error('Presign generation failed:', err);
    return res.status(500).json({
      error:
        'Failed to generate secure S3 upload URL. Verify local AWS credentials and IAM permissions.',
    });
  }
});

app.get('/api/status', async (req, res) => {
  const objectKey = typeof req.query.key === 'string' ? req.query.key.trim() : '';

  if (!SAFE_KEY_PATTERN.test(objectKey)) {
    return res.status(400).json({ error: 'Invalid or missing image key parameter.' });
  }

  const parsed = path.parse(objectKey);
  const candidates = [`resized/${objectKey}`];
  if (parsed.ext.toLowerCase() === '.jpeg') {
    candidates.push(`resized/${parsed.name}.jpg`);
  }

  for (const outputKey of candidates) {
    try {
      const head = await s3Client.send(
        new HeadObjectCommand({
          Bucket: OUTPUT_BUCKET,
          Key: outputKey,
        })
      );

      return res.json({
        status: 'completed',
        outputKey,
        cloudfrontUrl: `${CLOUDFRONT_DOMAIN}/${outputKey}`,
        optimizedSize: head.ContentLength ?? 0,
        contentType: head.ContentType ?? '',
        lastModified: head.LastModified ? head.LastModified.toISOString() : null,
      });
    } catch (err) {
      const statusCode = err?.$metadata?.httpStatusCode;
      const errName = err?.name || '';
      if (statusCode === 404 || statusCode === 403 || errName === 'NotFound' || errName === 'NoSuchKey') {
        continue;
      }
      console.error('S3 HeadObject check failed:', err);
      return res.status(500).json({
        error: 'Unable to check output S3 bucket status. Verify AWS credentials and network access.',
      });
    }
  }

  return res.json({
    status: 'processing',
    expectedOutputKey: candidates[0],
  });
});

app.listen(PORT, () => {
  console.log(`Serverless Image Resizer local API listening on http://localhost:${PORT}`);
  console.log(`Region: ${AWS_REGION} | Input: ${INPUT_BUCKET} | Output: ${OUTPUT_BUCKET}`);
});
