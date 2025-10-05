FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY scorecard/mcp-server/package.json ./

# Install dependencies
RUN npm install --legacy-peer-deps

# Copy source code
COPY scorecard/mcp-server/src/ src/

# Build the application
RUN npm run build

# Expose port
EXPOSE 8080

# Start the server
CMD ["npm", "start"]
