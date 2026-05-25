FROM node:20-alpine AS build

WORKDIR /app/client
COPY client/package*.json ./
# The legacy Web3 tree includes an obsolete native post-install hook that is
# not needed by the browser bundle.
RUN npm ci --ignore-scripts
COPY client/ ./
ENV NODE_OPTIONS=--openssl-legacy-provider
RUN npm run build

FROM node:20-alpine

WORKDIR /app
ENV NODE_ENV=production
COPY server.js ./
COPY --from=build /app/client/build ./client/build

EXPOSE 3000
CMD ["node", "server.js"]
