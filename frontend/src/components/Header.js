import React from 'react';
import './Header.css';

function Header({ account }) {
  return (
    <header className="header">
      <div className="header-content">
        <h1>Munhim - Supply Chain Management DApp</h1>
        <p className="subtitle">Transparent & Tamper-Proof Supply Chain on Polygon</p>
        {account && (
          <div className="wallet-indicator">
            <span className="indicator-dot"></span>
            Connected
          </div>
        )}
      </div>
    </header>
  );
}

export default Header;

