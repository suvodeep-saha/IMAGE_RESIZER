"""
AWS Lambda API Handler for Serverless Image Resizer
---------------------------------------------------
Deploy behind Amazon API Gateway (HTTP API) to provide:
  1. POST /presign  - Validates file metadata and generates a short-lived S3 PUT pre-signed URL
                      for the private input bucket (suvo-img-resizer-input-20261202-7391).
  2. GET  /status   - Checks whether SuvoImageResizerFn has written the resized object
                      to the private output bucket (suvo-img-resizer-output-20261202-7391)
                      and returns the CloudFront delivery URL.
  3. GET  /health   - Basic health check endpoint.

Security Notes:
- Keeps both S3 buckets 100% private (no public bucket policies or ACLs).
- Validates file type (JPG/JPEG/PNG) and max file size (5 MB) on the server.
- Restricts object keys to safe filenames at the bucket root and status checks to `resized/*`.
"""

import json
import os
import re
import time
import uuid
import boto3
from botocore.exceptions import ClientError

AWS_REGION = os.environ.get("AWS_REGION", "ap-south-1")
INPUT_BUCKET = os.environ.get("INPUT_BUCKET", "suvo-img-resizer-input-20261202-7391")
OUTPUT_BUCKET = os.environ.get("OUTPUT_BUCKET", "suvo-img-resizer-output-20261202-7391")
CLOUDFRONT_DOMAIN = os.environ.get(
    "CLOUDFRONT_DOMAIN", "https://d2ctgkyf6k7su.cloudfront.net"
).rstrip("/")
ALLOWED_ORIGIN = os.environ.get("ALLOWED_ORIGIN", "*")
MAX_UPLOAD_BYTES = int(os.environ.get("MAX_UPLOAD_BYTES", "5242880"))  # 5 MB
PRESIGN_EXPIRY_SECONDS = int(os.environ.get("PRESIGN_EXPIRY_SECONDS", "120"))

ALLOWED_CONTENT_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
}

SAFE_KEY_PATTERN = re.compile(r"^[a-zA-Z0-9._-]{1,120}\.(jpg|jpeg|png)$", re.IGNORECASE)

s3_client = boto3.client("s3", region_name=AWS_REGION)


def build_response(status_code: int, body: dict) -> dict:
    """Return an API Gateway HTTP API v2 / REST API v1 compatible JSON response."""
    return {
        "statusCode": status_code,
        "headers": {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
            "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type",
            "Cache-Control": "no-store",
        },
        "body": json.dumps(body),
    }


def sanitize_stem(filename: str) -> str:
    """Extract and sanitize the filename stem so S3 keys have no spaces or unsafe chars."""
    base = os.path.basename(filename or "image")
    stem, _ = os.path.splitext(base)
    cleaned = re.sub(r"[^a-zA-Z0-9_-]+", "-", stem).strip("-_").lower()
    return (cleaned or "image")[:48]


