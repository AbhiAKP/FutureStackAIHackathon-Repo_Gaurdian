FROM node:18-alpine

WORKDIR /app

# Install curl for healthchecks
RUN apk add --no-cache curl

# Install bash just in case
RUN apk add --no-cache bash

COPY package.json ./
# Use install instead of ci
RUN npm install --legacy-peer-deps

COPY . .

EXPOSE 5173

CMD ["node", "node_modules/vite/bin/vite.js", "--host", "0.0.0.0", "--port", "5173"]
