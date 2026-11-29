
FROM node:22-alpine AS deps
WORKDIR /app

COPY package.json pnpm-lock.yaml* ./

RUN corepack enable && \
    pnpm install --frozen-lockfile=false \
    --minimum-release-age=0 \
    --dangerously-allow-all-builds


FROM node:22-alpine AS builder
WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN corepack enable && pnpm build


FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV DATABASE_URL=postgresql://arogya:arogya@postgres:5432/arogyavoice?schema=public
ENV NEXT_PUBLIC_APP_NAME=ArogyaVoice
ENV NEXT_PUBLIC_DEMO_MODE=true

RUN corepack enable

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000

CMD ["sh", "-c", "pnpm prisma db push && pnpm prisma db seed && node server.js"]
