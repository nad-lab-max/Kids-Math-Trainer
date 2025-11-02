export type DeviceProfile = 'phone' | 'tablet' | 'desktop' | 'compact-desktop';

export function getDeviceProfile(): DeviceProfile {
  const coarse = typeof window !== 'undefined' && matchMedia('(pointer:coarse)').matches;
  const wide = typeof window !== 'undefined' && matchMedia('(min-width: 900px)').matches;
  const tall = typeof window !== 'undefined' && matchMedia('(min-height: 700px)').matches;
  if (coarse) return wide ? 'tablet' : 'phone';
  return (wide && tall) ? 'desktop' : 'compact-desktop';
}