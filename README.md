<<<<<<< HEAD
# Serverless Image Resizer Using AWS

A modern, full-stack React + Vite web application connected to an event-driven AWS Serverless Image Resizer pipeline. Built as a **BCA Academic Project** to demonstrate cloud computing, serverless architecture, event-driven processing, private object storage, image optimization, and CDN delivery.

---

## Architecture Overview

```text
User → React Website → S3 Input (Private) → AWS Lambda + Pillow → S3 Output (Private) → CloudFront → User
```

### Existing AWS Infrastructure (`ap-south-1` Mumbai)

| Component | Name / Value | Notes |
| --- | --- | --- |
| **AWS Region** | `ap-south-1` | Mumbai |
| **Input S3 Bucket** | `suvo-img-resizer-input-20261202-7391` | Strictly private |
| **Output S3 Bucket** | `suvo-img-resizer-output-20261202-7391` | Strictly private (`resized/` prefix) |
| **Resize Lambda** | `SuvoImageResizerFn` | Python 3.12 + Pillow (max 800×800, aspect ratio preserved, JPEG Q85, optimized PNG) |
| **CloudFront CDN** | `SuvoImageResizer-CDN` | `https://d2ctgkyf6k7su.cloudfront.net` |

---

## Project Structure

```text
├── aws/
│   ├── api-lambda/
│   │   └── lambda_function.py          # Python 3.12 Lambda for API Gateway (/presign, /status, /health)
│   ├── iam-policy-presigner-lambda.json # Least-privilege IAM policy for the API Lambda
│   └── s3-input-cors.json              # Required CORS policy for browser pre-signed PUT uploads
├── server/
│   └── index.js                        # Optional local Express API server for local testing
├── src/
│   ├── components/
│   │   ├── AboutProject.jsx            # BCA academic overview & connected AWS table
│   │   ├── ComparisonCard.jsx          # Side-by-side & interactive slider before/after comparison
│   │   ├── Footer.jsx                  # Footer navigation & security badges
│   │   ├── HowItWorks.jsx              # Visual architecture diagram & beginner-friendly AWS guide
│   │   ├── Navbar.jsx                  # Responsive top navigation bar
│   │   ├── ProjectInfo.jsx             # Objective, problem, solution, stack, benefits & roadmap
│   │   └── ResizerWorkspace.jsx        # Drag-and-drop uploader, progress tracker & error handling
│   ├── config/
│   │   └── awsConfig.js                # Public non-secret frontend configuration
│   ├── services/
│   │   └── imageResizerApi.js          # Pre-signed URL request, S3 upload, polling & download logic
│   ├── utils/
│   │   └── imageHelpers.js             # File validation, byte formatting & savings calculation
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── package.json
├── tailwind.config.js
└── vite.config.js
```

---

## Environment Variables

Copy `.env.example` to `.env` before running locally:

```bash
cp .env.example .env
```

### Frontend Public Variables (`VITE_*`)
These are bundled into the browser app and must **never** contain secret keys:

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Base URL of your deployed AWS API Gateway HTTP API. Leave empty locally to use the Vite `/api` proxy (`localhost:3001`). | `https://abc123.execute-api.ap-south-1.amazonaws.com` |
| `VITE_CLOUDFRONT_URL` | CloudFront distribution domain | `https://d2ctgkyf6k7su.cloudfront.net` |
| `VITE_AWS_REGION` | Display region | `ap-south-1` |
| `VITE_MAX_FILE_SIZE_MB` | Client-side file size cap (must match backend) | `5` |

### Local Backend Variables (Server-only, never prefix with `VITE_`)
Used only when running `server/index.js` locally:

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | Local Express server port | `3001` |
| `AWS_REGION` | AWS region | `ap-south-1` |
| `INPUT_BUCKET_NAME` | Existing input S3 bucket | `suvo-img-resizer-input-20261202-7391` |
| `OUTPUT_BUCKET_NAME` | Existing output S3 bucket | `suvo-img-resizer-output-20261202-7391` |
| `CLOUDFRONT_DOMAIN` | CloudFront domain | `https://d2ctgkyf6k7su.cloudfront.net` |
| `ALLOWED_ORIGIN` | Allowed frontend CORS origin | `http://localhost:5173` |
| `MAX_UPLOAD_BYTES` | Max upload bytes enforced on server | `5242880` (5 MB) |

> **Security Note:** Do **not** store AWS access keys in any `VITE_*` variable. Locally, `server/index.js` uses your standard AWS CLI credentials (`aws configure` / `~/.aws/credentials`). In production, AWS API Gateway + Lambda uses an IAM execution role with zero static access keys.

---

## Local Setup & Running

### 1. Install dependencies
```bash
npm install
```

### 2. Run locally

**Option A — Using your deployed AWS API Gateway endpoint:**
1. Set `VITE_API_BASE_URL=https://your-api-id.execute-api.ap-south-1.amazonaws.com` in `.env`.
2. Start the frontend:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173`.

**Option B — Using the local Express backend + your local AWS CLI credentials:**
1. Ensure you have AWS CLI configured (`aws configure`) with permissions matching `aws/iam-policy-presigner-lambda.json`.
2. Leave `VITE_API_BASE_URL=` empty in `.env`.
3. Start both the local API server (`:3001`) and Vite dev server (`:5173`):
   ```bash
   npm run dev:all
   ```
4. Open `http://localhost:5173`.

