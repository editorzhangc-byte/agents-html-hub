# ---- Build Stage ----
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json tsconfig.json ./
RUN npm ci

# Patch MCP SDK: relax Accept header check for OpenCode compatibility
RUN sed -i \
  's/acceptHeader\.includes('\''text\/event-stream'\'')/true \&\& acceptHeader.includes('\''application\/json'\'')/' \
  node_modules/@modelcontextprotocol/sdk/dist/esm/server/webStandardStreamableHttp.js && \
  sed -i \
  's/acceptHeader\.includes('\''text\/event-stream'\'')/true/' \
  node_modules/@modelcontextprotocol/sdk/dist/cjs/server/webStandardStreamableHttp.js

COPY src/ ./src/

RUN npm run build

# ---- Production Stage ----
FROM node:22-alpine

WORKDIR /app

COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

RUN mkdir -p /app/public/pages && mkdir -p /app/data

ENV HOST=0.0.0.0
ENV PORT=3100
ENV DATA_DIR=/app/data

EXPOSE 3100

CMD ["node", "dist/index.js"]
