import React, { useState, useEffect } from 'react';
import SignUpForm from './components/SignUpForm.jsx';
import LoginForm from './components/LoginForm.jsx';
import DeviceSimulator from './components/DeviceSimulator.jsx';
import LockoutBanner from './components/LockoutBanner.jsx';
import { parseJsonResponse } from './utils/api.js';
import { detectCurrentDevice } from './utils/device.js';

export default function App() {
  const [detectedDevice] = useState(() => detectCurrentDevice());
  const [activeTab, setActiveTab] = useState('signup');
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [activeDevice, setActiveDevice] = useState(null);
  const [selectedDevice, setSelectedDevice] = useState(detectedDevice);
  const [remainingLockoutSecs, setRemainingLockoutSecs] = useState(0);
  const [logs, setLogs] = useState(['System ready. MERN Stack + Docker architecture loaded.']);

  // Pre-filled credentials from sign-up
  const [prefilledId, setPrefilledId] = useState('');
  const [prefilledPasscode, setPrefilledPasscode] = useState('');

  // Lockout countdown timer
  useEffect(() => {
    if (remainingLockoutSecs <= 0) return;
    const timer = setInterval(() => {
      setRemainingLockoutSecs((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          addLog('Lockout window elapsed. Account unlocked!', 'success');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [remainingLockoutSecs]);

  const addLog = (msg, type = 'info') => {
    const time = new Date().toLocaleTimeString();
    setLogs((prev) => [`[${time}] ${msg}`, ...prev.slice(0, 49)]);
  };

  const handleSignupSuccess = (identifier, passcode) => {
    setPrefilledId(identifier);
    setPrefilledPasscode(passcode);
    setActiveTab('login');
  };

  const handleLoginSuccess = (newToken, newUser, device) => {
    setToken(newToken);
    setUser(newUser);
    setActiveDevice(device.id);
  };

  const handleLockout = (seconds) => {
    setRemainingLockoutSecs(seconds);
  };

  const testProtectedAPI = async () => {
    if (!token) {
      alert('Please log in first.');
      return;
    }

    addLog('Testing protected GET /api/user/profile...', 'info');
    try {
      const res = await fetch('/api/user/profile', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await parseJsonResponse(res);

      if (res.status === 401 && data.code === 'DEVICE_SUPERSEDED') {
        addLog(`401 SESSION REVOKED: ${data.message}`, 'danger');
        alert(`SESSION TERMINATED!\n\n${data.message}`);
        setToken(null);
        setUser(null);
        setActiveDevice(null);
        return;
      }

      if (!res.ok) {
        addLog(`API error (${res.status}): ${data.message}`, 'danger');
        return;
      }

      addLog(`API Success! Verified active device: ${data.currentSession.deviceName}`, 'success');
      alert(`Valid Active Session!\nDevice: ${data.currentSession.deviceName}`);
    } catch (err) {
      addLog(`API error: ${err.message}`, 'danger');
    }
  };

  const handleEnrollFaceId = async () => {
    if (!token) {
      alert('Please log in first.');
      return;
    }

    addLog(`Enrolling Face ID biometric credential on ${selectedDevice.name}...`, 'info');
    try {
      const chalRes = await fetch('/api/auth/biometrics/register-challenge', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const chalData = await parseJsonResponse(chalRes);
      if (!chalRes.ok) throw new Error(chalData.message || 'Failed to get challenge');

      const credentialId = `faceid-${user.id}-${selectedDevice.id}`;
      const verifyRes = await fetch('/api/auth/biometrics/register-verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          challenge: chalData.challenge,
          credentialId,
          publicKey: `pub-${credentialId}`,
          deviceName: `${selectedDevice.name} Face ID`
        })
      });
      const verifyData = await parseJsonResponse(verifyRes);
      if (!verifyRes.ok) throw new Error(verifyData.message || 'Biometric enrollment failed');

      addLog(`Face ID enrolled (${verifyData.credentialId}). You can now log in with Face ID!`, 'success');
      alert('Face ID enrolled! You can now use "Login with Face ID" on the Login tab.');
    } catch (err) {
      addLog(`Face ID Enrollment Error: ${err.message}`, 'danger');
    }
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch {}
    }
    setToken(null);
    setUser(null);
    setActiveDevice(null);
    addLog('User logged out.', 'info');
  };

  return (
    <div className="app-container">
      <header className="header">
        <div className="logo">
          <div>
            <h1>MERN <span>SecureAuth</span></h1>
            <p className="subtitle">MongoDB • Express.js • React • Node.js • Docker</p>
          </div>
        </div>
        <span style={{ background: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa', padding: '4px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 600 }}>
          MERN + Docker Active
        </span>
      </header>

      <main className="grid">
        {/* Left Column: Form tabs */}
        <section className="card">
          <div className="tabs">
            <button
              className={`tab-btn ${activeTab === 'signup' ? 'active' : ''}`}
              onClick={() => setActiveTab('signup')}
            >
              1. Sign-Up
            </button>
            <button
              className={`tab-btn ${activeTab === 'login' ? 'active' : ''}`}
              onClick={() => setActiveTab('login')}
            >
              2. Login (Passcode & Face ID)
            </button>
            <button
              className={`tab-btn ${activeTab === 'session' ? 'active' : ''}`}
              onClick={() => setActiveTab('session')}
            >
              3. Active Session
            </button>
          </div>

          <LockoutBanner remainingSeconds={remainingLockoutSecs} />

          {activeTab === 'signup' && (
            <SignUpForm onSignupSuccess={handleSignupSuccess} onLog={addLog} />
          )}

          {activeTab === 'login' && (
            <LoginForm
              initialIdentifier={prefilledId}
              initialPasscode={prefilledPasscode}
              detectedDevice={detectedDevice}
              selectedDevice={selectedDevice}
              onDeviceChange={setSelectedDevice}
              onLoginSuccess={handleLoginSuccess}
              onLockout={handleLockout}
              onLog={addLog}
            />
          )}

          {activeTab === 'session' && (
            <div>
              {user ? (
                <div>
                  <div style={{ background: 'var(--bg-input)', padding: '16px', borderRadius: '8px', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '18px' }}>{user.surname}</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{user.identifier}</p>
                    <p style={{ color: '#10b981', fontSize: '12px', marginTop: '6px' }}>
                      ● Active on: {selectedDevice.name}
                    </p>
                  </div>
                  <div className="btn-group">
                    <button className="btn btn-outline" onClick={testProtectedAPI}>
                      Test Protected API
                    </button>
                    <button className="btn btn-secondary" onClick={handleEnrollFaceId}>
                      Enroll Face ID
                    </button>
                    <button className="btn btn-danger" onClick={handleLogout}>
                      Logout
                    </button>
                  </div>
                </div>
              ) : (
                <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
                  No active session on this device. Please log in first.
                </p>
              )}
            </div>
          )}
        </section>

        {/* Right Column: Multi-Device Sentinel & Log Stream */}
        <section className="card">
          <h3 style={{ marginBottom: '14px', fontSize: '16px' }}>Live Multi-Device Sentinel</h3>
          <DeviceSimulator
            activeDeviceId={activeDevice}
            detectedDevice={detectedDevice}
            selectedDevice={selectedDevice}
          />

          <div style={{ marginBottom: '16px', background: 'rgba(31, 41, 55, 0.4)', padding: '12px', borderRadius: '8px', fontSize: '12px', color: 'var(--text-muted)' }}>
            <p><strong>Device Rule:</strong> Only one device can hold an active session. Logging in from Device B immediately terminates Device A.</p>
            <p style={{ marginTop: '4px' }}><strong>Lockout Rule:</strong> 5 consecutive failed passcodes triggers an automatic 1-hour account lockout.</p>
          </div>

          <h4 style={{ fontSize: '13px', marginBottom: '8px' }}>Real-time Audit Log</h4>
          <div className="log-box">
            {logs.map((log, index) => (
              <div key={index} style={{ marginBottom: '4px' }}>{log}</div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
