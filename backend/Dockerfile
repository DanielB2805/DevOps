# Backend image (D-07). Build from the repository root:
#   docker build -t recipe-backend ./backend
FROM node:24-alpine

WORKDIR /app
ENV NODE_ENV=production

# Install only runtime dependencies. The Prisma schema and config must be there first,
# because the postinstall script runs `prisma generate`.
COPY package.json package-lock.json prisma7.config.ts ./
COPY prisma ./prisma
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src

# Generate the Prisma client inside the image, so it never depends on a client generated on a developer's machine
RUN npx prisma generate --config prisma7.config.ts

# Run as the non-root "node" user that comes with the image. It only needs write access to uploads/.
RUN mkdir -p uploads && chown node:node uploads
USER node

EXPOSE 3000

# Apply pending migrations, then start the server
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy --config prisma7.config.ts && node src/server.js"]
