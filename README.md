# landlord-dashboard-api

Express API for Landlord Dashboard, written in TypeScript and run on AWS Lambda behind API Gateway.

- **Express 5** app in `src/app.ts`, wrapped for Lambda by `serverless-http` in `src/lambda.ts`.
- **MongoDB Atlas** via Mongoose; in AWS it signs in with the Lambda's IAM role, so there is no database password.
- **Amazon Cognito** access tokens are checked with `aws-jwt-verify`.
- **Shared code** comes from `@croonster/landlord-core` (tax engine, Zod schemas, HMRC categories).

## Security built in

- Every data query is scoped to the signed-in user's landlords (`src/scope.ts`).
- Request bodies and queries are validated with the shared Zod schemas; Mongoose runs with `sanitizeFilter` and strict schemas.
- Helmet headers, strict CORS, rate limiting, 100 KB body limit, no stack traces in responses.

## Run locally

```sh
cp .env.example .env      # point MONGODB_URI at a local MongoDB or an Atlas dev cluster
export NODE_AUTH_TOKEN=... # GitHub token with read:packages, to install @croonster packages
pnpm install
pnpm dev
```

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
