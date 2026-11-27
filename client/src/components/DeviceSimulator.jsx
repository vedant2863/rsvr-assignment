import React from 'react';

export default function DeviceSimulator({ activeDeviceId }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
      <div style={{
        background: activeDeviceId === 'DEVICE_A' ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-input)',
        border: `1px solid ${activeDeviceId === 'DEVICE_A' ? '#10b981' : 'var(--border-color)'}`,
        padding: '14px',
        borderRadius: '8px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <div>
            <strong>Device A</strong>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>iPhone 15</p>
          </div>
        </div>
        <div style={{
          fontSize: '12px',
          fontWeight: 600,
          color: activeDeviceId === 'DEVICE_A' ? '#34d399' : '#9ca3af'
        }}>
          {activeDeviceId === 'DEVICE_A' ? '● ACTIVE SESSION' : 'Offline / Revoked'}
        </div>
      </div>

      <div style={{
        background: activeDeviceId === 'DEVICE_B' ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-input)',
        border: `1px solid ${activeDeviceId === 'DEVICE_B' ? '#10b981' : 'var(--border-color)'}`,
        padding: '14px',
        borderRadius: '8px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <div>
            <strong>Device B</strong>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>MacBook Chrome</p>
          </div>
        </div>
        <div style={{
          fontSize: '12px',
          fontWeight: 600,
          color: activeDeviceId === 'DEVICE_B' ? '#34d399' : '#9ca3af'
        }}>
          {activeDeviceId === 'DEVICE_B' ? '● ACTIVE SESSION' : 'Offline / Revoked'}
        </div>
      </div>
    </div>
  );
}
