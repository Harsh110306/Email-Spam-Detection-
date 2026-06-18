import os
import re
import string
import json
import joblib
import pandas as pd
import numpy as np
import nltk
from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize
from nltk.stem import PorterStemmer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix

nltk.download('stopwords', quiet=True)
nltk.download('punkt', quiet=True)

stemmer = PorterStemmer()
stop_words = set(stopwords.words('english'))

def preprocess_text(text):
    if not isinstance(text, str):
        return ""
    text = text.lower()
    text = re.sub(r'\d+', '', text)
    text = text.translate(str.maketrans('', '', string.punctuation))
    tokens = word_tokenize(text)
    cleaned_tokens = [stemmer.stem(word) for word in tokens if word not in stop_words]
    return " ".join(cleaned_tokens)

def main():
    df = pd.read_csv("dataset/spam.csv")
    df = df.dropna(subset=['Category', 'Message'])
    df = df.drop_duplicates(subset=['Message'])
    
    df['label'] = df['Category'].map({'ham': 0, 'spam': 1})
    df = df.dropna(subset=['label'])
    df['label'] = df['label'].astype(int)
    
    df['processed_message'] = df['Message'].apply(preprocess_text)
    
    vectorizer = TfidfVectorizer()
    X = vectorizer.fit_transform(df['processed_message'])
    y = df['label'].values
    
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    
    models = {
        "Naive Bayes": MultinomialNB(),
        "Logistic Regression": LogisticRegression(max_iter=1000),
        "Random Forest": RandomForestClassifier(random_state=42),
        "Linear SVM": CalibratedClassifierCV(estimator=LinearSVC(dual=False, random_state=42))
    }
    
    results = {}
    for name, model in models.items():
        model.fit(X_train, y_train)
        y_pred = model.predict(X_test)
        
        acc = accuracy_score(y_test, y_pred)
        prec = precision_score(y_test, y_pred)
        rec = recall_score(y_test, y_pred)
        f1 = f1_score(y_test, y_pred)
        cm = confusion_matrix(y_test, y_pred).tolist()
        
        results[name] = {
            "accuracy": float(acc),
            "precision": float(prec),
            "recall": float(rec),
            "f1_score": float(f1),
            "confusion_matrix": cm,
            "model": model
        }
        
    best_name = max(results, key=lambda k: results[k]['f1_score'])
    best_model = results[best_name]['model']
    
    os.makedirs("model", exist_ok=True)
    
    joblib.dump(best_model, "model/spam_model.pkl")
    joblib.dump(vectorizer, "model/vectorizer.pkl")
    
    comparison_data = {}
    for name, metrics in results.items():
        comparison_data[name] = {
            "accuracy": metrics["accuracy"],
            "precision": metrics["precision"],
            "recall": metrics["recall"],
            "f1_score": metrics["f1_score"],
            "confusion_matrix": metrics["confusion_matrix"]
        }
    comparison_data["best_model"] = best_name
    
    with open("model/model_comparison.json", "w") as f:
        json.dump(comparison_data, f, indent=4)

if __name__ == "__main__":
    main()
