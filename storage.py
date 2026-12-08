import os
import boto3
from botocore.config import Config

# Tigris configuration
TIGRIS_ENDPOINT = os.getenv("TIGRIS_ENDPOINT", "https://t3.storage.dev")
TIGRIS_REGION = os.getenv("TIGRIS_REGION", "auto")
TIGRIS_BUCKET = os.getenv("TIGRIS_BUCKET")

# Create Tigris S3 client
def get_storage_client():

    access_key = os.getenv("TIGRIS_ACCESS_KEY")
    secret_key = os.getenv("TIGRIS_SECRET_KEY")

    if not access_key or not secret_key or not TIGRIS_BUCKET:
        raise RuntimeError("Tigris storage credentials are not configured.")

    return boto3.client(
        "s3",
        endpoint_url=TIGRIS_ENDPOINT,
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        region_name=TIGRIS_REGION,
        config=Config(signature_version="s3v4")
    )


# Upload CSV to Tigris
def upload_csv_to_storage(file_object, object_key):

    client = get_storage_client()

    file_object.seek(0)

    client.upload_fileobj(
        file_object,
        TIGRIS_BUCKET,
        object_key,
        ExtraArgs={"ContentType": "text/csv"}
    )

    return object_key


# Delete uploaded CSV from Tigris
def delete_storage_file(object_key):

    if not object_key:
        return

    client = get_storage_client()

    client.delete_object(
        Bucket=TIGRIS_BUCKET,
        Key=object_key
    )