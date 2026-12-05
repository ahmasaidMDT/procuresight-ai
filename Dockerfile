FROM node:26 AS frontend-build
WORKDIR /build
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.12.9 /uv /bin/uv
WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*

COPY pyproject.toml uv.lock README.md ./
COPY src/ ./src/
RUN uv sync --locked --no-dev

COPY models/ ./models/
COPY --from=frontend-build /build/dist/ ./frontend/dist/

EXPOSE 8000
CMD ["/app/.venv/bin/python", "-m", "uvicorn", "procuresight_ai.packaged:app", "--host", "0.0.0.0", "--port", "8000"]