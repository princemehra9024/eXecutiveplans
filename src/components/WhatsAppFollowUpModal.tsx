import React, { useState } from 'react';
import { motion } from 'motion/react';
import { MessageCircle, Send, Copy, Check, X, Phone, Building, Sparkles } from 'lucide-react';
import { Lead } from '../types/lead';
import { generateWhatsAppUrl } from '../utils/leadCsv';

interface WhatsAppFollowUpModalProps {
  lead: Lead;
  onClose: () => void;
}

export default function WhatsAppFollowUpModal({ lead, onClose }: WhatsAppFollowUpModalProps) {
  const [template, setTemplate] = useState<'recall' | 'intro' | 'proposal'>('recall');
  const [copied, setCopied] = useState(false);

  const cleanPhone = lead.phone.replace(/[^0-9]/g, '');

  const formatTime = () => {
    if (!lead.recallDate) return undefined;
    const d = new Date(lead.recallDate);
    return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${d.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    })}`;
  };

  const getCustomMessage = () => {
    if (template === 'recall') {
      return `Hi ${lead.name}, this is from Executive Plans. I am following up on our scheduled re-call${
        lead.recallDate ? ` for ${formatTime()}` : ''
      } regarding your project. Is now a convenient time for a brief discussion?`;
    }
    if (template === 'intro') {
      return `Hi ${lead.name}, great connecting with you from Executive Plans! We build bespoke high-performance websites and digital applications for scaling brands. Would love to share our latest work.`;
    }
    return `Hi ${lead.name}, we have prepared the custom project roadmap and milestone estimate for ${
      lead.company || 'your brand'
    } at Executive Plans. When would you be free for a 10-minute walk-through?`;
  };

  const [messageText, setMessageText] = useState(getCustomMessage());

  const handleTemplateChange = (t: 'recall' | 'intro' | 'proposal') => {
    setTemplate(t);
    if (t === 'recall') {
      setMessageText(
        `Hi ${lead.name}, this is from Executive Plans. I am following up on our scheduled re-call${
          lead.recallDate ? ` for ${formatTime()}` : ''
        } regarding your project. Is now a convenient time for a brief discussion?`
      );
    } else if (t === 'intro') {
      setMessageText(
        `Hi ${lead.name}, great connecting with you from Executive Plans! We build bespoke high-performance websites and digital applications for scaling brands. Would love to share our latest work.`
      );
    } else {
      setMessageText(
        `Hi ${lead.name}, we have prepared the custom project roadmap and milestone estimate for ${
          lead.company || 'your brand'
        } at Executive Plans. When would you be free for a 10-minute walk-through?`
      );
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(messageText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendWhatsApp = () => {
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`;
    window.open(url, '_blank');
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[98] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg rounded-2xl p-6 bg-[#111111] border border-[#262626] text-[#F5F5F5] shadow-2xl"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold uppercase tracking-tight">WhatsApp Follow-Up</h3>
              <p className="font-body text-xs text-white/60">
                {lead.name} • {lead.phone}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/40 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Template Selector Chips */}
        <div className="mb-4">
          <label className="block text-[11px] font-mono uppercase tracking-wider text-white/60 mb-2">
            Select Message Purpose
          </label>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-mono">
            <button
              type="button"
              onClick={() => handleTemplateChange('recall')}
              className={`px-3 py-1.5 rounded-xl border transition-all ${
                template === 'recall'
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 font-bold'
                  : 'bg-white/5 border-white/10 text-white/70 hover:text-white'
              }`}
            >
              📞 Re-Call Follow-up
            </button>
            <button
              type="button"
              onClick={() => handleTemplateChange('intro')}
              className={`px-3 py-1.5 rounded-xl border transition-all ${
                template === 'intro'
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 font-bold'
                  : 'bg-white/5 border-white/10 text-white/70 hover:text-white'
              }`}
            >
              👋 Agency Intro
            </button>
            <button
              type="button"
              onClick={() => handleTemplateChange('proposal')}
              className={`px-3 py-1.5 rounded-xl border transition-all ${
                template === 'proposal'
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 font-bold'
                  : 'bg-white/5 border-white/10 text-white/70 hover:text-white'
              }`}
            >
              📊 Proposal Review
            </button>
          </div>
        </div>

        {/* Message Editor */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[11px] font-mono uppercase tracking-wider text-white/60">
              Message Preview & Edit
            </label>
            <button
              type="button"
              onClick={handleCopy}
              className="text-[11px] font-mono flex items-center gap-1 text-white/60 hover:text-white"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <textarea
            rows={4}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 text-xs font-body text-white placeholder-white/30 outline-none focus:border-emerald-500 resize-none leading-relaxed"
          />
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 font-body text-xs font-bold uppercase tracking-wider"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSendWhatsApp}
            className="flex-1 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-body text-xs font-bold uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 hover:scale-[1.02] transition-transform"
          >
            <Send className="w-4 h-4" />
            <span>Open in WhatsApp</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}

