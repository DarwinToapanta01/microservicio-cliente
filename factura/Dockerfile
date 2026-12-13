FROM node:26-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY nest-cli.json tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

FROM node:26-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
RUN mkdir -p /app/dist/prisma && chown -R node:node /app
COPY --chown=node:node package.json package-lock.json ./
USER node
RUN npm ci --omit=dev --ignore-scripts
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/src/prisma/contract.json ./dist/prisma/contract.json
EXPOSE 3003
CMD ["npm", "run", "start:prod"]
