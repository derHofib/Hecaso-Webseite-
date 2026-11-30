# Webseite hecaso.de: ein kleiner Node-Container neben hecaso auf dem Server.
# Caddy leitet hecaso.de und www dorthin; app.hecaso.de bleibt unberührt.
FROM node:22-alpine AS bau
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# Mit gesetzten KEYSTATIC_*-Werten wird der Redaktionsbereich mitgebaut.
ARG PUBLIC_KEYSTATIC_GITHUB_REPO
ARG PUBLIC_KEYSTATIC_GITHUB_APP_SLUG
ARG KEYSTATIC_GITHUB_CLIENT_ID
ARG SEITEN_ADRESSE=https://hecaso.de
RUN pnpm build && pnpm prune --prod

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321
COPY --from=bau /app/node_modules ./node_modules
COPY --from=bau /app/dist ./dist
COPY --from=bau /app/package.json ./
# inhalte/ wird zur Laufzeit gelesen (Preise und Vertragsfassungen bei der Buchung).
COPY --from=bau /app/inhalte ./inhalte
COPY --from=bau /app/keystatic.config.ts ./
USER node
EXPOSE 4321
CMD ["node", "./dist/server/entry.mjs"]
