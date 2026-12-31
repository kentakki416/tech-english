# ==============================================================================
# Stage 1: base - pnpm をインストールしたベースイメージ
# ==============================================================================
# CommonJS でビルドした dist から、@repo/passage-extractor が使う ESM 専用の unified / remark / rehype を
# require(esm) で読むので、Node 20.19 以上が要る（版はルートの package.json の engines に合わせる）。
# runner も同じバージョンにそろえる。
FROM node:26-slim AS base

RUN npm install -g corepack@0.37.0 && corepack enable && corepack prepare pnpm@9.0.0 --activate

# ==============================================================================
# Stage 2: pruner - turbo prune で worker に必要な workspace だけを抽出
# ==============================================================================
FROM base AS pruner

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps ./apps
COPY packages ./packages
COPY domain ./domain

RUN npx -y turbo@2.6.1 prune worker --docker

# ==============================================================================
# Stage 3: installer-builder - 依存インストール + ビルド + 本番依存抽出
# ==============================================================================
FROM base AS installer-builder

WORKDIR /app

COPY --from=pruner /app/out/json/ ./
RUN pnpm install --frozen-lockfile

COPY --from=pruner /app/out/full/ ./

# turbo 経由でビルド。build.dependsOn (^build) により
# @repo/* (db/redis/queue/logger/generate-image) が先にビルドされる。
# pnpm --filter worker build だと @repo/* の dist が無く TS2307 で失敗する。
RUN npx -y turbo@2.6.1 run build --filter=worker

RUN pnpm deploy --filter worker --prod /app/deploy

# ==============================================================================
# Stage 4: runner - 本番実行用の軽量イメージ
# ==============================================================================
FROM node:26-slim AS runner

# tini: PID 1 の node は、ハンドラの無いシグナルを受けてもカーネルが既定の処理（終了など）をせず、終わった子プロセスも回収しないので、init として挟む。
# ECS のタスク定義の initProcessEnabled や docker run の --init を指定しなくても効くように、イメージに入れる
RUN apt-get update && apt-get install -y --no-install-recommends tini \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --chown=node:node --from=installer-builder /app/deploy/node_modules ./node_modules
COPY --chown=node:node --from=installer-builder /app/deploy/package.json ./package.json
COPY --chown=node:node --from=installer-builder /app/apps/worker/dist ./dist

# OTel の計装を本体より先に読み込む。CMD ではなく NODE_OPTIONS に置く理由は packages/otel/README.md
ENV NODE_OPTIONS="--require /app/dist/instrumentation.js"

ENTRYPOINT ["/usr/bin/tini", "--"]

USER node

# デプロイごとに値が変わるので、ほかの層のキャッシュを外さないよう最後に置く
ARG SERVICE_VERSION
ENV SERVICE_VERSION=${SERVICE_VERSION}

CMD ["node", "dist/index.js"]
