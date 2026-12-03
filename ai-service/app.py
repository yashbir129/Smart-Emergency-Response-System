import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="Smart Emergency AI Service")
allowed_origins = os.getenv(
    "APP_CORS_ALLOWED_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)
allowed_origins = [
    origin if origin.startswith(("http://", "https://")) else f"https://{origin}"
    for origin in (value.strip() for value in allowed_origins.split(","))
    if origin
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class CrowdPredictionRequest(BaseModel):
    building: str = Field(min_length=1, max_length=100)
    hour: int = Field(ge=0, le=23)
    students: int = Field(ge=0, le=5000)
    emergency_type: str = Field(min_length=1, max_length=40)


@app.get("/")
async def home() -> dict:
    return {"message": "Emergency AI Service Running"}


@app.post("/predict/crowd")
async def predict_crowd(data: CrowdPredictionRequest) -> dict:
    students = data.students

    if students > 200:
        risk = "HIGH"
    elif students > 100:
        risk = "MEDIUM"
    else:
        risk = "LOW"

    predicted_crowd = max(30, min(students, 250))

    return {
        "predicted_crowd": min(students, 250),
        "risk": risk,
        "building": data.building,
        "emergency_type": data.emergency_type,
        "method": "rule-based baseline",
        "risk_basis": "LOW at 0-100 supplied people, MEDIUM at 101-200, HIGH above 200.",
        "warning": "Uses the supplied headcount only; it is not live occupancy or validated safety advice.",
    }
