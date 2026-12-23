FROM node:alpine AS dependencies
WORKDIR /usr/src/app
COPY prisma ./prisma
COPY package*.json ./
RUN npm install
COPY . .

FROM dependencies AS build
RUN npm run build
