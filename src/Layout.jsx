import React from 'react';

export default function Layout({ children, currentPageName }) {
  return (
    <div className="min-h-screen w-full bg-slate-950">
      <style>{`
        /* Force fullscreen dark theme */
        html, body, #root, #app {
          margin: 0;
          padding: 0;
          min-height: 100vh;
          height: 100%;
          width: 100%;
          background: #020617 !important;
          overflow-x: hidden;
        }

        /* Remove any white backgrounds globally */
        * {
          scrollbar-width: thin;
          scrollbar-color: rgba(0, 245, 255, 0.3) rgba(15, 23, 42, 0.5);
        }

        *::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }

        *::-webkit-scrollbar-track {
          background: rgba(15, 23, 42, 0.5);
        }

        *::-webkit-scrollbar-thumb {
          background: rgba(0, 245, 255, 0.3);
          border-radius: 4px;
        }

        *::-webkit-scrollbar-thumb:hover {
          background: rgba(0, 245, 255, 0.5);
        }

        /* Prevent any white flashes */
        body::before {
          content: '';
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: #020617;
          z-index: -1;
        }

        /* Typography */
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          color: #e2e8f0;
        }

        /* Selection */
        ::selection {
          background: rgba(0, 245, 255, 0.3);
          color: white;
        }

        /* Animations */
        @keyframes pulse-glow {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }

        @keyframes scan-line {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(1000%); }
        }

        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }

        /* Disable white background on autofill */
        input:-webkit-autofill,
        input:-webkit-autofill:hover,
        input:-webkit-autofill:focus,
        input:-webkit-autofill:active {
          -webkit-box-shadow: 0 0 0 30px #1e293b inset !important;
          -webkit-text-fill-color: #e2e8f0 !important;
        }
      `}</style>
      {children}
    </div>
  );
}