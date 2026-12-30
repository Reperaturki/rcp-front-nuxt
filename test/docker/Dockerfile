FROM node:24.24.0-bookworm AS deps
ENV TZ=Europe/Warsaw NUXT_TELEMETRY_DISABLED=1 CHECKPOINT_DISABLE=1 SCARF_ANALYTICS=false
RUN mkdir -p /app /session && chown node:node /app /session
WORKDIR /app
USER node
COPY --chown=node:node package.json package-lock.json ./
RUN --mount=type=cache,target=/home/node/.npm,uid=1000,gid=1000 npm ci --no-fund --no-audit --ignore-scripts
RUN npm install --prefix /tmp/lato --no-fund --no-audit --ignore-scripts @fontsource/lato@6.0.1
ENV npm_config_nodedir=/usr/local npm_config_offline=true
RUN --network=none npm rebuild

FROM deps AS suite
COPY --chown=node:node tsconfig.json app.vue nuxt.config.ts ecosystem.config.cjs vitest.config.mjs ./
COPY --chown=node:node api/ ./api/
COPY --chown=node:node assets/ ./assets/
COPY --chown=node:node components/ ./components/
COPY --chown=node:node composables/ ./composables/
COPY --chown=node:node constants/ ./constants/
COPY --chown=node:node errorHandler/ ./errorHandler/
COPY --chown=node:node layouts/ ./layouts/
COPY --chown=node:node middleware/ ./middleware/
COPY --chown=node:node pages/ ./pages/
COPY --chown=node:node plugins/ ./plugins/
COPY --chown=node:node public/ ./public/
COPY --chown=node:node stores/ ./stores/
COPY --chown=node:node types/ ./types/
COPY --chown=node:node utils/ ./utils/
RUN mkdir -p public/fonts && cp /tmp/lato/node_modules/@fontsource/lato/files/lato-latin-400-normal.woff2 public/fonts/Lato-Regular.woff2
COPY --chown=node:node test/ ./test/
ENV NODE_ENV=test TEST_ISOLATED=1

FROM node:24.24.0-bookworm AS chromium
RUN apt-get update -qq && apt-get install -y --no-install-recommends chromium-headless-shell fonts-liberation ca-certificates && rm -rf /var/lib/apt/lists/*
USER node
WORKDIR /app
ENV TZ=Europe/Warsaw NUXT_TELEMETRY_DISABLED=1 TEST_ISOLATED=1 npm_config_offline=true
COPY --from=suite --chown=node:node /app/ ./
RUN --network=none npm run build
ENV NODE_ENV=test
