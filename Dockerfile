# syntax=docker/dockerfile:1

# Версія Node.js збігається з тією, на якій розроблявся проєкт
ARG NODE_VERSION=24.15.0

FROM node:${NODE_VERSION}-alpine

ENV NODE_ENV=production

WORKDIR /usr/src/app

# Залежності встановлюються окремим шаром: якщо змінився лише код,
# Docker візьме цей шар з кешу і не встановлюватиме пакети заново
RUN --mount=type=bind,source=package.json,target=package.json \
    --mount=type=bind,source=package-lock.json,target=package-lock.json \
    --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev

# Сервер працює не від root
USER node

COPY . .

EXPOSE 8080

CMD ["npm", "start"]
