import { describe, expect, it } from 'vitest';
import { adminEntryRoute } from './admin-entry';

describe('Administration landing page', () => {
  it('sends the restaurant manager to the restaurant dashboard, not /home', () => {
    expect(adminEntryRoute({ loading: false, isSessionVerified: true, userType: 'RESTAURANT' })).toBe('/admin/store/dashboard');
  });
  it('keeps /home for the super admin', () => {
    expect(adminEntryRoute({ loading: false, isSessionVerified: true, userType: 'ADMIN' })).toBe('/home');
  });
  it('does not redirect while verification is pending', () => {
    expect(adminEntryRoute({ loading: true, isSessionVerified: false, userType: 'RESTAURANT' })).toBeNull();
  });
  it('rejects an unverified cached role', () => {
    expect(adminEntryRoute({ loading: false, isSessionVerified: false, userType: 'ADMIN' })).toBe('/authentication/login');
  });
  it('sends vendors to their own dashboard', () => {
    expect(adminEntryRoute({ loading: false, isSessionVerified: true, userType: 'VENDOR' })).toBe('/admin/vendor/dashboard');
  });
  it('rejects an unknown role', () => {
    expect(adminEntryRoute({ loading: false, isSessionVerified: true, userType: 'customer' })).toBe('/authentication/login');
  });
});