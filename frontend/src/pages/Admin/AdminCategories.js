import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useModal } from '../../components/Modal/Modal';
import './AdminFAQs.css';
import { PlusIcon, XIcon } from 'lucide-react';

const EMPTY_FORM = { name: '', description: '', isActive: true };

const slugify = (name) =>
  name.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');

// The update endpoint replaces the whole row, so unchanged fields (slug, parent) are sent back too.
const toPayload = (category, changes) => ({
  name: category.name,
  slug: category.slug,
  description: category.description,
  parent: category.parent ? { id: category.parent.id } : null,
  isActive: category.isActive,
  ...changes,
});

const AdminCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const modal = useModal();

  const fetchCategories = async () => {
    try {
      const response = await api.get('/admin/categories');
      setCategories([...(response.data.data || [])].sort((a, b) => a.name.localeCompare(b.name)));
      setLoadError('');
    } catch (error) {
      setLoadError(error.response?.data?.message || 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const openModal = (category = null) => {
    setEditing(category);
    setFormData(category
      ? { name: category.name, description: category.description || '', isActive: category.isActive }
      : EMPTY_FORM);
    setShowModal(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const name = formData.name.trim();
    if (!slugify(name)) {
      modal.error('Enter a name with at least one letter or number.');
      return;
    }
    if (categories.some((c) => c.id !== editing?.id && c.name.toLowerCase() === name.toLowerCase())) {
      modal.error('A category with this name already exists.');
      return;
    }

    const fields = { name, description: formData.description.trim(), isActive: formData.isActive };
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/admin/categories/${editing.id}`, toPayload(editing, fields));
      } else {
        await api.post('/admin/categories', { ...fields, slug: slugify(name) });
      }
      setShowModal(false);
      fetchCategories();
    } catch (error) {
      modal.error(error.response?.data?.message || 'Failed to save the category.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (category) => {
    try {
      await api.put(`/admin/categories/${category.id}`, toPayload(category, { isActive: !category.isActive }));
      fetchCategories();
    } catch (error) {
      modal.error(error.response?.data?.message || 'Failed to change the category.');
    }
  };

  if (loading) {
    return <div className="admin-faqs">Loading categories...</div>;
  }

  return (
    <div className="admin-faqs">
      <div className="faqs-header">
        <h1>Service Categories</h1>
        <button className="btn-primary" onClick={() => openModal()}>
          <PlusIcon size={16} /> Add Category
        </button>
      </div>

      {loadError && (
        <div className="error-message" role="alert">
          {loadError} <button type="button" onClick={fetchCategories}>Retry</button>
        </div>
      )}

      <div className="faqs-content">
        {categories.length === 0 && !loadError ? (
          <div className="no-faqs">No categories yet. Vendors need one before they can add a service.</div>
        ) : (
          <div className="faq-list">
            {categories.map((category) => (
              <div key={category.id} className={`faq-item ${!category.isActive ? 'inactive' : ''}`}>
                <div className="faq-header-row">
                  <div className="faq-question">{category.name}</div>
                  <span className={`status-badge ${category.isActive ? 'active' : 'inactive'}`}>
                    {category.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                {category.description && <div className="faq-answer">{category.description}</div>}
                <div className="faq-actions">
                  <button className="btn-edit" onClick={() => openModal(category)}>
                    Edit
                  </button>
                  <button
                    className={`btn-toggle ${category.isActive ? 'deactivate' : 'activate'}`}
                    onClick={() => toggleActive(category)}
                  >
                    {category.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editing ? 'Edit Category' : 'Add Category'}</h2>
              <button type="button" className="close-btn" aria-label="Close" onClick={() => setShowModal(false)}><XIcon size={20} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="category-name">Name *</label>
                <input id="category-name" type="text" name="name" maxLength="100" required
                  value={formData.name} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label htmlFor="category-description">Description</label>
                <textarea id="category-description" name="description" rows="3" maxLength="500"
                  value={formData.description} onChange={handleChange} />
              </div>
              <div className="form-group checkbox-group">
                <label>
                  <input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} />
                  Active (vendors can choose it)
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {editing ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCategories;
