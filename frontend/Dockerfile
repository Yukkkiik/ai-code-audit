# Image frontend untuk laptop/demo.
FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Alamat backend tertanam di rewrite saat build.
ARG BACKEND_URL=http://host.docker.internal:8000
ENV NEXT_TELEMETRY_DISABLED=1
RUN BACKEND_URL="$BACKEND_URL" npm run build && chown -R node:node .next
USER node
EXPOSE 3000
CMD ["npm", "start"]
