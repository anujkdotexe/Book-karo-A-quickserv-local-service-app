import { useEffect, useState } from 'react';
import api from './api';
import { cached } from './cache';

const settingsAPI = {
  // Get all settings (Admin only)
  getAllSettings: async () => (await api.get('/settings')).data,

  // Get settings by category (Admin only)
  getSettingsByCategory: async (category) => (await api.get(`/settings/category/${category}`)).data,

  // Get public settings (accessible to all)
  // Read by several pages, so the result is shared through the request cache
  getPublicSettings: () => cached('public-settings', () => api.get('/public/settings').then((response) => response.data)),

  // Create new setting (Admin only)
  createSetting: async (settingData) => {
    const response = await api.post('/settings', settingData);
    return response.data;
  },

  // Update setting (Admin only)
  updateSetting: async (id, settingData) => {
    const response = await api.put(`/settings/${id}`, settingData);
    return response.data;
  },

  // Bulk update settings (Admin only)
  bulkUpdateSettings: async (updates) => {
    const response = await api.put('/settings/bulk', updates);
    return response.data;
  },

  // Delete setting (Admin only)
  deleteSetting: async (id) => {
    const response = await api.delete(`/settings/${id}`);
    return response.data;
  },

  // Initialize default settings (Admin only)
  initializeSettings: async () => {
    const response = await api.post('/settings/initialize', {});
    return response.data;
  }
};

const usePublicSettings = () => {
  const [settings, setSettings] = useState({});

  useEffect(() => {
    let active = true;
    settingsAPI.getPublicSettings()
      .then((data) => { if (active) setSettings(data || {}); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  return settings;
};

const DEFAULT_SERVICE_FEE = 99;

// Fee per booking, from the public setting pricing.service_fee
export const useServiceFee = () => {
  const fee = parseFloat(usePublicSettings()['pricing.service_fee']);
  return Number.isFinite(fee) && fee >= 0 ? fee : DEFAULT_SERVICE_FEE;
};

// Contact details set by an admin. Empty when unset or still the 555 placeholder.
export const useContactInfo = () => {
  const settings = usePublicSettings();
  const phone = settings['contact.phone'] || '';
  return {
    email: settings['contact.email'] || '',
    phone: /\(555\)/.test(phone) ? '' : phone,
  };
};

export default settingsAPI;