---

## Required Additional AWS Configuration

Your existing `SuvoImageResizerFn`, S3 buckets, and CloudFront distribution do **not** need to be recreated or made public. However, to let a browser securely upload to a private S3 bucket and poll for completion without exposing credentials, **three minimal AWS additions** are required:

### 1. Add CORS Policy to the Input S3 Bucket
Because the browser performs a direct HTTPS `PUT` upload to `suvo-img-resizer-input-20261202-7391` using a pre-signed URL, S3 must allow `PUT` requests from your frontend domain (this does **not** make the bucket public).

1. Open **S3 Console** → `suvo-img-resizer-input-20261202-7391` → **Permissions** → **Cross-origin resource sharing (CORS)**.
2. Update `AllowedOrigins` in `aws/s3-input-cors.json` with your local/deployed URLs and apply it:
   ```bash
   aws s3api put-bucket-cors \
     --bucket suvo-img-resizer-input-20261202-7391 \
     --cors-configuration file://aws/s3-input-cors.json \
     --region ap-south-1
   ```

### 2. Deploy the Lightweight Pre-Signer & Status API (API Gateway + Lambda)
This small helper API generates 2-minute pre-signed `PUT` URLs (`POST /presign`) and checks whether `SuvoImageResizerFn` has finished writing to `resized/` (`GET /status`).

1. **Create an IAM Role** for the API Lambda (`SuvoImageResizerApiRole`) with:
   - `AWSLambdaBasicExecutionRole` (CloudWatch Logs)
   - Inline policy from `aws/iam-policy-presigner-lambda.json` (restricts access strictly to `s3:PutObject` on the input bucket and `s3:GetObject`/`s3:ListBucket` on `resized/*` of the output bucket).
2. **Create Lambda Function** (`SuvoImageResizerApiFn`) in `ap-south-1`:
   - Runtime: **Python 3.12**
   - Upload `aws/api-lambda/lambda_function.py`
   - Environment variables:
     - `INPUT_BUCKET=suvo-img-resizer-input-20261202-7391`
     - `OUTPUT_BUCKET=suvo-img-resizer-output-20261202-7391`
     - `CLOUDFRONT_DOMAIN=https://d2ctgkyf6k7su.cloudfront.net`
     - `ALLOWED_ORIGIN=https://your-deployed-frontend.vercel.app` (or `*` during testing)
3. **Create API Gateway (HTTP API)** in `ap-south-1`:
   - Add routes: `POST /presign`, `GET /status`, `GET /health` → integrate with `SuvoImageResizerApiFn`.
   - Enable CORS in API Gateway for `GET, POST, OPTIONS` and `Content-Type` header.
   - Copy the **Invoke URL** (e.g., `https://xyz123.execute-api.ap-south-1.amazonaws.com`) into `VITE_API_BASE_URL`.

### 3. (Recommended) Enable CORS Response Headers on CloudFront
For the **Download Optimized Image** button to trigger a direct browser file download (`fetch()` → Blob) instead of opening the image in a new tab:

1. Open **CloudFront Console** → `SuvoImageResizer-CDN` → **Behaviors** → Edit default behavior.
2. Under **Response headers policy**, select the AWS managed **`CORS-With-Preflight`** (or **`SimpleCORS`**) policy and save.

---

## Deploying the Frontend (Vercel or Netlify)

Once your API Gateway Invoke URL is ready, the React app builds into static files and can be deployed free on Vercel or Netlify with zero AWS secrets stored on the hosting platform.

### Deploy to Vercel
1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the repository in [Vercel](https://vercel.com).
3. Configure build settings (auto-detected for Vite):
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add Environment Variables in Vercel Project Settings:
   - `VITE_API_BASE_URL` = `https://your-api-id.execute-api.ap-south-1.amazonaws.com`
   - `VITE_CLOUDFRONT_URL` = `https://d2ctgkyf6k7su.cloudfront.net`
   - `VITE_AWS_REGION` = `ap-south-1`
   - `VITE_MAX_FILE_SIZE_MB` = `5`
5. Deploy, then add your Vercel URL to `aws/s3-input-cors.json` and `ALLOWED_ORIGIN` on the API Lambda.

### Deploy to Netlify
1. Import the repository in [Netlify](https://www.netlify.com).
2. Configure build settings:
   - **Build Command:** `npm run build`
   - **Publish Directory:** `dist`
3. Add the same `VITE_*` environment variables under **Site configuration → Environment variables**.
4. Deploy, then add your Netlify URL to `aws/s3-input-cors.json` and `ALLOWED_ORIGIN` on the API Lambda.
=======
# IMAGE_RESIZER
serverless image resizer 
>>>>>>> 73079a2346cb41f0b94a62939afb25b318f40d3d
