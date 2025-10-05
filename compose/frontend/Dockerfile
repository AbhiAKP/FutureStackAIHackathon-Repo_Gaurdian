# Repo Guardian Frontend Dockerfile
FROM node:18-alpine

WORKDIR /app

# Create app directory
RUN mkdir -p /app

# Copy package files
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci

# Copy application code
COPY . .

# Expose port
EXPOSE 5173

# Command to run the development server
CMD ["npm", "run", "dev"]
