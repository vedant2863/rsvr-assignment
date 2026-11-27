import React, { useState } from 'react';
import { parseJsonResponse } from '../utils/api.js';

export default function LoginForm({
  initialIdentifier,
  initialPasscode,
  detectedDevice,
  selectedDevice,
  onDeviceChange,
  onLoginSuccess,
  onLockout,
  onLog
}) {
  const [identifier, setIdentifier] = useState(initialIdentifier || '');
  const [passcode, setPasscode] = useState(initialPasscode || '');

  const handlePasscodeLogin = async (e) => {
    e.preventDefault();
    onLog(`Attempting login from ${selectedDevice.name} with 6-digit passcode...`, 'info');

    try {
      const res = await fetch('/api/auth/login/passcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier,
          passcode,
          deviceId: selectedDevice.id,
          deviceName: selectedDevice.name
        })
      });
      const data = await parseJsonResponse(res);

      if (res.status === 423) {
        onLog(`ACCOUNT BLOCKED FOR 1 HOUR: ${data.message}`, 'danger');
        onLockout(data.remainingSeconds || 3600);
        return;
      }

      if (!res.ok) {
        onLog(`Login failed (${res.status}): ${data.message}`, 'danger');
        if (data.attemptsRemaining !== undefined) {
          onLog(`Security Warning: ${data.attemptsRemaining} attempts left before 1-hour block!`, 'danger');
        }
        return;
      }

      onLog(`Login SUCCESS on ${selectedDevice.name}!`, 'success');
      if (data.previousSessionTerminated) {
        onLog(`SINGLE ACTIVE DEVICE ENFORCEMENT: Other device session terminated!`, 'danger');
      }

      onLoginSuccess(data.token, data.user, selectedDevice);
    } catch (err) {
      onLog(`Network error: ${err.message}`, 'danger');
    }
  };

  const handleFaceIdLogin = async () => {
    if (!identifier) {
      alert('Please enter your email or phone first.');
      return;
    }

    onLog(`Requesting Face ID challenge for: ${identifier}...`, 'info');
    try {
      const chalRes = await fetch('/api/auth/biometrics/login-challenge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier })
      });
      const chalData = await parseJsonResponse(chalRes);

      if (chalRes.status === 423) {
        onLockout(chalData.remainingSeconds || 3600);
        return;
      }
      if (!chalRes.ok) throw new Error(chalData.message);

      const cred = chalData.allowCredentials[0] || { id: 'faceid-mock' };
      onLog(`Face ID verified on device enclave. Signing challenge...`, 'info');

      const verifyRes = await fetch('/api/auth/biometrics/login-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challenge: chalData.challenge,
          credentialId: cred.id,
          signature: 'simulated-signature',
          deviceId: selectedDevice.id,
          deviceName: selectedDevice.name
        })
      });
      const verifyData = await parseJsonResponse(verifyRes);

      if (!verifyRes.ok) throw new Error(verifyData.message);

      onLog(`Face ID authentication SUCCESSFUL on ${selectedDevice.name}!`, 'success');
      onLoginSuccess(verifyData.token, verifyData.user, selectedDevice);
    } catch (err) {
      onLog(`Face ID Login Error: ${err.message}`, 'danger');
    }
  };

  return (
    <form onSubmit={handlePasscodeLogin}>
      <div className="form-group">
        <label>Email or Phone Number</label>
        <input
          type="text"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="alex@company.com"
          required
        />
      </div>

      <div className="form-group">
        <label>Detected Device</label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              type="radio"
              name="simDevice"
              value={detectedDevice.id}
              checked={selectedDevice.id === detectedDevice.id}
              onChange={() => onDeviceChange(detectedDevice)}
            />
            {detectedDevice.name} (Auto-detected)
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              type="radio"
              name="simDevice"
              value="SIMULATED_DEVICE_2"
              checked={selectedDevice.id === 'SIMULATED_DEVICE_2'}
              onChange={() => onDeviceChange({ id: 'SIMULATED_DEVICE_2', name: 'Simulated 2nd Device' })}
            />
            Simulated 2nd Device (for testing single-device revocation)
          </label>
        </div>
        <div className="hint">
          Device ID: <code>{selectedDevice.id.slice(0, 12)}</code> — opening another browser/incognito window also auto-detects a separate device.
        </div>
      </div>

      <div className="form-group">
        <label>6-Digit Passcode</label>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="password"
            maxLength={6}
            pattern="\d{6}"
            placeholder="••••••"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-outline"
            style={{ width: 'auto', whiteSpace: 'nowrap' }}
            onClick={() => setPasscode('999888')}
          >
            Wrong Code (Test 5 Fail)
          </button>
        </div>
      </div>

      <div className="btn-group">
        <button type="submit" className="btn btn-primary">Login with Passcode</button>
        <button type="button" className="btn btn-secondary" onClick={handleFaceIdLogin}>
          Login with Face ID
        </button>
      </div>
    </form>
  );
}