def handle_presign(event: dict) -> dict:
    """Validate upload metadata and return a short-lived pre-signed S3 PUT URL."""
    try:
        raw_body = event.get("body") or "{}"
        if event.get("isBase64Encoded"):
            import base64
            raw_body = base64.b64decode(raw_body).decode("utf-8")
        payload = json.loads(raw_body)
    except (ValueError, TypeError):
        return build_response(400, {"error": "Invalid JSON request body."})

    file_name = payload.get("fileName")
    content_type = (payload.get("contentType") or "").strip().lower()
    file_size = payload.get("fileSize")

    if not isinstance(file_name, str) or not file_name.strip():
        return build_response(400, {"error": "fileName is required."})

    if content_type not in ALLOWED_CONTENT_TYPES:
        return build_response(
            400,
            {
                "error": "Unsupported file type. Only JPG, JPEG, and PNG images are allowed."
            },
        )

    if not isinstance(file_size, (int, float)) or isinstance(file_size, bool):
        return build_response(400, {"error": "Valid fileSize in bytes is required."})

    file_size = int(file_size)
    if file_size <= 0 or file_size > MAX_UPLOAD_BYTES:
        return build_response(
            400,
            {
                "error": f"File size must be between 1 byte and {MAX_UPLOAD_BYTES // (1024 * 1024)} MB."
            },
        )

    ext = ALLOWED_CONTENT_TYPES[content_type]
    safe_stem = sanitize_stem(file_name)
    unique_prefix = f"{int(time.time())}-{uuid.uuid4().hex[:8]}"
    object_key = f"{unique_prefix}-{safe_stem}{ext}"
    expected_output_key = f"resized/{object_key}"

    try:
        upload_url = s3_client.generate_presigned_url(
            ClientMethod="put_object",
            Params={
                "Bucket": INPUT_BUCKET,
                "Key": object_key,
                "ContentType": content_type,
            },
            ExpiresIn=PRESIGN_EXPIRY_SECONDS,
        )
    except ClientError as exc:
        print(f"Error generating presigned URL: {exc}")
        return build_response(500, {"error": "Failed to generate secure upload URL."})

    return build_response(
        200,
        {
            "uploadUrl": upload_url,
            "objectKey": object_key,
            "expectedOutputKey": expected_output_key,
            "expiresIn": PRESIGN_EXPIRY_SECONDS,
            "contentType": content_type,
        },
    )


def handle_status(event: dict) -> dict:
    """Check if the resized object exists in the output S3 bucket."""
    params = event.get("queryStringParameters") or {}
    object_key = (params.get("key") or "").strip()

    if not SAFE_KEY_PATTERN.match(object_key):
        return build_response(
            400,
            {"error": "Invalid or missing image key parameter."},
        )

    # Check primary expected output key and normalized extension fallback
    stem, ext = os.path.splitext(object_key)
    candidates = [f"resized/{object_key}"]
    if ext.lower() == ".jpeg":
        candidates.append(f"resized/{stem}.jpg")

    for output_key in candidates:
        try:
            head = s3_client.head_object(Bucket=OUTPUT_BUCKET, Key=output_key)
            return build_response(
                200,
                {
                    "status": "completed",
                    "outputKey": output_key,
                    "cloudfrontUrl": f"{CLOUDFRONT_DOMAIN}/{output_key}",
                    "optimizedSize": head.get("ContentLength", 0),
                    "contentType": head.get("ContentType", ""),
                    "lastModified": head.get("LastModified").isoformat()
                    if head.get("LastModified")
                    else None,
                },
            )
        except ClientError as exc:
            error_code = exc.response.get("Error", {}).get("Code", "")
            if error_code in ("404", "NoSuchKey", "NotFound", "403"):
                continue
            print(f"Unexpected S3 head_object error: {exc}")
            return build_response(
                500, {"error": "Unable to verify processed image status in S3."}
            )

    return build_response(
        200,
        {
            "status": "processing",
            "expectedOutputKey": candidates[0],
        },
    )


def lambda_handler(event, context):
    """Main Lambda entrypoint supporting API Gateway HTTP API v2 and REST API v1."""
    request_context = event.get("requestContext") or {}
    http_info = request_context.get("http") or {}

    method = (http_info.get("method") or event.get("httpMethod") or "GET").upper()
    path = http_info.get("path") or event.get("rawPath") or event.get("path") or "/"

    if method == "OPTIONS":
        return build_response(200, {"ok": True})

    if path.endswith("/health") and method == "GET":
        return build_response(
            200,
            {
                "ok": True,
                "service": "suvo-image-resizer-api",
                "region": AWS_REGION,
                "inputBucket": INPUT_BUCKET,
                "outputBucket": OUTPUT_BUCKET,
            },
        )

    if path.endswith("/presign") and method == "POST":
        return handle_presign(event)

    if path.endswith("/status") and method == "GET":
        return handle_status(event)

    return build_response(404, {"error": f"Route not found: {method} {path}"})
