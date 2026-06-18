import os
import joblib
from backend.utils import preprocess_text, explain_prediction

class SpamPredictor:
    def __init__(self, model_path="model/spam_model.pkl", vectorizer_path="model/vectorizer.pkl"):
        if not os.path.exists(model_path) or not os.path.exists(vectorizer_path):
            raise FileNotFoundError("Model files not found. Please train the model first.")
        self.model = joblib.load(model_path)
        self.vectorizer = joblib.load(vectorizer_path)

    def predict(self, text):
        if not text.strip():
            raise ValueError("Input text cannot be empty.")
            
        processed = preprocess_text(text)
        vectorized = self.vectorizer.transform([processed])
        
        prediction_class = int(self.model.predict(vectorized)[0])
        probabilities = self.model.predict_proba(vectorized)[0]
        
        ham_prob = float(probabilities[0])
        spam_prob = float(probabilities[1])
        
        confidence = spam_prob if prediction_class == 1 else ham_prob
        prediction_label = "Spam" if prediction_class == 1 else "Ham"
        
        word_weights, suspicious_words = explain_prediction(text, self.vectorizer, self.model)
        
        return {
            "prediction": prediction_label,
            "confidence": round(confidence * 100, 2),
            "spam_probability": round(spam_prob * 100, 2),
            "ham_probability": round(ham_prob * 100, 2),
            "explanation": {
                "influential_words": word_weights,
                "suspicious_words": suspicious_words
            }
        }
