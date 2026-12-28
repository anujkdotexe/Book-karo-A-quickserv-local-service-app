import React, { useState, useEffect } from 'react';
import settingsAPI from '../../services/settingsAPI';
import './FunctionalityManagement.css';
import { CircleCheckIcon, CircleXIcon, DollarSignIcon, InfoIcon, PhoneIcon, RotateCcwIcon, SaveIcon } from 'lucide-react';

const FunctionalityManagement = () => {
  const [settings, setSettings] = useState({
    contactEmail: '',
    contactPhone: '',
    serviceFee: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [settingsData, setSettingsData] = useState([]);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const allSettings = await settingsAPI.getAllSettings();
      setSettingsData(allSettings);

      // Map settings to state
      const emailSetting = allSettings.find(s => s.settingKey === 'contact.email');
      const phoneSetting = allSettings.find(s => s.settingKey === 'contact.phone');
      const feeSetting = allSettings.find(s => s.settingKey === 'pricing.service_fee');

      setSettings({
        contactEmail: emailSetting?.settingValue || '',
        contactPhone: phoneSetting?.settingValue || '',
        serviceFee: feeSetting?.settingValue || '99'
      });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to load settings' });
      
      // If settings don't exist, try to initialize them
      if (error.response?.status === 404 || settingsData.length === 0) {
        try {
          await settingsAPI.initializeSettings();
          fetchSettings();
        } catch (initError) {
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      // Prepare updates
      const updates = {
        'contact.email': settings.contactEmail,
        'contact.phone': settings.contactPhone,
        'pricing.service_fee': settings.serviceFee
      };

      // Bulk update settings
      await settingsAPI.bulkUpdateSettings(updates);

      setMessage({ type: 'success', text: 'Settings updated successfully!' });
      
      // Refresh settings to ensure we have latest data
      setTimeout(() => {
        fetchSettings();
      }, 1000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to update settings. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    fetchSettings();
    setMessage({ type: '', text: '' });
  };

  if (loading) {
    return (
      <div className="functionality-management">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="functionality-management">
      <div className="functionality-header">
        <h1>Functionality Management</h1>
        <p>Configure system-wide settings for contact information and pricing</p>
      </div>

      {message.text && (
        <div className={`message-banner ${message.type}`}>
          {message.type === 'success' ? <CircleCheckIcon size={20} /> : <CircleXIcon size={20} />}
          <span>{message.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="functionality-form">
        {/* Contact Information Section */}
        <div className="settings-section">
          <div className="section-header">
            <PhoneIcon size={24} />
            <h2>Contact Information</h2>
          </div>
          <p className="section-description">
            Configure the contact details displayed in the footer and contact pages
          </p>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="contactEmail">
                Support Email
                <span className="required">*</span>
              </label>
              <input
                type="email"
                id="contactEmail"
                name="contactEmail"
                value={settings.contactEmail}
                onChange={handleInputChange}
                placeholder="support@bookkaro.com"
                required
              />
              <small>Primary email address for customer support</small>
            </div>

            <div className="form-group">
              <label htmlFor="contactPhone">
                Support Phone
                <span className="required">*</span>
              </label>
              <input
                type="tel"
                id="contactPhone"
                name="contactPhone"
                value={settings.contactPhone}
                onChange={handleInputChange}
                placeholder="+1 (555) 123-4567"
                required
              />
              <small>Primary phone number for customer support</small>
            </div>
          </div>
        </div>

        {/* Pricing Section */}
        <div className="settings-section">
          <div className="section-header">
            <DollarSignIcon size={24} />
            <h2>Pricing Configuration</h2>
          </div>
          <p className="section-description">
            Configure platform fees and pricing structure
          </p>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="serviceFee">
                Service Fee (₹)
                <span className="required">*</span>
              </label>
              <input
                type="number"
                id="serviceFee"
                name="serviceFee"
                value={settings.serviceFee}
                onChange={handleInputChange}
                placeholder="99"
                min="0"
                step="1"
                required
              />
              <small>Platform service fee charged per booking (in rupees)</small>
            </div>

            <div className="fee-preview">
              <h3>Fee Preview</h3>
              <div className="preview-content">
                <div className="preview-row">
                  <span>Service Amount:</span>
                  <span>₹500</span>
                </div>
                <div className="preview-row fee">
                  <span>Service Fee:</span>
                  <span>₹{Number(settings.serviceFee) || 0}</span>
                </div>
                <div className="preview-row total">
                  <span>Total Amount:</span>
                  <span>₹{500 + (Number(settings.serviceFee) || 0)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="form-actions">
          <button 
            type="button" 
            className="btn btn-secondary"
            onClick={handleReset}
            disabled={saving}
          >
            <RotateCcwIcon size={20} />
            Reset Changes
          </button>
          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={saving}
          >
            {saving ? (
              <>
                <div className="spinner-small"></div>
                Saving...
              </>
            ) : (
              <>
                <SaveIcon size={20} />
                Save Changes
              </>
            )}
          </button>
        </div>
      </form>

      {/* Info Panel */}
      <div className="info-panel">
        <h3>
          <InfoIcon size={20} />
          Important Information
        </h3>
        <ul>
          <li>Changes to contact information will be reflected across the entire platform including footer and contact pages</li>
          <li>Service fee changes will apply to all new bookings immediately</li>
          <li>Existing bookings will retain their original service fee</li>
          <li>All changes are logged in the audit trail for security purposes</li>
        </ul>
      </div>
    </div>
  );
};

export default FunctionalityManagement;
