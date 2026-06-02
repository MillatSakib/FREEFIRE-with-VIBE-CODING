# syntax=docker/dockerfile:1

FROM node:20-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS web-builder
ARG NEXT_PUBLIC_SOCKET_URL=http://localhost:3001
ENV NEXT_PUBLIC_SOCKET_URL=$NEXT_PUBLIC_SOCKET_URL
COPY next.config.js tsconfig.json tailwind.config.js postcss.config.js ./
COPY src ./src
RUN npm run build

FROM base AS web
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
COPY --from=web-builder /app/.next/standalone ./
COPY --from=web-builder /app/.next/static ./.next/static
EXPOSE 3000
CMD ["node", "server.js"]

FROM base AS socket-deps
RUN npm install --omit=dev --no-package-lock --no-audit --no-fund socket.io@4.7.5

FROM base AS socket
ENV NODE_ENV=production
COPY --from=socket-deps /app/node_modules ./node_modules
COPY server ./server
EXPOSE 3001
CMD ["node", "server/index.js"]
