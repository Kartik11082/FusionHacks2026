import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, RefreshCw, Sparkles, AlertCircle } from 'lucide-react';
import client from '../api/client';
import './Insights.css';

const REFRESH_INTERVAL = 15 * 60; // 15 minutes in seconds

export default function Insights() {
  const [loading, setLoading] = useState(true);
  const [briefing, setBriefing] = useState(null);
  const [timeLeft, setTimeLeft] = useState(REFRESH_INTERVAL);
  const [error, setError] = useState(null);

  const fetchInsights = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch current grid status
      const gridResp = await client.get('/api/energy-mix?state=CA');
      const gridData = gridResp.data;

      // 2. Fetch forecast to get best window (Using LA coords for California briefing)
      const forecastResp = await client.get('/api/forecast?state=CA&lat=34.05&lon=-118.24');
      const bestWindow = forecastResp.data.best_window || { label: 'Tonight 10PM - 2AM' };

      // 3. Get AI Briefing
      const groqKey = localStorage.getItem('GROQ_API_KEY');
      if (!groqKey) {
        throw new Error('Groq API key not found. Please add it in settings.');
      }

      const insightResp = await client.post('/api/insights', {
        state: 'California',
        carbon_intensity: gridData.carbon_intensity_estimate,
        renewable_pct: gridData.renewable_pct,
        top_source: 'Solar/Hydro', 
        best_window_label: bestWindow.label
      }, {
        headers: { 'X-Groq-Key': groqKey }
      });

      setBriefing(insightResp.data);
      setTimeLeft(REFRESH_INTERVAL);
    } catch (err) {
      console.error('Failed to fetch insights:', err);
      setError(err.response?.data?.detail || err.message || 'System calibration required.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  // Countdown timer
  useEffect(() => {
    if (loading || error) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          fetchInsights();
          return REFRESH_INTERVAL;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, error, fetchInsights]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const containerVars = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.2 }
    }
  };

  const itemVars = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } }
  };

  return (
    <div className="insights-page">
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div 
            key="loading"
            className="insights-loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="scan-card">
              <div className="scan-line" />
            </div>
            <p className="loading-text">INITIALIZING AI INFERENCE...</p>
          </motion.div>
        ) : error ? (
          <motion.div 
            key="error"
            className="insights-error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ textAlign: 'center', marginTop: '100px' }}
          >
            <AlertCircle size={48} color="var(--accent-red)" style={{ marginBottom: '20px' }} />
            <h2 style={{ color: 'var(--text-primary)', marginBottom: '12px' }}>INSIGHTS OFFLINE</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>{error}</p>
            <button className="btn-regenerate" onClick={fetchInsights} style={{ margin: '0 auto' }}>
              <RefreshCw size={14} />
              Retry Connection
            </button>
          </motion.div>
        ) : (
          <motion.div 
            key="content"
            variants={containerVars}
            initial="hidden"
            animate="visible"
            className="briefing-content"
          >
            <motion.h1 variants={itemVars} className="briefing-headline">
              {briefing?.headline}
            </motion.h1>

            <motion.div variants={itemVars} className="briefing-analysis">
              {briefing?.analysis}
            </motion.div>

            <motion.div variants={itemVars} className="briefing-action">
              <Zap className="action-icon" size={24} />
              <div className="action-text">{briefing?.tip}</div>
            </motion.div>

            <motion.div variants={itemVars} className="insights-controls">
              <button className="btn-regenerate" onClick={fetchInsights}>
                <RefreshCw size={14} />
                Regenerate
              </button>
              <span className="refresh-timer">
                Next briefing in {formatTime(timeLeft)}
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="powered-badge">
        <Sparkles size={10} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
        Powered by Groq Llama 3.3
      </div>
    </div>
  );
}
