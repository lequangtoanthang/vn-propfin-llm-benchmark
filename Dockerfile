FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

COPY tsconfig.json ./
COPY src ./src
COPY data ./data
COPY registry ./registry
COPY skills ./skills

RUN npm run build && node dist/cli.js validate

FROM node:20-alpine
LABEL io.modelcontextprotocol.server.name="io.github.lequangtoanthang/vn-propfin"
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package.json /app/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY bin ./bin
COPY --from=builder /app/data ./data
COPY --from=builder /app/registry ./registry
COPY --from=builder /app/skills ./skills
COPY LICENSE README.md ./

ENTRYPOINT ["node", "dist/mcp_server.js"]
