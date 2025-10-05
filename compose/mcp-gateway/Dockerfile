FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
COPY config.yaml ./

RUN npm run build

EXPOSE 8081

CMD ["npm", "start"]
