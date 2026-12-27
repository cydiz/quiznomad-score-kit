FROM node:22-alpine

WORKDIR /app
COPY package.json LICENSE README.md index.js index.d.ts ./
COPY bin ./bin
COPY examples ./examples

RUN chown -R node:node /app
USER node

ENTRYPOINT ["node", "/app/bin/quiznomad-score-kit.js"]
CMD ["--help"]
