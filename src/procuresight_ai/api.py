import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from procuresight_ai.prediction import CompliancePredictor

MODEL_DIR = Path(__file__).resolve().parents[2] / "models"

compliance = CompliancePredictor(MODEL_DIR)
anomaly = joblib.load(MODEL_DIR / "anomaly_isolation_forest.joblib")
anomaly_settings = json.loads(
    (MODEL_DIR / "anomaly_settings.json").read_text(encoding="utf-8")
)

app = FastAPI(title="ProcureSight AI")


class PurchaseOrder(BaseModel):
    model_config = ConfigDict(
        strict=True, extra="forbid", str_strip_whitespace=True
    )

    Supplier: str = Field(min_length=1)
    Item_Category: str = Field(min_length=1)
    Quantity: float = Field(gt=0, allow_inf_nan=False)
    Unit_Price: float = Field(gt=0, allow_inf_nan=False)
    Negotiated_Price: float = Field(gt=0, allow_inf_nan=False)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/predict")
def predict(order: PurchaseOrder):
    raw = order.model_dump()
    negotiated_value = order.Quantity * order.Negotiated_Price
    discount = 100 * (
        (order.Unit_Price - order.Negotiated_Price) / order.Unit_Price
    )

    if not np.isfinite([negotiated_value, discount]).all():
        raise HTTPException(
            status_code=422, detail="Derived order values must be finite."
        )

    anomaly_inputs = pd.DataFrame([{
        **raw,
        "Negotiated_Order_Value": negotiated_value,
        "Discount_Percent": discount,
    }])[anomaly_settings["features"]]

    risk = compliance.predict(pd.DataFrame([raw])).iloc[0]
    anomaly_score = float(-anomaly.score_samples(anomaly_inputs)[0])

    return {
        "order_metrics": {
            "negotiated_order_value": float(negotiated_value),
            "discount_percent": float(discount),
        },
        "compliance": {
            "risk_score": float(risk["Compliance_Risk_Score"]),
            "review_flag": bool(risk["Review_Flag"]),
            "review_threshold": float(compliance.threshold),
        },
        "anomaly": {
            "score": anomaly_score,
            "review_flag": anomaly_score >= anomaly_settings["threshold"],
            "review_threshold": float(anomaly_settings["threshold"]),
        },
    }


# Bounded demonstration batches. The existing single-order route is unchanged.
KNOWN_SUPPLIERS = {"Alpha_Inc", "Beta_Supplies", "Delta_Logistics", "Epsilon_Group", "Gamma_Co"}
KNOWN_CATEGORIES = {"Electronics", "MRO", "Office Supplies", "Packaging", "Raw Materials"}


class PurchaseOrderBatch(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    orders: list[PurchaseOrder] = Field(min_length=1, max_length=500)


@app.post("/predict/batch")
def predict_batch(batch: PurchaseOrderBatch):
    for index, order in enumerate(batch.orders, start=1):
        if order.Supplier not in KNOWN_SUPPLIERS or order.Item_Category not in KNOWN_CATEGORIES:
            raise HTTPException(status_code=422, detail=f"Order {index}: supplier or category not supported in this demo.")
    inputs = pd.DataFrame([order.model_dump() for order in batch.orders])
    with np.errstate(over="ignore", invalid="ignore", divide="ignore"):
        values = inputs["Quantity"] * inputs["Negotiated_Price"]
        discounts = 100 * ((inputs["Unit_Price"] - inputs["Negotiated_Price"]) / inputs["Unit_Price"])
    if not np.isfinite(values.to_numpy()).all() or not np.isfinite(discounts.to_numpy()).all():
        raise HTTPException(status_code=422, detail="Derived order values must be finite.")
    anomaly_inputs = inputs.assign(
        Negotiated_Order_Value=values, Discount_Percent=discounts
    )[anomaly_settings["features"]]
    risks = compliance.predict(inputs)
    scores = -anomaly.score_samples(anomaly_inputs)
    threshold = float(anomaly_settings["threshold"])
    return {"results": [
        {
            "order_metrics": {
                "negotiated_order_value": float(values.iloc[i]),
                "discount_percent": float(discounts.iloc[i]),
            },
            "compliance": {
                "risk_score": float(risks.iloc[i]["Compliance_Risk_Score"]),
                "review_flag": bool(risks.iloc[i]["Review_Flag"]),
                "review_threshold": float(compliance.threshold),
            },
            "anomaly": {
                "score": float(scores[i]),
                "review_flag": bool(scores[i] >= threshold),
                "review_threshold": threshold,
            },
        }
        for i in range(len(batch.orders))
    ]}
