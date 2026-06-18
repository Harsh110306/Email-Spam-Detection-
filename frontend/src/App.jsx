import React, { useState, useEffect } from "react";
import axios from "axios";
import { 
  Shield, 
  ShieldAlert, 
  ShieldCheck, 
  Activity, 
  FileSpreadsheet, 
  History, 
  BarChart3, 
  Moon, 
  Sun, 
  Upload, 
  Download, 
  Trash2, 
  AlertCircle, 
  Loader2, 
  Sparkles,
  Info
} from "lucide-react";

const API_BASE_URL = window.location.port === "5173" || window.location.port === "5174"
  ? "http://127.0.0.1:8000"
  : "";

export default function App() {
  const [activeTab, setActiveTab] = useState("detector");
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("theme") === "dark" || 
      (!localStorage.getItem("theme") && window.matchMedia("(prefers-color-scheme: dark)").matches);
  });
  
  const [messageText, setMessageText] = useState("");
  const [singleResult, setSingleResult] = useState(null);
  const [loadingSingle, setLoadingSingle] = useState(false);
  const [errorSingle, setErrorSingle] = useState("");

  const [batchFile, setBatchFile] = useState(null);
  const [batchResults, setBatchResults] = useState([]);
  const [loadingBatch, setLoadingBatch] = useState(false);
  const [errorBatch, setErrorBatch] = useState("");

  const [metrics, setMetrics] = useState(null);
  const [loadingMetrics, setLoadingMetrics] = useState(false);

  const [history, setHistory] = useState(() => {
    const saved = localStorage.getItem("spamshield_history");
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem("spamshield_history", JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    setLoadingMetrics(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/metrics`);
      setMetrics(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMetrics(false);
    }
  };

  const handlePredictSingle = async (e) => {
    e.preventDefault();
    if (!messageText.trim()) {
      setErrorSingle("Message content cannot be empty.");
      return;
    }
    if (messageText.length > 5000) {
      setErrorSingle("Message exceeds maximum length of 5000 characters.");
      return;
    }
    setErrorSingle("");
    setLoadingSingle(true);
    setSingleResult(null);

    try {
      const response = await axios.post(`${API_BASE_URL}/predict`, {
        message: messageText
      });
      const data = response.data;
      setSingleResult(data);

      const historyItem = {
        id: Date.now(),
        message: messageText,
        prediction: data.prediction,
        confidence: data.confidence,
        timestamp: new Date().toLocaleString()
      };
      setHistory(prev => [historyItem, ...prev]);
    } catch (err) {
      if (err.response && err.response.data && err.response.data.detail) {
        setErrorSingle(err.response.data.detail);
      } else {
        setErrorSingle("Server unavailable. Please ensure the backend is running.");
      }
    } finally {
      setLoadingSingle(false);
    }
  };

  const handleBatchFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.name.endsWith(".csv")) {
        setErrorBatch("Invalid file format. Please upload a CSV file.");
        setBatchFile(null);
        return;
      }
      setBatchFile(file);
      setErrorBatch("");
      setBatchResults([]);
    }
  };

  const handlePredictBatch = async () => {
    if (!batchFile) {
      setErrorBatch("Please select a CSV file first.");
      return;
    }
    setErrorBatch("");
    setLoadingBatch(true);
    setBatchResults([]);

    const formData = new FormData();
    formData.append("file", batchFile);

    try {
      const response = await axios.post(`${API_BASE_URL}/predict/batch`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setBatchResults(response.data);
      
      const newItems = response.data.map((item, index) => ({
        id: Date.now() + index,
        message: item.message,
        prediction: item.prediction,
        confidence: item.confidence,
        timestamp: new Date().toLocaleString()
      }));
      setHistory(prev => [...newItems, ...prev]);
    } catch (err) {
      if (err.response && err.response.data && err.response.data.detail) {
        setErrorBatch(err.response.data.detail);
      } else {
        setErrorBatch("Server error or backend unavailable.");
      }
    } finally {
      setLoadingBatch(false);
    }
  };

  const handleDownloadCSV = () => {
    if (batchResults.length === 0) return;
    
    const headers = ["Message", "Prediction", "Confidence %", "Spam Probability %", "Ham Probability %"];
    const rows = batchResults.map(res => [
      `"${res.message.replace(/"/g, '""')}"`,
      res.prediction,
      res.confidence,
      res.spam_probability,
      res.ham_probability
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "spamshield_batch_predictions.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const highlightSuspicious = (text, suspiciousWords) => {
    if (!suspiciousWords || suspiciousWords.length === 0) return <span>{text}</span>;
    const words = text.split(/(\s+)/);
    return words.map((part, idx) => {
      const cleaned = part.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "");
      if (suspiciousWords.includes(cleaned)) {
        return (
          <mark key={idx} className="bg-red-500/20 text-red-400 font-semibold px-1 py-0.5 rounded border border-red-500/30 inline-block my-0.5 animate-pulse">
            {part}
          </mark>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  const stats = {
    total: history.length,
    spam: history.filter(h => h.prediction === "Spam").length,
    ham: history.filter(h => h.prediction === "Ham").length
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 text-slate-100 transition-colors duration-300 dark:from-slate-950 dark:via-[#090d16] dark:to-slate-950">
      
      <header className="sticky top-0 z-50 glass border-b border-glassBorder px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600/20 p-2.5 rounded-xl border border-indigo-500/30 text-indigo-400">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent flex items-center gap-1.5">
              SpamShield <Sparkles className="h-4 w-4 text-indigo-400" />
            </h1>
            <p className="text-xs text-slate-400">AI-Powered SMS & Email Spam Detection</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => setDarkMode(!darkMode)}
            className="p-2.5 rounded-xl border border-glassBorder bg-white/5 hover:bg-white/10 text-slate-300 transition-all duration-200"
          >
            {darkMode ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        <div className="lg:col-span-1 space-y-6">
          <div className="glass p-5 rounded-2xl space-y-4">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Dashboard Stats</h2>
            <div className="grid grid-cols-1 gap-4">
              <div className="glass-card p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">Total Analyzed</p>
                  <p className="text-2xl font-bold text-indigo-400">{stats.total}</p>
                </div>
                <Activity className="h-8 w-8 text-indigo-500/30" />
              </div>
              <div className="glass-card p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">Spam Detected</p>
                  <p className="text-2xl font-bold text-rose-400">{stats.spam}</p>
                </div>
                <ShieldAlert className="h-8 w-8 text-rose-500/30" />
              </div>
              <div className="glass-card p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">Ham (Safe)</p>
                  <p className="text-2xl font-bold text-emerald-400">{stats.ham}</p>
                </div>
                <ShieldCheck className="h-8 w-8 text-emerald-500/30" />
              </div>
            </div>
          </div>

          <div className="glass p-5 rounded-2xl space-y-2">
            <button
              onClick={() => setActiveTab("detector")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                activeTab === "detector" 
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20" 
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
              }`}
            >
              <Shield className="h-5 w-5" /> Single Predictor
            </button>
            <button
              onClick={() => setActiveTab("batch")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                activeTab === "batch" 
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20" 
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
              }`}
            >
              <FileSpreadsheet className="h-5 w-5" /> Batch Predictor
            </button>
            <button
              onClick={() => setActiveTab("comparison")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                activeTab === "comparison" 
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20" 
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
              }`}
            >
              <BarChart3 className="h-5 w-5" /> Model Performance
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                activeTab === "history" 
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20" 
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
              }`}
            >
              <History className="h-5 w-5" /> Prediction History
            </button>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-6">
          {activeTab === "detector" && (
            <div className="glass p-6 rounded-3xl space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Analyze Message</h2>
                <p className="text-sm text-slate-400">Type or paste an email or SMS content to predict whether it is spam or ham.</p>
              </div>

              <form onSubmit={handlePredictSingle} className="space-y-4">
                <textarea
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Enter message text here (e.g. Congratulations! You won a cash prize...)"
                  rows={6}
                  className="w-full bg-slate-950/50 rounded-2xl border border-glassBorder p-4 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all duration-200 resize-none font-sans"
                ></textarea>

                {errorSingle && (
                  <div className="flex items-center gap-2 text-rose-400 bg-rose-500/10 p-3.5 rounded-xl border border-rose-500/20 text-sm">
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    <span>{errorSingle}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loadingSingle}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white py-3.5 px-6 rounded-2xl font-semibold transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20"
                >
                  {loadingSingle ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Analyzing content...
                    </>
                  ) : (
                    "Predict & Explain"
                  )}
                </button>
              </form>

              {singleResult && (
                <div className="border-t border-glassBorder pt-6 space-y-6 animate-fadeIn">
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    
                    <div className="md:col-span-1 glass-card p-5 rounded-2xl flex flex-col justify-between border-l-4 border-l-indigo-500">
                      <div>
                        <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">Result Classification</p>
                        <h3 className={`text-3xl font-extrabold ${singleResult.prediction === "Spam" ? "text-rose-400" : "text-emerald-400"}`}>
                          {singleResult.prediction}
                        </h3>
                      </div>
                      <div className="mt-4 flex items-center gap-2 text-xs text-slate-400 bg-white/5 p-2 rounded-lg border border-glassBorder">
                        <Info className="h-4 w-4" />
                        <span>Confidence: {singleResult.confidence}%</span>
                      </div>
                    </div>

                    <div className="glass-card p-5 rounded-2xl space-y-3">
                      <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Spam Probability</p>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-rose-400">{singleResult.spam_probability}%</span>
                      </div>
                      <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-glassBorder">
                        <div className="h-full bg-rose-500 rounded-full" style={{ width: `${singleResult.spam_probability}%` }}></div>
                      </div>
                    </div>

                    <div className="glass-card p-5 rounded-2xl space-y-3">
                      <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Ham Probability</p>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-emerald-400">{singleResult.ham_probability}%</span>
                      </div>
                      <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-glassBorder">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${singleResult.ham_probability}%` }}></div>
                      </div>
                    </div>

                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    <div className="glass-card p-5 rounded-2xl space-y-4">
                      <h4 className="text-sm font-bold text-white flex items-center gap-2">
                        Highlighted Text
                      </h4>
                      <div className="bg-slate-950/30 p-4 rounded-xl border border-glassBorder text-slate-300 text-sm leading-relaxed whitespace-pre-wrap font-sans">
                        {highlightSuspicious(messageText, singleResult.explanation.suspicious_words)}
                      </div>
                    </div>

                    <div className="glass-card p-5 rounded-2xl space-y-4">
                      <h4 className="text-sm font-bold text-white">
                        Word Influences (TF-IDF Weights)
                      </h4>
                      <div className="max-h-60 overflow-y-auto pr-2">
                        {singleResult.explanation.influential_words.length === 0 ? (
                          <p className="text-xs text-slate-500 italic">No text features analyzed.</p>
                        ) : (
                          singleResult.explanation.influential_words.slice(0, 8).map((item, idx) => {
                            const maxW = Math.max(...singleResult.explanation.influential_words.map(w => w.weight), 1.0);
                            return (
                              <div key={idx} className="mb-3">
                                <div className="flex justify-between text-xs mb-1">
                                  <span className="font-mono text-slate-300">{item.word}</span>
                                  <span className="text-slate-400 font-semibold">{item.weight.toFixed(4)}</span>
                                </div>
                                <div className="w-full bg-slate-900/60 rounded-full h-2 overflow-hidden border border-glassBorder">
                                  <div 
                                    className={`h-full rounded-full ${item.is_spam_contributor ? "bg-rose-500" : "bg-emerald-500"}`}
                                    style={{ width: `${(item.weight / maxW) * 100}%` }}
                                  ></div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                  </div>

                </div>
              )}
            </div>
          )}

          {activeTab === "batch" && (
            <div className="glass p-6 rounded-3xl space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Batch CSV Predictor</h2>
                <p className="text-sm text-slate-400">Upload a CSV file containing message rows. The app will automatically identify the message column, predict all rows, and let you download the predictions.</p>
              </div>

              <div className="border-2 border-dashed border-glassBorder rounded-2xl p-8 text-center bg-slate-950/20 hover:bg-slate-950/30 transition-all duration-200">
                <input
                  type="file"
                  id="csvFile"
                  accept=".csv"
                  onChange={handleBatchFileChange}
                  className="hidden"
                />
                <label htmlFor="csvFile" className="cursor-pointer flex flex-col items-center gap-3">
                  <Upload className="h-10 w-10 text-indigo-400" />
                  <span className="text-sm font-semibold text-slate-200">
                    {batchFile ? batchFile.name : "Choose CSV File"}
                  </span>
                  <span className="text-xs text-slate-500">Drag & drop or browse from explorer</span>
                </label>
              </div>

              {errorBatch && (
                <div className="flex items-center gap-2 text-rose-400 bg-rose-500/10 p-3.5 rounded-xl border border-rose-500/20 text-sm">
                  <AlertCircle className="h-5 w-5" />
                  <span>{errorBatch}</span>
                </div>
              )}

              <button
                onClick={handlePredictBatch}
                disabled={loadingBatch || !batchFile}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white py-3.5 px-6 rounded-2xl font-semibold transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20"
              >
                {loadingBatch ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Processing batch file...
                  </>
                ) : (
                  "Process Batch"
                )}
              </button>

              {batchResults.length > 0 && (
                <div className="space-y-4 pt-4 border-t border-glassBorder animate-fadeIn">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white">Processed Results ({batchResults.length})</h3>
                    <button
                      onClick={handleDownloadCSV}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold py-2 px-4 rounded-xl transition-all duration-200 flex items-center gap-2 shadow-lg shadow-emerald-600/20"
                    >
                      <Download className="h-4 w-4" /> Download CSV
                    </button>
                  </div>

                  <div className="max-h-80 overflow-y-auto border border-glassBorder rounded-xl bg-slate-950/30">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-slate-900 border-b border-glassBorder text-slate-300 font-semibold uppercase">
                        <tr>
                          <th className="p-3">Message</th>
                          <th className="p-3">Prediction</th>
                          <th className="p-3 text-right">Confidence</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-glassBorder text-slate-400">
                        {batchResults.map((row, idx) => (
                          <tr key={idx} className="hover:bg-white/5">
                            <td className="p-3 max-w-xs truncate">{row.message}</td>
                            <td className="p-3 font-semibold">
                              <span className={`px-2 py-0.5 rounded-full ${
                                row.prediction === "Spam" ? "bg-rose-500/10 text-rose-400" : "bg-emerald-500/10 text-emerald-400"
                              }`}>
                                {row.prediction}
                              </span>
                            </td>
                            <td className="p-3 text-right font-mono">{row.confidence}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "comparison" && (
            <div className="glass p-6 rounded-3xl space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Model Comparison</h2>
                <p className="text-sm text-slate-400">Evaluation metrics computed on 20% test partition of the SMS/Email dataset. The best model is automatically serialized for the predictor service.</p>
              </div>

              {loadingMetrics && (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <Loader2 className="h-8 w-8 text-indigo-400 animate-spin" />
                  <p className="text-sm text-slate-400">Loading model metrics...</p>
                </div>
              )}

              {!loadingMetrics && metrics && (
                <div className="space-y-6">
                  
                  <div className="bg-indigo-600/10 border border-indigo-500/20 p-4 rounded-2xl flex items-center gap-3">
                    <div className="bg-indigo-600/20 p-2 rounded-xl text-indigo-400">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Active Model: {metrics.best_model}</h4>
                      <p className="text-xs text-indigo-300">This classifier achieved the highest F1 score and is deployed for predictions.</p>
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-glassBorder rounded-2xl bg-slate-950/20">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-slate-900/50 border-b border-glassBorder text-slate-300 font-semibold text-sm">
                        <tr>
                          <th className="p-4">Algorithm</th>
                          <th className="p-4 text-center">Accuracy</th>
                          <th className="p-4 text-center">Precision</th>
                          <th className="p-4 text-center">Recall</th>
                          <th className="p-4 text-center">F1 Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-glassBorder text-sm text-slate-400">
                        {Object.keys(metrics).filter(k => k !== "best_model").map((name, idx) => {
                          const isBest = name === metrics.best_model;
                          return (
                            <tr key={idx} className={`hover:bg-white/5 ${isBest ? "bg-indigo-500/5 font-semibold text-slate-200" : ""}`}>
                              <td className="p-4 flex items-center gap-2">
                                {name}
                                {isBest && (
                                  <span className="bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded">
                                    Best
                                  </span>
                                )}
                              </td>
                              <td className="p-4 text-center font-mono">{(metrics[name].accuracy * 100).toFixed(2)}%</td>
                              <td className="p-4 text-center font-mono">{(metrics[name].precision * 100).toFixed(2)}%</td>
                              <td className="p-4 text-center font-mono">{(metrics[name].recall * 100).toFixed(2)}%</td>
                              <td className="p-4 text-center font-mono text-indigo-400">{(metrics[name].f1_score * 100).toFixed(2)}%</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {Object.keys(metrics).filter(k => k !== "best_model").map((name, idx) => {
                      const cm = metrics[name].confusion_matrix;
                      return (
                        <div key={idx} className="glass-card p-5 rounded-2xl space-y-4">
                          <h4 className="text-sm font-bold text-white">{name} Confusion Matrix</h4>
                          <div className="grid grid-cols-2 gap-4 text-center">
                            <div className="bg-slate-900/50 p-4 rounded-xl border border-glassBorder">
                              <p className="text-xs text-slate-500 mb-1">True Negative (Ham)</p>
                              <p className="text-lg font-bold text-emerald-400">{cm[0][0]}</p>
                            </div>
                            <div className="bg-slate-900/50 p-4 rounded-xl border border-glassBorder">
                              <p className="text-xs text-slate-500 mb-1">False Positive</p>
                              <p className="text-lg font-bold text-rose-400">{cm[0][1]}</p>
                            </div>
                            <div className="bg-slate-900/50 p-4 rounded-xl border border-glassBorder">
                              <p className="text-xs text-slate-500 mb-1">False Negative</p>
                              <p className="text-lg font-bold text-rose-400">{cm[1][0]}</p>
                            </div>
                            <div className="bg-slate-900/50 p-4 rounded-xl border border-glassBorder">
                              <p className="text-xs text-slate-500 mb-1">True Positive (Spam)</p>
                              <p className="text-lg font-bold text-emerald-400">{cm[1][1]}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                </div>
              )}
            </div>
          )}

          {activeTab === "history" && (
            <div className="glass p-6 rounded-3xl space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-white mb-2">Prediction History</h2>
                  <p className="text-sm text-slate-400">Previous classifications cached locally in the browser.</p>
                </div>
                {history.length > 0 && (
                  <button
                    onClick={handleClearHistory}
                    className="text-rose-400 hover:text-rose-300 border border-rose-500/20 hover:bg-rose-500/10 text-xs font-semibold py-2 px-4 rounded-xl transition-all duration-200 flex items-center gap-2"
                  >
                    <Trash2 className="h-4 w-4" /> Clear All
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="text-center py-12 border border-glassBorder rounded-2xl bg-slate-950/10">
                  <History className="h-10 w-10 text-slate-600 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">No predictions logged yet.</p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                  {history.map((item) => (
                    <div key={item.id} className="glass-card p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 border-l-4 border-l-slate-700">
                      <div className="space-y-1">
                        <p className="text-slate-300 text-sm font-sans font-medium line-clamp-2">{item.message}</p>
                        <p className="text-[10px] text-slate-500">{item.timestamp}</p>
                      </div>
                      <div className="flex items-center gap-3 self-end md:self-center shrink-0">
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          item.prediction === "Spam" ? "bg-rose-500/15 text-rose-400 border border-rose-500/20" : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20"
                        }`}>
                          {item.prediction} ({item.confidence}%)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

      </main>
    </div>
  );
}
