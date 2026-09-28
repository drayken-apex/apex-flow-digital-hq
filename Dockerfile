# Apex Flow Solutions — self-hosted image.
# Builds the app as a plain Node server so it can run on any machine you own.
#
#   docker build -t apexflow .
#   docker run --env-file .env -p 3000:3000 apexflow

FROM node:22-alpine AS build
WORKDIR /app

# Install dependencies first so they cache between code changes.
COPY package.json package-lock.json* bun.lock* ./
RUN npm ci --no-audit --no-fund

COPY . .
ARG VITE_SELF_HOSTED=true
ARG VITE_APEX_CORE_URL=/api/core
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_SUPABASE_PROJECT_ID
ENV VITE_SELF_HOSTED=$VITE_SELF_HOSTED
ENV VITE_APEX_CORE_URL=$VITE_APEX_CORE_URL
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_PUBLISHABLE_KEY=$VITE_SUPABASE_PUBLISHABLE_KEY
ENV VITE_SUPABASE_PROJECT_ID=$VITE_SUPABASE_PROJECT_ID
ENV NITRO_PRESET=node_server
RUN npm run build:node

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

# The Nitro node-server output is fully bundled — no node_modules needed.
COPY --from=build /app/.output ./.output
COPY scripts/scheduler.mjs ./scripts/scheduler.mjs

EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
