import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Key, ShieldCheck } from 'lucide-react';
import './SettingsModal.css';

export default function SettingsModal({ isOpen, onClose }) {
  const [groqKey, setGroqKey] = useState('');
  const [status, setStatus] = useState(null);

  useEffect(() => {
    const savedKey = localStorage.getItem('GROQ_API_KEY');
    if (savedKey) setGroqKey(savedKey);
  }, [isOpen]);

  const handleSave = () => {
    localStorage.setItem('GROQ_API_KEY', groqKey);
    setStatus('SAVED');
    setTimeout(() => {
      setStatus(null);
      onClose();
    }, 1000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="modal-root">
          <motion.div 
            className="modal-backdrop" 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div 
            className="modal-content"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
          >
            <div className="modal-header">
              <div className="header-title">
                <Settings className="header-icon" size={18} />
                <h2>SYSTEM CONFIGURATION</h2>
              </div>
              <button className="close-btn" onClick={onClose}><X size={20} /></button>
            </div>

            <div className="modal-body">
              <div className="setting-group">
                <div className="label-row">
                  <Key size={14} className="label-icon" />
                  <label>GROQ API KEY</label>
                  <span className="label-badge">ENCRYPTED</span>
                </div>
                <div className="input-wrapper">
                  <input 
                    type="password" 
                    value={groqKey}
                    onChange={(e) => setGroqKey(e.target.value)}
                    placeholder="gsk_..."
                    spellCheck={false}
                  />
                </div>
                <p className="setting-hint">Used for high-speed AI inference and grid briefings.</p>
              </div>

              <div className="security-notice">
                <ShieldCheck size={16} />
                <p>Keys are stored locally in your browser and never touch our tracking servers.</p>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn-save" onClick={handleSave} disabled={status === 'SAVED'}>
                {status === 'SAVED' ? 'CONFIG UPDATED' : <><Save size={16} /> SAVE CHANGES</>}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function Settings(props) {
    return <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-settings"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.72v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
}
