FROM oven/bun:1-alpine

WORKDIR /app
COPY index.html styles.css app.js security.ts server.ts ./

ENV APP_MODE=production
ENV HOST=0.0.0.0
ENV PORT=3456

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 3456
CMD ["bun", "run", "server.ts"]
