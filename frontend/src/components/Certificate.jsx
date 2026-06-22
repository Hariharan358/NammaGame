import React from 'react';

export default function Certificate({ player, tournament, team }) {
  if (!player || !tournament) return null;

  const handlePrint = () => {
    // Open a new styled window for printing
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    
    const certificateHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Certificate - ${player.name}</title>
          <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700&family=Montserrat:wght@400;600;700&display=swap" rel="stylesheet">
          <style>
            body {
              margin: 0;
              padding: 0;
              background-color: #ffffff;
              font-family: 'Montserrat', sans-serif;
              display: flex;
              justify-content: center;
              align-items: center;
              height: 100vh;
            }
            .certificate-container {
              width: 750px;
              height: 520px;
              padding: 30px;
              border: 12px double #d97706; /* Golden border */
              background-color: #fcfbf7;
              box-sizing: border-box;
              text-align: center;
              position: relative;
              box-shadow: 0 4px 15px rgba(0,0,0,0.1);
            }
            .corner-deco {
              position: absolute;
              width: 40px;
              height: 40px;
              border: 3px solid #d97706;
            }
            .top-left { top: 15px; left: 15px; border-right: none; border-bottom: none; }
            .top-right { top: 15px; right: 15px; border-left: none; border-bottom: none; }
            .bottom-left { bottom: 15px; left: 15px; border-right: none; border-top: none; }
            .bottom-right { bottom: 15px; right: 15px; border-left: none; border-top: none; }
            
            .header {
              font-family: 'Cinzel', serif;
              color: #1e293b;
              font-size: 26px;
              margin-top: 15px;
              letter-spacing: 2px;
              text-transform: uppercase;
            }
            .subheader {
              color: #f59e0b;
              font-size: 13px;
              font-weight: 700;
              letter-spacing: 3px;
              text-transform: uppercase;
              margin-top: 5px;
            }
            .presented-to {
              font-size: 12px;
              color: #64748b;
              font-style: italic;
              margin-top: 25px;
            }
            .name {
              font-size: 32px;
              font-weight: 700;
              color: #b45309;
              margin-top: 10px;
              border-bottom: 2px solid #f59e0b;
              display: inline-block;
              padding-bottom: 5px;
              min-width: 300px;
            }
            .description {
              font-size: 14px;
              color: #334155;
              line-height: 1.6;
              margin: 20px auto 0 auto;
              max-width: 550px;
            }
            .highlight {
              font-weight: 700;
              color: #1e293b;
            }
            .meta-section {
              display: flex;
              justify-content: space-between;
              margin-top: 40px;
              padding: 0 40px;
            }
            .signature-box {
              width: 140px;
              text-align: center;
            }
            .signature-line {
              border-top: 1px solid #94a3b8;
              margin-top: 35px;
              font-size: 11px;
              color: #64748b;
              font-weight: 600;
              text-transform: uppercase;
            }
            .seal-box {
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
            }
            .gold-seal {
              width: 60px;
              height: 60px;
              background-color: #f59e0b;
              border-radius: 50%;
              border: 3px dashed #b45309;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 6px rgba(0,0,0,0.15);
            }
            .gold-seal span {
              color: white;
              font-weight: bold;
              font-size: 10px;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
          </style>
        </head>
        <body>
          <div class="certificate-container">
            <div class="corner-deco top-left"></div>
            <div class="corner-deco top-right"></div>
            <div class="corner-deco bottom-left"></div>
            <div class="corner-deco bottom-right"></div>

            <div class="header">Certificate of Victory</div>
            <div class="subheader">NammaOoruGame Rural Tournament</div>

            <div class="presented-to">This is proudly presented to</div>
            <div class="name">${player.name}</div>

            <div class="description">
              for securing the <span class="highlight">1st Position (Champion)</span> representing team 
              <span class="highlight">"${team?.name || 'Sher-e-Punjab'}"</span> in the tournament 
              <span class="highlight">"${tournament.name}"</span> (${tournament.sport}) 
              held at the local Gram Panchayat complex.
            </div>

            <div class="meta-section">
              <div class="signature-box">
                <div style="font-family: 'Cinzel', serif; font-size: 14px; color: #475569; font-style: italic;">Ramesh K.</div>
                <div class="signature-line">Tournament Org</div>
              </div>
              <div class="seal-box">
                <div class="gold-seal">
                  <span>WINNER</span>
                </div>
              </div>
              <div class="signature-box">
                <div style="font-family: 'Cinzel', serif; font-size: 14px; color: #475569; font-style: italic;">Panchayat Head</div>
                <div class="signature-line">Panchayat Head</div>
              </div>
            </div>
          </div>
          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
      </html>
    `;
    
    printWindow.document.write(certificateHtml);
    printWindow.document.close();
  };

  return (
    <div className="glass-panel border border-slate-700/60 rounded-2xl p-6 flex flex-col md:flex-row items-center gap-6 justify-between shadow-xl">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-amber-500/10 border-2 border-amber-500 rounded-full flex items-center justify-center text-amber-500 text-lg">
          🏆
        </div>
        <div>
          <h4 className="font-bold text-sm text-slate-100">{tournament.name} Certificate</h4>
          <p className="text-slate-400 text-xs mt-1">
            Congratulations on winning! Download your official Panchayat signed certificate.
          </p>
        </div>
      </div>
      <button
        onClick={handlePrint}
        className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2.5 px-5 rounded-xl transition-all duration-300 shadow-md hover:shadow-amber-500/15 text-xs flex items-center gap-2 whitespace-nowrap active:scale-95"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        Print Certificate
      </button>
    </div>
  );
}
