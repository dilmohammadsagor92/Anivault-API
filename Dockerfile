# AniVault API — Docker image for Hugging Face Spaces (or any Docker host)
FROM node:20-slim

WORKDIR /app

COPY package.json package-lock.json ./
# Full install (not --omit=dev): the TypeScript compiler is a devDependency
# and `npm run build` below needs it.
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund

COPY . .
RUN npm run build

# HF Spaces routes traffic to port 7860; the app reads PORT.
ENV PORT=7860
EXPOSE 7860

CMD ["node", "dist/server.js"]
