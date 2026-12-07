FROM node:22-alpine AS frontend-build

WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:22-alpine

ENV NODE_ENV=production
ENV DEVELOPMENT=false
ENV PORT=5657
WORKDIR /app

COPY backend/package*.json ./backend/
RUN npm ci --omit=dev --prefix ./backend
COPY backend/ ./backend/
COPY --from=frontend-build /app/frontend/dist ./frontend/dist

EXPOSE 5657
CMD ["node", "backend/index.js"]
