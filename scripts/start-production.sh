#!/usr/bin/env sh
set -eu

mkdir -p "${STORAGE_ROOT:-/app/storage}/uploads" "${STORAGE_ROOT:-/app/storage}/audio" "${STORAGE_ROOT:-/app/storage}/data"

npx prisma db push --skip-generate

npm run start
