FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY cosign/mcp-server/package.json ./

# Install dependencies
RUN npm install --legacy-peer-deps

# Copy source code
COPY cosign/mcp-server/src/ src/

# Build the application
RUN npm run build

# Expose port
EXPOSE 8080

# Start the server
CMD ["npm", "start"]
