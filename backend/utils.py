import re
import string
import nltk
from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize
from nltk.stem import PorterStemmer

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

def explain_prediction(text, vectorizer, model):
    processed = preprocess_text(text)
    if not processed.strip():
        return [], []
    
    tfidf_vector = vectorizer.transform([processed]).toarray()[0]
    
    word_weights = []
    suspicious_words = []
    
    words = word_tokenize(text.lower())
    for w in set(words):
        stemmed = stemmer.stem(w)
        if stemmed in vectorizer.vocabulary_:
            idx = vectorizer.vocabulary_[stemmed]
            weight = tfidf_vector[idx]
            if weight > 0:
                is_suspicious = False
                
                if hasattr(model, "coef_"):
                    is_suspicious = model.coef_[0][idx] > 0
                elif hasattr(model, "calibrated_classifiers_"):
                    coefs = [clf.estimator.coef_[0][idx] for clf in model.calibrated_classifiers_]
                    is_suspicious = sum(coefs) > 0
                elif hasattr(model, "feature_importances_"):
                    is_suspicious = model.feature_importances_[idx] > 0.005
                elif hasattr(model, "feature_log_prob_"):
                    is_suspicious = model.feature_log_prob_[1][idx] > model.feature_log_prob_[0][idx]
                
                word_weights.append({
                    "word": w,
                    "weight": float(weight),
                    "is_spam_contributor": bool(is_suspicious)
                })
                
                if is_suspicious:
                    suspicious_words.append(w)
                    
    word_weights = sorted(word_weights, key=lambda x: x["weight"], reverse=True)
    return word_weights, suspicious_words
