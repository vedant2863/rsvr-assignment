import React, { useState } from 'react';

export default function LoginForm({
  initialIdentifier,
  initialPasscode,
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
      const data = await res.json();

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
      const chalData = await chalRes.json();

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
      const verifyData = await verifyRes.json();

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
        <label>Active Simulated Device</label>
        <div style={{ display: 'flex', gap: '10px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              type="radio"
              name="simDevice"
              value="DEVICE_A"
              checked={selectedDevice.id === 'DEVICE_A'}
              onChange={() => onDeviceChange({ id: 'DEVICE_A', name: 'iPhone 15 (Device A)' })}
            />
            Device A (iPhone 15)
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              type="radio"
              name="simDevice"
              value="DEVICE_B"
              checked={selectedDevice.id === 'DEVICE_B'}
              onChange={() => onDeviceChange({ id: 'DEVICE_B', name: 'MacBook Chrome (Device B)' })}
            />
            Device B (MacBook Chrome)
          </label>
        </div>
        <div className="hint">Switch device to test Single Active Device revocation!</div>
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
