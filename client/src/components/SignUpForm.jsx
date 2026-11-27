import React, { useState } from 'react';
import { parseJsonResponse } from '../utils/api.js';

export default function SignUpForm({ onSignupSuccess, onLog }) {
  const [identifier, setIdentifier] = useState('');
  const [surname, setSurname] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('1995-05-15');
  const [passcode, setPasscode] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    onLog(`Submitting sign-up: ${identifier} (Surname: ${surname}, DOB: ${dateOfBirth})`, 'info');

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, surname, dateOfBirth, passcode })
      });
      const data = await parseJsonResponse(res);

      if (!res.ok) {
        onLog(`Sign-up failed (${res.status}): ${data.message}`, 'danger');
        alert(`Sign-up Error: ${data.message}`);
        return;
      }

      onLog(`Sign-up SUCCESS! User ID: ${data.user.userId}`, 'success');
      alert('Sign-up successful! You can now log in.');
      onSignupSuccess(identifier, passcode);
    } catch (err) {
      onLog(`Network error: ${err.message}`, 'danger');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-group">
        <label>Email or Phone Number</label>
        <input
          type="text"
          placeholder="alex@company.com or +15551234567"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          required
        />
        <div className="hint">Supports RFC 5322 emails or E.164 phone numbers.</div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Surname</label>
          <input
            type="text"
            placeholder="Smith"
            value={surname}
            onChange={(e) => setSurname(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label>Date of Birth (DOB)</label>
          <input
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            required
          />
          <div className="hint">Minimum age eligible: ≥ 13 years.</div>
        </div>
      </div>

      <div className="form-group">
        <label>6-Digit Passcode</label>
        <input
          type="password"
          maxLength={6}
          pattern="\d{6}"
          placeholder="••••••"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          required
        />
        <div className="hint">6 numeric digits. Scrypt-hashed with 32-byte salt.</div>
      </div>

      <button type="submit" className="btn btn-primary">Create Account</button>
    </form>
  );
}
