FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY --chown=node:node server.mjs gridbot.mjs db.mjs operations.mjs ./
COPY --chown=node:node bot ./bot
COPY --chown=node:node db ./db
COPY --chown=node:node public ./public
COPY --chown=node:node demo ./demo
USER node
ENV NODE_ENV=production PORT=8080
EXPOSE 8080
CMD ["node", "server.mjs"]
