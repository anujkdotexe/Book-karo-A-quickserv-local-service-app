import React, { useRef, useState } from 'react';
import { API_BASE_URL, userAPI } from '../../services/api';
import { useModal } from '../../components/Modal/Modal';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

// Stored paths are relative to the API base URL
const toImageUrl = (path) => (/^https?:\/\//i.test(path) ? path : `${API_BASE_URL}${path}`);

const ProfilePicture = ({ path, onUploaded }) => {
  const modal = useModal();
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [failedPath, setFailedPath] = useState(null);
  const showImage = path && path !== failedPath;

  const handleChange = async (e) => {
    const file = e.target.files?.[0];
    // Let the same file be picked again after an error
    e.target.value = '';
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      modal.error('Only JPEG, PNG, GIF or WebP images are allowed');
      return;
    }
    if (file.size > MAX_BYTES) {
      modal.error('File size must not exceed 5MB');
      return;
    }

    setUploading(true);
    try {
      const response = await userAPI.uploadProfilePicture(file);
      onUploaded(response.data.data);
      modal.success('Profile picture updated');
    } catch (err) {
      modal.error(err.response?.data?.message || 'Failed to upload the picture');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="profile-picture">
      {showImage ? (
        <img src={toImageUrl(path)} alt="Your profile" onError={() => setFailedPath(path)} />
      ) : (
        <div className="profile-picture-placeholder" aria-hidden="true">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
        </div>
      )}
      <div>
        <input ref={inputRef} type="file" accept={ACCEPTED_TYPES.join(',')} onChange={handleChange} hidden />
        <button type="button" className="btn btn-outline" onClick={() => inputRef.current.click()} disabled={uploading}>
          {uploading ? 'Uploading...' : path ? 'Change Picture' : 'Upload Picture'}
        </button>
        <p className="field-help">JPEG, PNG, GIF or WebP, up to 5MB</p>
      </div>
    </div>
  );
};

export default ProfilePicture;
