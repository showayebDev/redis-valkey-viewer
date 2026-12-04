FROM oven/bun:1-alpine

WORKDIR /app
COPY index.html styles.css app.js security.ts server.ts LICENSE ./

ENV APP_MODE=production
ENV AUTO_PASSCODE=true
ENV HOST=0.0.0.0
ENV PORT=3456

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 3456
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD ["bun", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3456)+'/api/meta').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["bun", "run", "server.ts"]
