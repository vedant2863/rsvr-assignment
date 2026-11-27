import React from 'react';

export default function DeviceSimulator({ activeDeviceId, detectedDevice, selectedDevice }) {
  const isCurrentActive = activeDeviceId && activeDeviceId === detectedDevice?.id;
  const isSecondActive = activeDeviceId && activeDeviceId === 'SIMULATED_DEVICE_2';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
      <div style={{
        background: isCurrentActive ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-input)',
        border: `1px solid ${isCurrentActive ? '#10b981' : 'var(--border-color)'}`,
        padding: '14px',
        borderRadius: '8px'
      }}>
        <div style={{ marginBottom: '6px' }}>
          <strong>This Device (Auto)</strong>
          <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            {detectedDevice?.name || 'Detecting...'}
          </p>
        </div>
        <div style={{
          fontSize: '12px',
          fontWeight: 600,
          color: isCurrentActive ? '#34d399' : '#9ca3af'
        }}>
          {isCurrentActive ? 'ACTIVE SESSION' : 'Offline / Revoked'}
        </div>
      </div>

      <div style={{
        background: isSecondActive ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-input)',
        border: `1px solid ${isSecondActive ? '#10b981' : 'var(--border-color)'}`,
        padding: '14px',
        borderRadius: '8px'
      }}>
        <div style={{ marginBottom: '6px' }}>
          <strong>2nd Device</strong>
          <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            {selectedDevice?.id === 'SIMULATED_DEVICE_2' ? selectedDevice.name : 'Simulated / Other Browser'}
          </p>
        </div>
        <div style={{
          fontSize: '12px',
          fontWeight: 600,
          color: isSecondActive ? '#34d399' : '#9ca3af'
        }}>
          {isSecondActive ? 'ACTIVE SESSION' : 'Offline / Revoked'}
        </div>
      </div>
    </div>
  );
}
