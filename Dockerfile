# Apex Flow Solutions — self-hosted image.
# Builds the app as a plain Node server so it can run on any machine you own.
#
#   docker build -t apexflow .
#   docker run --env-file .env -p 3000:3000 apexflow

FROM node:22-alpine AS build
WORKDIR /app

# Install dependencies first so they cache between code changes.
COPY package.json package-lock.json* bun.lock* ./
RUN npm install --no-audit --no-fund

COPY . .
ENV NITRO_PRESET=node_server
RUN npm run build:node

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

# The Nitro node-server output is fully bundled — no node_modules needed.
COPY --from=build /app/.output ./.output

EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
