import React, { useRef, useState } from 'react';
import api from '../../services/api';
import './AdminImport.css';

const IMPORT_TYPES = {
  users: {
    label: 'Users',
    columns: 'firstName,lastName,email,phone,address,city,state,postalCode,role',
    note: 'Role is USER, VENDOR or ADMIN. Every imported account gets a random password.',
  },
  vendors: {
    label: 'Vendors',
    columns: 'vendorCode,businessName,primaryCategory,phone,email,location,city,state,postalCode,availability,yearsOfExperience,description',
    note: 'Each email must belong to an existing user account, so import users first.',
  },
  services: {
    label: 'Services',
    columns: 'serviceName,description,category,price,durationMinutes,address,city,state,postalCode,vendorCode',
    note: 'Each vendorCode must belong to an existing vendor, so import vendors first.',
  },
};

const ResultList = ({ title, items }) => (items?.length > 0 ? (
  <div className="import-result-list">
    <h3>{title} ({items.length})</h3>
    <ul>
      {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  </div>
) : null);

const AdminImport = () => {
  const [type, setType] = useState('users');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const inputRef = useRef(null);

  const reset = () => {
    setError('');
    setResult(null);
  };

  const handleTypeChange = (e) => {
    setType(e.target.value);
    setFile(null);
    inputRef.current.value = '';
    reset();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    reset();
    // The server only accepts a lower case extension
    if (!file || !file.name.endsWith('.csv')) {
      setError('Please select a .csv file');
      return;
    }

    const body = new FormData();
    body.append('file', file);
    setUploading(true);
    try {
      // Without this, axios would turn the form into JSON because of the default content type
      const response = await api.post(`/admin/import/${type}`, body, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(response.data.data);
      setFile(null);
      inputRef.current.value = '';
    } catch (err) {
      setError(err.response?.data?.message || err.userMessage || err.message || 'Import failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="admin-import container">
      <h1>CSV Import</h1>

      <form onSubmit={handleSubmit} className="import-form">
        <label htmlFor="import-type">What to import</label>
        <select id="import-type" value={type} onChange={handleTypeChange} disabled={uploading}>
          {Object.entries(IMPORT_TYPES).map(([value, { label }]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>

        <p>The first row must be a header with these columns:</p>
        <code>{IMPORT_TYPES[type].columns}</code>
        <p>{IMPORT_TYPES[type].note}</p>

        <label htmlFor="import-file">CSV file</label>
        <input
          ref={inputRef}
          id="import-file"
          type="file"
          accept=".csv"
          onChange={(e) => { setFile(e.target.files?.[0] || null); reset(); }}
          disabled={uploading}
        />

        <button type="submit" className="btn btn-primary" disabled={!file || uploading}>
          {uploading ? 'Importing...' : 'Import'}
        </button>
      </form>

      {error && <div className="error-message" role="alert">{error}</div>}

      {result && (
        <div aria-live="polite">
          <div className={result.success ? 'success-message' : 'error-message'}>
            {result.success ? 'Import finished.' : 'Import finished with errors.'}
            {' '}Imported: {result.successfulImports?.length || 0}, errors: {result.errors?.length || 0},
            {' '}skipped: {result.skipped?.length || 0}
          </div>
          <ResultList title="Errors" items={result.errors} />
          <ResultList title="Skipped" items={result.skipped} />
          <ResultList title="Imported" items={result.successfulImports} />
        </div>
      )}
    </div>
  );
};

export default AdminImport;
