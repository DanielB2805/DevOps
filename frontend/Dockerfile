# Frontend image (D-08). Build from the repository root:
#   docker build -t recipe-frontend ./frontend
# The API URL is built into the app. To use another one, add:
#   --build-arg VITE_API_URL=https://example.com/api

# Stage 1: build the app (needs the dev dependencies, e.g. Vite)
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL
RUN npm run build

# Stage 2: serve only the built files with nginx
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
