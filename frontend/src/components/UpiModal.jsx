import React, { useState } from 'react';

export default function UpiModal({ isOpen, onClose, tournament, onPaymentSuccess }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [txnId, setTxnId] = useState('');
  const [step, setStep] = useState(1); // 1 = QR Display, 2 = Processing, 3 = Success

  if (!isOpen || !tournament) return null;

  const handleSimulate = () => {
    setIsProcessing(true);
    setStep(2);
    
    // Simulate transaction processing delays
    setTimeout(() => {
      const generatedTxn = 'TXN-' + Math.floor(100000 + Math.random() * 900000) + '-' + Date.now().toString().slice(-4);
      setTxnId(generatedTxn);
      setIsProcessing(false);
      setStep(3);
      
      // Auto success callback after brief complete visual
      setTimeout(() => {
        onPaymentSuccess(generatedTxn);
        // Reset state
        setStep(1);
      }, 1500);
    }, 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="glass-panel w-full max-w-md rounded-2xl border border-slate-700/60 overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/60 flex justify-between items-center">
          <h3 className="font-bold text-lg text-slate-100 flex items-center gap-2">
            <span className="text-amber-500 font-mono">⚡</span> UPI Secure Payment
          </h3>
          {step === 1 && (
            <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
              ✕
            </button>
          )}
        </div>

        {/* Content */}
        <div className="p-6">
          {step === 1 && (
            <div className="flex flex-col items-center text-center">
              <p className="text-slate-400 text-sm mb-1">Registering for</p>
              <h4 className="font-bold text-slate-200 text-base mb-4">{tournament.name}</h4>
              
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 mb-4 flex flex-col items-center w-full max-w-[240px]">
                <div className="bg-white p-3 rounded-lg shadow-inner mb-2 relative">
                  {/* SVG Mock QR Code */}
                  <svg className="w-40 h-40" viewBox="0 0 100 100">
                    <rect width="100" height="100" fill="white" />
                    {/* Corners */}
                    <rect x="5" y="5" width="25" height="25" fill="#0f172a" />
                    <rect x="10" y="10" width="15" height="15" fill="white" />
                    <rect x="12" y="12" width="11" height="11" fill="#0f172a" />
                    
                    <rect x="70" y="5" width="25" height="25" fill="#0f172a" />
                    <rect x="75" y="10" width="15" height="15" fill="white" />
                    <rect x="77" y="12" width="11" height="11" fill="#0f172a" />
                    
                    <rect x="5" y="70" width="25" height="25" fill="#0f172a" />
                    <rect x="10" y="75" width="15" height="15" fill="white" />
                    <rect x="12" y="77" width="11" height="11" fill="#0f172a" />
                    
                    {/* Center details */}
                    <rect x="42" y="42" width="16" height="16" fill="#f59e0b" rx="2" />
                    <circle cx="50" cy="50" r="4" fill="white" />
                    
                    {/* Random patterns */}
                    <rect x="40" y="10" width="10" height="5" fill="#0f172a" />
                    <rect x="55" y="15" width="5" height="10" fill="#0f172a" />
                    <rect x="10" y="40" width="15" height="5" fill="#0f172a" />
                    <rect x="20" y="50" width="5" height="15" fill="#0f172a" />
                    
                    <rect x="40" y="70" width="5" height="15" fill="#0f172a" />
                    <rect x="55" y="80" width="15" height="5" fill="#0f172a" />
                    <rect x="80" y="40" width="15" height="5" fill="#0f172a" />
                    <rect x="75" y="50" width="5" height="15" fill="#0f172a" />
                  </svg>
                  <div className="absolute inset-0 bg-gradient-to-t from-transparent to-amber-500/10 opacity-30 animate-pulse pointer-events-none rounded-lg" />
                </div>
                
                <span className="text-[10px] font-mono tracking-widest text-slate-500 uppercase">nammaoorugame@upi</span>
              </div>

              <div className="w-full bg-slate-900/50 rounded-xl p-3 border border-slate-800 mb-6 flex justify-between items-center">
                <span className="text-xs text-slate-400">Total Entry Fee:</span>
                <span className="text-lg font-mono font-extrabold text-amber-400">₹{tournament.registrationFee}</span>
              </div>

              <button
                onClick={handleSimulate}
                className="w-full bg-gradient-gold hover:opacity-95 text-slate-950 font-bold py-3 px-4 rounded-xl transition-all duration-300 shadow-lg hover:shadow-amber-500/20 active:scale-95 text-sm"
              >
                Simulate Payment Check
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="relative w-16 h-16 mb-6">
                <div className="absolute inset-0 border-4 border-amber-500/20 rounded-full" />
                <div className="absolute inset-0 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
              </div>
              <h4 className="font-bold text-slate-200 text-base mb-1">Verifying Transaction</h4>
              <p className="text-slate-400 text-xs text-center px-6">
                Polling UPI gateway for payment status. Please do not close this modal or refresh the page...
              </p>
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col items-center justify-center py-8 text-center animate-in fade-in duration-300">
              <div className="w-16 h-16 bg-emerald-500/10 border-2 border-emerald-500 rounded-full flex items-center justify-center mb-6">
                <svg className="w-8 h-8 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h4 className="font-bold text-emerald-400 text-lg mb-1">Payment Successful</h4>
              <p className="text-slate-300 text-xs mb-4">Registration Completed!</p>
              
              <div className="bg-slate-900/40 border border-slate-800/80 px-4 py-2 rounded-lg font-mono text-[10px] text-slate-400 select-all">
                TXN ID: {txnId}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
