import React from 'react';

function ConnectWallet({ onConnect }) {
  return (
    <div className="landing">
      <div className="hero-card">
        <p className="eyebrow">Polygon Amoy • Munhim</p>
        <h1>
          Track every product hop with a tamper-proof audit trail.
        </h1>
        <p className="hero-text">
          Seamlessly connect manufacturers, distributors, retailers, and customers
          in a single, transparent supply chain dashboard backed by smart contracts.
        </p>
        <div className="cta-group">
          <button className="btn btn-primary" onClick={onConnect}>
            Connect MetaMask
          </button>
        </div>

        <div className="hero-stats">
          <div>
            <p className="stat-label">Roles Secured</p>
            <p className="stat-value">4</p>
          </div>
          <div>
            <p className="stat-label">Live Statuses</p>
            <p className="stat-value">Manufactured → Sold</p>
          </div>
          <div>
            <p className="stat-label">Network</p>
            <p className="stat-value">Polygon Amoy</p>
          </div>
        </div>
      </div>

      <div className="feature-grid">
        <div className="feature-card">
          <h3>Role-aware Actions</h3>
          <p>Manufacturers register products while downstream actors only see the actions they’re authorized to perform.</p>
        </div>
        <div className="feature-card">
          <h3>Real-time Traceability</h3>
          <p>Every transfer is captured on-chain with timestamps, notes, and status transitions for full transparency.</p>
        </div>
        <div className="feature-card">
          <h3>Clean Ops Console</h3>
          <p>Once you connect, gain access to registration, transfers, and history without juggling multiple tools.</p>
        </div>
      </div>
    </div>
  );
}

export default ConnectWallet;

