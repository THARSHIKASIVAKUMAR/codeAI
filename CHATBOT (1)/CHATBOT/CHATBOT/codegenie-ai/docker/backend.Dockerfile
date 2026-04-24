FROM node:20-alpine

# Set working directory to root of monorepo
WORKDIR /app

# Copy all files
COPY . .

# Run workspace install
RUN npm run install-all

# Switch to server directory for execution
WORKDIR /app/server

EXPOSE 3000

CMD ["npm", "run", "dev"]
