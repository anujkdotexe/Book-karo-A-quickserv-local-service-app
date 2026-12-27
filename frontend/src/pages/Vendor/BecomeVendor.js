import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { categoryAPI, onboardingAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import './BecomeVendor.css';

const EMPTY_FORM = {
  businessName: '',
  contactPerson: '',
  phone: '',
  city: '',
  state: '',
  address: '',
  postalCode: '',
  categoryId: '',
  description: '',
  yearsOfExperience: '',
};

const TEXT_FIELDS = [
  { name: 'businessName', label: 'Business Name' },
  { name: 'contactPerson', label: 'Contact Person' },
  { name: 'phone', label: 'Phone Number', type: 'tel' },
  { name: 'address', label: 'Business Address' },
  { name: 'city', label: 'City' },
  { name: 'state', label: 'State' },
  { name: 'postalCode', label: 'Pincode', maxLength: 6 },
  { name: 'yearsOfExperience', label: 'Years of Experience', type: 'number', min: 0, max: 80 },
];

const validate = (form) => {
  const errors = {};
  Object.entries(form).forEach(([name, value]) => {
    if (!String(value).trim()) errors[name] = 'This field is required';
  });
  const digits = form.phone.replace(/\D/g, '');
  if (!errors.phone && !/^[6-9]\d{9}$/.test(digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits)) {
    errors.phone = 'Phone must be exactly 10 digits starting with 6-9';
  }
  if (!errors.postalCode && !/^\d{6}$/.test(form.postalCode.trim())) {
    errors.postalCode = 'Pincode must be exactly 6 digits';
  }
  if (!errors.yearsOfExperience && !/^\d+$/.test(String(form.yearsOfExperience).trim())) {
    errors.yearsOfExperience = 'Enter a whole number of years';
  }
  return errors;
};

const BecomeVendor = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statusResponse, categoryResponse] = await Promise.all([
        onboardingAPI.getStatus(),
        categoryAPI.getAll(),
      ]);
      setApplication(statusResponse.data.data ?? statusResponse.data);
      setCategories((categoryResponse.data.data || []).filter((category) => category.isActive !== false));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your vendor application');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const errors = validate(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = Object.fromEntries(Object.entries(form).map(([name, value]) => [name, value.trim()]));
    setSubmitting(true);
    try {
      await onboardingAPI.apply({
        ...payload,
        categoryId: Number(payload.categoryId),
        yearsOfExperience: Number(payload.yearsOfExperience),
      });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit your application');
    } finally {
      setSubmitting(false);
    }
  };

  // The new role only takes effect at the next sign in
  const signInAgain = () => {
    logout();
    navigate('/login');
  };

  if (loading) {
    return <LoadingSpinner message="Loading..." fullScreen />;
  }

  const status = application?.status;

  return (
    <div className="become-vendor container">
      <h1>Become a Vendor</h1>

      {error && (
        <div className="error-message" role="alert">
          {error} {!application && <button type="button" onClick={load}>Retry</button>}
        </div>
      )}

      {status === 'PENDING' && (
        <p>Your application is waiting for review. Once it is approved, sign out and sign in again to use your vendor account.</p>
      )}
      {status === 'APPROVED' && (
        <>
          <p>Your application has been approved. Sign in again to use your vendor account.</p>
          <button type="button" className="btn btn-primary" onClick={signInAgain}>Sign in again</button>
        </>
      )}
      {status === 'SUSPENDED' && (
        <p>Your vendor account is suspended.{application.reason ? ` Reason: ${application.reason}` : ''}</p>
      )}
      {status === 'REJECTED' && (
        <div className="error-message">
          Your application was not approved.{application.reason ? ` Reason: ${application.reason}` : ''} You can correct the details and apply again.
        </div>
      )}

      {(status === 'NONE' || status === 'REJECTED') && (
        <form onSubmit={handleSubmit} noValidate>
          <p>Apply to offer your services. An admin reviews each application, and you must sign in again after approval.</p>

          {TEXT_FIELDS.map(({ name, label, type = 'text', ...inputProps }) => (
            <div className="form-group" key={name}>
              <label htmlFor={name}>{label} *</label>
              <input id={name} name={name} type={type} value={form[name]} onChange={handleChange}
                aria-invalid={!!fieldErrors[name]} {...inputProps} />
              {fieldErrors[name] && <span className="field-error" role="alert">{fieldErrors[name]}</span>}
            </div>
          ))}

          <div className="form-group">
            <label htmlFor="categoryId">Category *</label>
            <select id="categoryId" name="categoryId" value={form.categoryId} onChange={handleChange}
              aria-invalid={!!fieldErrors.categoryId}>
              <option value="">Select a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
            {fieldErrors.categoryId && <span className="field-error" role="alert">{fieldErrors.categoryId}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="description">About your business *</label>
            <textarea id="description" name="description" rows="4" value={form.description} onChange={handleChange}
              aria-invalid={!!fieldErrors.description} />
            {fieldErrors.description && <span className="field-error" role="alert">{fieldErrors.description}</span>}
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Application'}
          </button>
        </form>
      )}
    </div>
  );
};

export default BecomeVendor;
