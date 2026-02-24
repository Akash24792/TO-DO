FROM node:20

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY src ./src

# Build TypeScript
RUN npm run build

# Ensure data directory exists
RUN mkdir -p /app/data

# Default command (can be overridden)
CMD ["node", "dist/index.js"]
