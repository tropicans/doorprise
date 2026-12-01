FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY server.js sheets.js ./
COPY lib ./lib
COPY public ./public

RUN chown -R node:node /app
USER node

EXPOSE 3000

CMD ["node", "server.js"]
