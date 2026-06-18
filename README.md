# SpamShield – AI Powered SMS & Email Spam Detection

SpamShield is a production-grade web application that leverages machine learning and natural language processing to identify spam messages in SMS and email communications with high precision. The system automatically trains and benchmarks multiple algorithms, deploying the best-performing model based on F1-Score, and features a local feature explanation dashboard showing how individual words contribute to predictions.

---

## Key Features

- **Multi-Algorithm Benchmarking**: Automatically trains and evaluates Multinomial Naive Bayes, Logistic Regression, Random Forest, and Linear Support Vector Machines (SVM).
- **Automated Model Deployment**: Evaluates metrics and serializes the highest-performing model for runtime classification.
- **Single Predictor & Explainability**: Predicts spam probabilities and highlights suspicious spam-trigger words using TF-IDF feature weights.
- **Batch CSV Processing**: Upload bulk messages in a CSV format, batch-classify them, and download predictions as a generated CSV.
- **Interactive Analytics Dashboard**: Visual widgets displaying metrics like total predictions, spam counts, ham counts, and detailed confusion matrices.
- **Glassmorphism UI**: Beautiful web interface featuring responsive grids, modern layouts, micro-animations, and full dark/light mode toggle.
- **Production Ready**: Fully dockerized and structured for single-container or split deployment.

---

## Technologies Used

### Machine Learning & NLP
- Python 3.12
- Scikit-Learn
- Pandas
- NumPy
- NLTK (Stopwords, Porter Stemmer, Tokenizer)
- Joblib

### Backend API
- FastAPI
- Uvicorn
- Pydantic

### Frontend UI
- React.js (Vite)
- Tailwind CSS
- Axios
- Lucide React

---

## Folder Structure

```
spamshield/
├── dataset/
│   └── spam.csv                # SMS/Email corpus dataset
├── model/
│   ├── spam_model.pkl          # Serialized classification model
│   ├── vectorizer.pkl          # Fit TF-IDF Vectorizer
│   └── model_comparison.json   # Benchmark evaluation logs
├── backend/
│   ├── app.py                  # FastAPI application main script
│   ├── predict.py              # Predictor class wrapper
│   ├── utils.py                # Preprocessing and NLP explanation utils
│   ├── train_model.py          # Model training pipeline
│   ├── test_backend.py         # Unit tests suite
│   └── requirements.txt        # Backend dependencies
├── frontend/
│   ├── src/
│   │   ├── App.jsx             # React dashboard layout
│   │   ├── main.jsx            # React entrypoint
│   │   └── index.css           # Global stylesheet and Tailwind directives
│   ├── index.html              # Frontend template index file
│   ├── tailwind.config.js      # Tailwind configurations
│   ├── postcss.config.js       # PostCSS configurations
│   └── package.json            # Node project requirements
├── Dockerfile                  # Production multi-stage Docker build
└── README.md                   # Project documentation
```

---

## Model Benchmarks

Evaluation metrics computed on 20% test partition of the SMS/Email corpus:

| Algorithm | Accuracy | Precision | Recall | F1 Score |
| :--- | :---: | :---: | :---: | :---: |
| **Linear SVM** (Deployed) | **97.48%** | **93.22%** | **85.94%** | **89.43%** |
| Random Forest | 96.51% | 98.94% | 72.66% | 83.78% |
| Multinomial Naive Bayes | 96.12% | 98.89% | 69.53% | 81.65% |
| Logistic Regression | 95.54% | 97.67% | 65.63% | 78.50% |

---

## Installation & Setup

### Prerequisites
- Python 3.12+
- Node.js 20+
- Git

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/spamshield.git
cd spamshield
```

### 2. Backend & Model Pipeline Setup
Create a virtual environment, install dependencies, and run model training:

```bash
# Create and activate virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: .\venv\Scripts\activate

# Install packages
pip install -r backend/requirements.txt

# Run machine learning pipeline (trains, benchmarks, and saves the best model)
python backend/train_model.py

# Launch FastAPI web server
uvicorn backend.app:app --host 127.0.0.1 --port 8000
```

### 3. Frontend Dashboard Setup
In a new terminal window, navigate to the frontend folder, install dependencies, and start Vite:

```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## API Documentation

### Single Prediction
- **Endpoint**: `POST /predict`
- **Request Body**:
```json
{
  "message": "Congratulations! You won ₹5000."
}
```
- **Response**:
```json
{
  "prediction": "Spam",
  "confidence": 97.81,
  "spam_probability": 97.81,
  "ham_probability": 2.19,
  "explanation": {
    "influential_words": [
      {
        "word": "congratulations",
        "weight": 0.6785,
        "is_spam_contributor": true
      }
    ],
    "suspicious_words": [
      "congratulations"
    ]
  }
}
```

### Batch Prediction
- **Endpoint**: `POST /predict/batch`
- **Payload**: Multipart form upload with CSV file.
- **Response**:
```json
[
  {
    "message": "Congratulations! You won ₹5000.",
    "prediction": "Spam",
    "confidence": 97.81,
    "spam_probability": 97.81,
    "ham_probability": 2.19
  }
]
```

### Model Performance Metrics
- **Endpoint**: `GET /metrics`
- **Response**: Returns benchmark evaluation metrics for all 4 models and designates which one is currently running in production.

---

## Docker Deployment

Build and run both services in a single container (serving React built assets statically via FastAPI):

```bash
# Build the Docker image
docker build -t spamshield .

# Run the container
docker run -p 8000:8000 spamshield
```
Access the application at `http://localhost:8000`.

---

## Future Improvements

1. **Transformer Ensembles**: Experiment with BERT, RoBERTa, or DistilBERT models for sequence-level embeddings.
2. **Database Integration**: Implement a relational database (PostgreSQL/SQLAlchemy) to persist logs, user accounts, and history.
3. **Model Retraining Trigger**: Add admin endpoints to trigger retraining upon new verified feedback.
4. **Advanced Explanation (SHAP/LIME)**: Integrate LIME/SHAP wrappers for more rigorous explainable model predictions.

---

## License

This project is licensed under the MIT License.
