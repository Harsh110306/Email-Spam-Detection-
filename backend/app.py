import os
import json
import pandas as pd
from io import StringIO
from fastapi import FastAPI, UploadFile, File, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from backend.predict import SpamPredictor

app = FastAPI(title="SpamShield API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class PredictRequest(BaseModel):
    message: str = Field(..., example="Congratulations! You won ₹5000.")

class ExplanationWord(BaseModel):
    word: str
    weight: float
    is_spam_contributor: bool

class PredictResponseExplanation(BaseModel):
    influential_words: list[ExplanationWord]
    suspicious_words: list[str]

class PredictResponse(BaseModel):
    prediction: str
    confidence: float
    spam_probability: float
    ham_probability: float
    explanation: PredictResponseExplanation

predictor = None

def get_predictor():
    global predictor
    if predictor is None:
        try:
            predictor = SpamPredictor()
        except FileNotFoundError:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Machine learning model is not available. Please train the model first."
            )
    return predictor

@app.post("/predict", response_model=PredictResponse)
async def predict(request: PredictRequest):
    if not request.message.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message content cannot be empty."
        )
    if len(request.message) > 5000:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message content exceeds maximum length of 5000 characters."
        )
    try:
        pred_svc = get_predictor()
        return pred_svc.predict(request.message)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )

@app.post("/predict/batch")
async def predict_batch(file: UploadFile = File(...)):
    if not file.filename.endswith('.csv'):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file format. Please upload a CSV file."
        )
    try:
        contents = await file.read()
        decoded = contents.decode('utf-8')
        df = pd.read_csv(StringIO(decoded))
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Error parsing the CSV file. Ensure it is formatted correctly."
        )
        
    text_column = None
    for col in df.columns:
        if col.lower() in ['message', 'text', 'body', 'sms', 'email']:
            text_column = col
            break
    if text_column is None:
        text_column = df.columns[0]
        
    pred_svc = get_predictor()
    results = []
    
    for idx, row in df.iterrows():
        val = row[text_column]
        if not isinstance(val, str) or not val.strip():
            results.append({
                "message": str(val) if pd.notna(val) else "",
                "prediction": "N/A",
                "confidence": 0.0,
                "spam_probability": 0.0,
                "ham_probability": 0.0,
                "error": "Empty or invalid message"
            })
            continue
        try:
            res = pred_svc.predict(val)
            results.append({
                "message": val,
                "prediction": res["prediction"],
                "confidence": res["confidence"],
                "spam_probability": res["spam_probability"],
                "ham_probability": res["ham_probability"]
            })
        except Exception as e:
            results.append({
                "message": val,
                "prediction": "Error",
                "confidence": 0.0,
                "spam_probability": 0.0,
                "ham_probability": 0.0,
                "error": str(e)
            })
            
    return results

@app.get("/metrics")
async def get_metrics():
    metrics_path = "model/model_comparison.json"
    if not os.path.exists(metrics_path):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model comparison data is not available. Please train the models first."
        )
    try:
        with open(metrics_path, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )

if os.path.exists("frontend/dist"):
    app.mount("/", StaticFiles(directory="frontend/dist", html=True), name="static")
