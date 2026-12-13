## JWT Authentication & API Gateway
A full-stack web application built with `Node.js` (`Fastify`), vanilla `JavaScript`, `HTML`, and `CSS`. The project serves static frontend assets and acts as an authenticated API Gateway via HS256 JWT.

## Features
- Manual HS256 JWT: Token signing and verification built from scratch using `node:crypto` with `base64url` encoding and a 15 minutes expiration.
- Isolated API Gateway: Encapsulated `/api/*` Fastify plugin guarded by an `onRequest` hook that validates `Authorization: Bearer <token>` headers before proxying requests upstream.
- Client Session Management: Stores JWT in `localStorage`, decodes payload on page load to verify expiration locally, and triggers automatic logout on expired tokens or `401` responses.
- Product Catalog & Pagination: Fetches paginated products (`page`, `limit`, `search`) through the backend proxy and renders product cards dynamically via DOM API.
- Testing: Unit tests for JWT integrity/expiration and integration tests for HTTP routes using `node:test` and `app.inject()`.
- Limitations: Credentials are configured as a single admin pair via `.env` without multi-user database persistence or refresh tokens.

## Endpoints & Commands
- `POST /auth` | Validates credentials and returns a signed JWT (`15m` TTL)
- `GET /api/products` | Protected proxy route forwarding query params (`Authorization: Bearer <token>`)
- `npm start` | Starts the Fastify server on `http://localhost:3000`
- `npm test` | Runs unit and integration test suites (`node --test`)