import os
import httpx
import boto3


class StorageTool:
    """Upload files to S3-compatible storage."""

    def __init__(self):
        self.s3 = boto3.client(
            "s3",
            aws_access_key_id=os.environ.get("AWS_ACCESS_KEY_ID"),
            aws_secret_access_key=os.environ.get("AWS_SECRET_ACCESS_KEY"),
            region_name=os.environ.get("AWS_REGION", "us-east-1"),
        )
        self.bucket = os.environ.get("S3_BUCKET_NAME", "learnflow-media")
        self.cdn_base = os.environ.get("CDN_BASE_URL", "")

    def upload_from_url(self, url: str, key: str) -> str:
        """Download from URL and upload to S3."""
        # Download
        response = httpx.get(url, timeout=60)
        response.raise_for_status()
        content = response.content
        content_type = response.headers.get("content-type", "image/webp")

        # Upload
        self.s3.put_object(
            Bucket=self.bucket,
            Key=key,
            Body=content,
            ContentType=content_type,
            CacheControl="public, max-age=31536000",
        )

        # Return CDN URL
        if self.cdn_base:
            return f"{self.cdn_base}/{key}"
        return f"https://{self.bucket}.s3.amazonaws.com/{key}"
