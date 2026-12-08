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
RUN /app/.venv/bin/python -c "from procuresight_ai.api import PurchaseOrder, PurchaseOrderBatch, predict, predict_batch; a=PurchaseOrder(Supplier='Alpha_Inc', Item_Category='Electronics', Quantity=10.0, Unit_Price=100.0, Negotiated_Price=90.0); b=PurchaseOrder(Supplier='Gamma_Co', Item_Category='MRO', Quantity=10.0, Unit_Price=90.0, Negotiated_Price=90.0); rows=predict_batch(PurchaseOrderBatch(orders=[a,b]*125))['results']; assert len(rows)==250; singles=[predict(a),predict(b)]; assert all(abs(r['compliance']['risk_score']-singles[i%2]['compliance']['risk_score'])<1e-8 and abs(r['anomaly']['score']-singles[i%2]['anomaly']['score'])<1e-8 and r['compliance']['review_flag']==singles[i%2]['compliance']['review_flag'] and r['anomaly']['review_flag']==singles[i%2]['anomaly']['review_flag'] for i,r in enumerate(rows)); assert abs(rows[0]['compliance']['risk_score']-0.0868)<0.0001 and abs(rows[0]['anomaly']['score']-0.5723)<0.0001; print('PROCURESIGHT_SMOKE_OK: 250 orders, both models, single/batch parity')"
COPY --from=frontend-build /build/dist/ ./frontend/dist/

EXPOSE 8000
CMD ["/app/.venv/bin/python", "-m", "uvicorn", "procuresight_ai.packaged:app", "--host", "0.0.0.0", "--port", "8000"]