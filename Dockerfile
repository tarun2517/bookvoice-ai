FROM node:22-bookworm

WORKDIR /app

ENV NODE_ENV=production
ENV DATABASE_URL=file:/app/storage/data/bookvoice.db
ENV STORAGE_ROOT=/app/storage
ENV PYTHON_WORKER_COMMAND=python3 worker/run_once.py
ENV MAX_UPLOAD_MB=80

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 python3-pip python3-venv ffmpeg espeak-ng \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY worker/requirements.txt ./worker/requirements.txt
RUN python3 -m venv /opt/bookvoice-venv \
  && /opt/bookvoice-venv/bin/pip install --no-cache-dir -r worker/requirements.txt

ENV PATH="/opt/bookvoice-venv/bin:${PATH}"

COPY . .

RUN npm run build
RUN chmod +x scripts/start-production.sh

EXPOSE 3000

CMD ["./scripts/start-production.sh"]
