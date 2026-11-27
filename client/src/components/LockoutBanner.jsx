import React from 'react';

export default function LockoutBanner({ remainingSeconds }) {
  if (!remainingSeconds || remainingSeconds <= 0) return null;

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const timeFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="alert alert-danger">
      <div>
        <strong>Account Temporarily Locked (1-Hour Policy)!</strong>
        <p style={{ fontSize: '12px' }}>Blocked after 5 consecutive incorrect attempts.</p>
        <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 'bold', marginTop: '4px' }}>
          Time Remaining: {timeFormatted}
        </div>
      </div>
    </div>
  );
}
