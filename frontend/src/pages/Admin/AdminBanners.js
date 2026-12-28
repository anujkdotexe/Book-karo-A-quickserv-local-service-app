import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useModal } from '../../components/Modal/Modal';
import { BANNER_POSITIONS } from '../../components/SiteContent/SiteContent';
import './AdminBanners.css';
import { LinkIcon, PlusIcon, XIcon } from 'lucide-react';

const AdminBanners = () => {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [loadError, setLoadError] = useState('');
  const modal = useModal();
  const [formData, setFormData] = useState({
    title: '',
    imageUrl: '',
    linkUrl: '',
    target: '_self',
    position: 'HOME_TOP',
    displayOrder: 1,
    startsAt: '',
    endsAt: '',
    isActive: true
  });

  useEffect(() => {
    fetchBanners();
  }, []);

  const fetchBanners = async () => {
    try {
      const response = await api.get('/admin/content/banners');
      setBanners(response.data.data || []);
      setLoadError('');
      setLoading(false);
    } catch (error) {
      setLoadError(error.response?.data?.message || 'Failed to load ads.');
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const validateBannerForm = () => {
    const errors = {};
    
    // URL validation
    if (formData.imageUrl && formData.imageUrl.trim()) {
      try {
        new URL(formData.imageUrl);
      } catch {
        errors.imageUrl = 'Please enter a valid URL';
      }
    } else {
      errors.imageUrl = 'Image URL is required';
    }
    
    if (formData.linkUrl && formData.linkUrl.trim()) {
      try {
        new URL(formData.linkUrl);
      } catch {
        errors.linkUrl = 'Please enter a valid URL';
      }
    }
    
    // Date range validation
    if (formData.startsAt && formData.endsAt) {
      const start = new Date(formData.startsAt);
      const end = new Date(formData.endsAt);
      if (end < start) {
        errors.endsAt = 'End date must be after start date';
      }
    }
    
    // Title validation
    if (!formData.title || formData.title.trim() === '') {
      errors.title = 'Title is required';
    }
    
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate form
    const validationErrors = validateBannerForm();
    if (Object.keys(validationErrors).length > 0) {
      modal.error(Object.values(validationErrors).join(', '));
      return;
    }
    
    const payload = {
      ...formData,
      startsAt: formData.startsAt || null,
      endsAt: formData.endsAt || null
    };

    try {
      if (editingBanner) {
        await api.put(
          `/admin/content/banners/${editingBanner.id}`,
          payload
        );
      } else {
        await api.post('/admin/content/banners', payload);
      }
      fetchBanners();
      closeModal();
    } catch (error) {
      modal.error(error.response?.data?.message || 'Failed to save banner');
    }
  };

  const handleEdit = (banner) => {
    setEditingBanner(banner);
    setFormData({
      title: banner.title,
      imageUrl: banner.imageUrl,
      linkUrl: banner.linkUrl || '',
      target: banner.target === '_blank' ? '_blank' : '_self',
      position: banner.position || 'HOME_TOP',
      displayOrder: banner.displayOrder,
      startsAt: banner.startsAt ? banner.startsAt.substring(0, 16) : '',
      endsAt: banner.endsAt ? banner.endsAt.substring(0, 16) : '',
      isActive: banner.isActive
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    modal.confirm('Are you sure you want to delete this ad?', {
      title: 'Delete Ad',
      confirmText: 'Delete',
      onConfirm: async () => {
        try {
        await api.delete(`/admin/content/banners/${id}`);
        fetchBanners();
        } catch (error) {
          modal.error('Failed to delete ad');
        }
      }
    });
  };

  const handleToggleStatus = async (id) => {
    try {
      await api.put(`/admin/content/banners/${id}/toggle`, {});
      fetchBanners();
    } catch (error) {
      modal.error('Failed to toggle banner status');
    }
  };

  const openModal = () => {
    setEditingBanner(null);
    setFormData({
      title: '',
      imageUrl: '',
      linkUrl: '',
      target: '_self',
      position: 'HOME_TOP',
      displayOrder: 1,
      startsAt: '',
      endsAt: '',
      isActive: true
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingBanner(null);
  };

  if (loading) {
    return <div className="loading">Loading banners...</div>;
  }

  return (
    <div className="admin-banners">
      <div className="banners-header">
        <h1>Ads Management</h1>
        <button className="btn-primary" onClick={openModal}>
          <PlusIcon size={16} /> Create Ad
        </button>
      </div>

      {loadError && (
        <div className="error-message" role="alert">
          {loadError} <button type="button" onClick={fetchBanners}>Retry</button>
        </div>
      )}

      <div className="banners-grid">
        {banners.length === 0 ? (
          <div className="no-banners">No ads found</div>
        ) : (
          banners.map((banner) => (
            <div key={banner.id} className="banner-card">
              <div className="banner-image">
                {banner.imageUrl ? (
                  <img 
                    src={banner.imageUrl} 
                    alt={banner.title}
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.parentElement.innerHTML = '<div class="no-image">Image Failed to Load</div>';
                    }}
                  />
                ) : (
                  <div className="no-image">No Image</div>
                )}
              </div>
              <div className="banner-content">
                <div className="banner-title">{banner.title}</div>
                <div className="banner-meta">
                  <span className={`status-badge ${banner.isActive ? 'active' : 'inactive'}`}>
                    {banner.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="banner-stats">
                  <div className="stat">
                    <span className="stat-label">Position:</span>
                    <span className="stat-value">
                      {BANNER_POSITIONS.find(({ value }) => value === banner.position)?.label || 'Home - top'}
                    </span>
                  </div>
                  <div className="stat">
                    <span className="stat-label">Display Order:</span>
                    <span className="stat-value">{banner.displayOrder}</span>
                  </div>
                </div>
                {banner.linkUrl && (
                  <div className="banner-link">
                    <LinkIcon size={16} /> <a href={banner.linkUrl} target="_blank" rel="noopener noreferrer">
                      {banner.linkUrl}
                    </a>
                  </div>
                )}
                <div className="banner-dates">
                  {banner.startsAt && (
                    <div>Start: {new Date(banner.startsAt).toLocaleDateString()}</div>
                  )}
                  {banner.endsAt && (
                    <div>End: {new Date(banner.endsAt).toLocaleDateString()}</div>
                  )}
                </div>
              </div>
              <div className="banner-actions">
                <button className="btn-edit" onClick={() => handleEdit(banner)}>
                  Edit
                </button>
                <button
                  className={`btn-toggle ${banner.isActive ? 'deactivate' : 'activate'}`}
                  onClick={() => handleToggleStatus(banner.id)}
                >
                  {banner.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button className="btn-delete" onClick={() => handleDelete(banner.id)}>
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingBanner ? 'Edit Ad' : 'Create Ad'}</h2>
              <button className="close-btn" onClick={closeModal} aria-label="Close"><XIcon size={20} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Title *</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  required
                  placeholder="Enter banner title"
                />
              </div>

              <div className="form-group">
                <label>Image URL *</label>
                <input
                  type="url"
                  name="imageUrl"
                  value={formData.imageUrl}
                  onChange={handleInputChange}
                  required
                  placeholder="https://example.com/banner.jpg"
                />
                {formData.imageUrl && (
                  <div className="image-preview">
                    <img src={formData.imageUrl} alt="Preview" />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Link URL</label>
                <input
                  type="url"
                  name="linkUrl"
                  value={formData.linkUrl}
                  onChange={handleInputChange}
                  placeholder="https://example.com/target-page"
                />
              </div>

              <div className="form-group">
                <label>Position *</label>
                <select name="position" value={formData.position} onChange={handleInputChange} required>
                  {BANNER_POSITIONS.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Open Link In</label>
                  <select name="target" value={formData.target} onChange={handleInputChange}>
                    <option value="_self">Same tab</option>
                    <option value="_blank">New tab</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Display Order *</label>
                  <input
                    type="number"
                    name="displayOrder"
                    value={formData.displayOrder}
                    onChange={handleInputChange}
                    required
                    min="1"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Start Date</label>
                  <input
                    type="datetime-local"
                    name="startsAt"
                    value={formData.startsAt}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="form-group">
                  <label>End Date</label>
                  <input
                    type="datetime-local"
                    name="endsAt"
                    value={formData.endsAt}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="form-group checkbox-group">
                <label>
                  <input
                    type="checkbox"
                    name="isActive"
                    checked={formData.isActive}
                    onChange={handleInputChange}
                  />
                  Active
                </label>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingBanner ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBanners;
