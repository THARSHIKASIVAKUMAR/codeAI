FROM node:20-alpine

# Set working directory to root of monorepo
WORKDIR /app

# Copy all files
COPY . .

# Run workspace install
RUN npm run install-all

# Switch to client directory for execution
WORKDIR /app/client

EXPOSE 5173

# Start Vite with host flag so it binds to 0.0.0.0
CMD ["npm", "run", "dev", "--", "--host"]
