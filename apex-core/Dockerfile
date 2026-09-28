# Apex Core API + Yui runtime.
# Independent of Lovable hosting, Lovable Cloud and Lovable server functions.
#
#   docker build -t apex-core ./apex-core
#   docker run --env-file .env -p 8787:8787 apex-core

FROM node:22-alpine
WORKDIR /app
RUN apk add --no-cache git

COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund

COPY . .

ENV NODE_ENV=production
ENV APEX_CORE_PORT=8787
EXPOSE 8787
CMD ["npm", "run", "start"]
