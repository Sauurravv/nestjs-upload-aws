# nestjs-upload-aws

A NestJS example for uploading images to AWS S3 using Multer, with file size and type validation, rate limiting, and a LocalStack setup for local development. Set `S3_ENDPOINT` to use LocalStack, or leave it unset to use real AWS.

## Features

- Image upload endpoint (`POST /api/uploads`) backed by S3
- Validation: PNG/JPEG only, 5 MB max (checked by Multer and `ParseFilePipe`)
- Rate limiting with `@nestjs/throttler` (3 uploads per minute on the upload route)
- Unique object keys (`<uuid>-<sanitized-file-name>`) so files never overwrite each other
- LocalStack support for local development, with the bucket created automatically on boot
- Fail-fast configuration: the app refuses to start if required env vars are missing

## Tech stack

NestJS, TypeScript, AWS SDK v3 (`@aws-sdk/client-s3`), Multer, `@nestjs/throttler`, LocalStack, Docker Compose

## Prerequisites

- Node.js 20+
- Docker (only needed for the local S3 emulator)
- A LocalStack account and auth token, if your LocalStack image version requires one (see [LocalStack docs](https://docs.localstack.cloud))

## Quick start

```bash
# 1. Clone and install
git clone https://github.com/<your-username>/nestjs-upload-aws.git
cd nestjs-upload-aws
npm install

# 2. Configure environment
cp .env.example .env

# 3. Start LocalStack (S3 only)
docker compose --env-file .env -f docker/docker-compose.yml up -d

# 4. Run the app
npm run start:dev
```

On startup you should see `Bucket created: uploads` (or `Bucket exists: uploads`) in the logs.

## Try it

```bash
curl -X POST http://localhost:3000/api/uploads \
  -F "uploads=@./test.jpg"
```

Response:

```json
{
  "message": "File uploaded successfully",
  "fileName": "test.jpg",
  "key": "8e441581-dd0a-4a94-a100-a1f4b0d6ef1a-test.jpg"
}
```

Check that the file landed in LocalStack:

```bash
docker exec nestjs-upload-localstack awslocal s3 ls s3://uploads
```

## API

### `POST /api/uploads`

| Item | Value |
| --- | --- |
| Content type | `multipart/form-data` |
| Field name | `uploads` |
| Allowed types | `image/png`, `image/jpeg` |
| Max size | 5 MB |
| Rate limit | 3 requests per minute per client |

| Status | Meaning |
| --- | --- |
| `201` | File uploaded |
| `400` | Missing file, wrong type, or file too large |
| `429` | Rate limit exceeded |
| `500` | Unexpected error (for example S3 unreachable) |

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `S3_BUCKET` | Yes | Bucket name. Just the name, with no `s3://` prefix |
| `AWS_REGION` | Yes | AWS region, for example `us-east-1` |
| `S3_ENDPOINT` | No | Set to `http://localhost:4566` for LocalStack. **Leave unset for real AWS** |
| `S3_FORCE_PATH_STYLE` | No | Use path-style URLs. Needed for LocalStack |
| `AWS_ACCESS_KEY_ID` | Local only | Dummy value (`test`) for LocalStack |
| `AWS_SECRET_ACCESS_KEY` | Local only | Dummy value (`test`) for LocalStack |
| `LOCALSTACK_AUTH_TOKEN` | Maybe | Used by the LocalStack container, if your image version requires it |

## How local vs. production works

The S3 client is built in `src/config/s3-config.provider.ts`.

- **`S3_ENDPOINT` set (local):** the client points at LocalStack with dummy credentials, and the bucket is created automatically on startup.
- **`S3_ENDPOINT` unset (production):** the client talks to real AWS using the SDK's default credential chain (for example an IAM role on ECS, Lambda, or EC2). The app never creates buckets in real AWS, so create the bucket yourself and grant the role `s3:PutObject` on `arn:aws:s3:::<bucket>/*`.

## Project structure

```
nestjs-upload-aws/
├── docker/
│   ├── docker-compose.yml
│   └── localstack-init/
│       └── create-bucket.sh
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── config/
│   │   └── s3-config.provider.ts
│   └── uploads/
│       ├── uploads.module.ts
│       ├── uploads.controller.ts
│       └── uploads.service.ts
├── .env.example
└── README.md
```

## Notes for production

- **Behind a proxy or load balancer:** call `app.set('trust proxy', 1)` in `main.ts`, otherwise every client shares the proxy's IP and hits the rate limit together.
- **Multiple instances:** the default throttler storage is in-memory. Use a Redis-backed store so limits apply across instances.
- **Large files:** uploads are buffered in memory. For files beyond a few MB, use presigned URLs so clients upload straight to S3, or stream with `@aws-sdk/lib-storage`.
- **Authentication:** this example has none. Add an auth guard before exposing the endpoint publicly.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `Configuration key "S3_BUCKET" does not exist` | `.env` is missing. Run `cp .env.example .env` from the project root and restart |
| `Bind for 127.0.0.1:4566 failed: port is already allocated` | Another LocalStack container is running. Stop it with `docker stop <name>` |
| `InvalidAccessKeyId` | The request went to real AWS. Make sure `S3_ENDPOINT` is set in `.env` and restart |
| `NoSuchBucket` | The LocalStack container restarted and lost its data. Restart the app so it recreates the bucket |
| `Namespace 'global.Express' has no exported member 'Multer'` | Run `npm i -D @types/multer` and add `"multer"` to `types` in `tsconfig.json` |
| Env changes have no effect | `.env` is read once at startup. Restart the app |

## License

MIT