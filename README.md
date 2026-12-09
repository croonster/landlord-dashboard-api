# landlord-dashboard-api

Express API for Landlord Dashboard, written in TypeScript and run on AWS Lambda behind API Gateway.

- **Express 5** app in `src/app.ts`, wrapped for Lambda by `serverless-http` in `src/lambda.ts`.
- **MongoDB Atlas** via Mongoose; in AWS it signs in with the Lambda's IAM role, so there is no database password.
- **Amazon Cognito** access tokens are checked with `aws-jwt-verify`.
- **Shared code** comes from `@croonster/landlord-core` (tax engine, Zod schemas, HMRC categories).

## Security built in

- Every data query is scoped to the signed-in user's landlords (`src/scope.ts`).
- Request bodies and queries are validated with the shared Zod schemas; Mongoose runs with strict schemas and strict queries.
- Helmet headers, strict CORS, rate limiting, 100 KB body limit, no stack traces in responses.

## Run locally

You need Node 22 and pnpm (`corepack enable`), plus a GitHub token with `read:packages`
to install the private `@croonster/*` packages.

```sh
export NODE_AUTH_TOKEN=ghp_...   # classic token with read:packages
pnpm install
```

**Quickest (no database to install):** in-memory MongoDB with sample data, lost when you stop it.

```sh
pnpm dev:local
```

**Data that persists:** MongoDB in Docker.

```sh
docker compose up -d
cp .env.example .env
pnpm seed      # optional sample data
pnpm dev
```

Both run with `AUTH_MODE=local`: the API accepts the token `local-dev` as a sample user, so no AWS
account is needed. Try it: `curl -H "Authorization: Bearer local-dev" localhost:3000/me`.
Local mode refuses to start when `NODE_ENV=production`.

## Endpoints

| Method | Path | Notes |
| --- | --- | --- |
| GET | /health | No sign-in |
| GET | /me | Creates the user record on first sign-in |
| GET, POST | /properties | |
| GET | /properties/:id | |
| GET, POST | /transactions | `?taxYear=2026-27&propertyId=` |
| GET | /tax/estimate | `?taxYear=2026-27&landlordId=` |

## Deploy

CI tests and builds on every push. On `main` it deploys to the dev Lambda once
`landlord-dashboard-infra` has created the stack and these repository variables are set:
`AWS_DEPLOY_ROLE_ARN`, `API_FUNCTION_NAME`.
