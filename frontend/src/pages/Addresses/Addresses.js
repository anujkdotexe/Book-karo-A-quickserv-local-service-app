import React, { useState, useEffect } from 'react';
import { addressAPI } from '../../services/api';
import { useModal } from '../../components/Modal/Modal';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import './Addresses.css';
import AddressForm from './components/AddressForm';
import AddressList from './components/AddressList';

const Addresses = () => {
  const modal = useModal();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formData, setFormData] = useState({
    addressType: 'HOME',
    houseNumber: '',
    buildingName: '',
    street: '',
    area: '',
    landmark: '',
    city: '',
    state: '',
    postalCode: '',
    isDefault: false,
  });

  useEffect(() => {
    fetchAddresses();
  }, []);

  const fetchAddresses = async () => {
    try {
      setLoading(true);
      const response = await addressAPI.getUserAddresses();
      setAddresses(response.data.data || []);
      setLoading(false);
    } catch (err) {
      setError('Failed to load addresses');
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    });
    // Clear field error when user starts typing
    setFieldErrors({ ...fieldErrors, [name]: '' });
  };

  const validateForm = () => {
    const errors = {};
    
    // House Number validation
    if (!formData.houseNumber || formData.houseNumber.trim().length === 0) {
      errors.houseNumber = 'House/Flat number is required';
    } else if (formData.houseNumber.trim().length < 1) {
      errors.houseNumber = 'House number must be at least 1 character';
    }
    
    // Building Name validation
    if (!formData.buildingName || formData.buildingName.trim().length === 0) {
      errors.buildingName = 'Building/Society name is required';
    } else if (formData.buildingName.trim().length < 3) {
      errors.buildingName = 'Building name must be at least 3 characters';
    }
    
    // Area validation
    if (!formData.area || formData.area.trim().length === 0) {
      errors.area = 'Area/Locality is required';
    } else if (formData.area.trim().length < 3) {
      errors.area = 'Area must be at least 3 characters';
    }
    
    // City validation
    if (!formData.city || formData.city.trim().length === 0) {
      errors.city = 'City is required';
    } else if (formData.city.trim().length < 2) {
      errors.city = 'City name must be at least 2 characters';
    }
    
    // State validation
    if (!formData.state || formData.state.trim().length === 0) {
      errors.state = 'State is required';
    } else if (formData.state.trim().length < 2) {
      errors.state = 'State name must be at least 2 characters';
    }
    
    // Enhanced pincode validation - exactly 6 digits for India
    if (!formData.postalCode || formData.postalCode.trim().length === 0) {
      errors.postalCode = 'Pincode is required';
    } else if (!/^\d{6}$/.test(formData.postalCode)) {
      errors.postalCode = 'Pincode must be exactly 6 digits';
    }
    
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate form before submission
    if (!validateForm()) {
      return;
    }
    
    try {
      // Construct addressLine1 and addressLine2 from individual fields
      const addressPayload = {
        addressType: formData.addressType,
        addressLine1: `${formData.houseNumber}, ${formData.buildingName}`.trim(),
        addressLine2: `${formData.street}, ${formData.area}`.trim(),
        city: formData.city,
        state: formData.state,
        postalCode: formData.postalCode,
        landmark: formData.landmark,
        isDefault: formData.isDefault,
      };

      if (editingAddress) {
        await addressAPI.updateAddress(editingAddress.id, addressPayload);
        modal.success('Address updated successfully');
      } else {
        const response = await addressAPI.createAddress(addressPayload);
        modal.success('Address added successfully');
        // Optimistically add new address to list
        if (response.data.data) {
          setAddresses(prevAddresses => [...prevAddresses, response.data.data]);
        }
      }
      setShowForm(false);
      setEditingAddress(null);
      resetForm();
      // Fetch to ensure we have the latest data from server
      await fetchAddresses();
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to save address';
      setError(errorMsg);
      modal.error(errorMsg);
    }
  };

  const handleEdit = (address) => {
    setEditingAddress(address);
    // Map old structure to new if needed, or use new structure directly
    setFormData({
      addressType: address.addressType,
      houseNumber: address.houseNumber || address.addressLine1?.split(',')[0] || '',
      buildingName: address.buildingName || '',
      street: address.street || address.addressLine2 || '',
      area: address.area || '',
      landmark: address.landmark || '',
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      isDefault: address.isDefault,
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    modal.confirm('Are you sure you want to delete this address?', {
      onConfirm: async () => {
        try {
          await addressAPI.deleteAddress(id);
          modal.success('Address deleted successfully');
          fetchAddresses();
        } catch (err) {
          const errorMsg = 'Failed to delete address';
          setError(errorMsg);
          modal.error(errorMsg);
        }
      },
      title: 'Delete Address',
      confirmText: 'Yes, Delete',
      cancelText: 'Cancel'
    });
  };

  const handleSetDefault = async (id) => {
    try {
      await addressAPI.setDefaultAddress(id);
      modal.success('Default address updated successfully');
      fetchAddresses();
    } catch (err) {
      const errorMsg = 'Failed to set default address';
      setError(errorMsg);
      modal.error(errorMsg);
    }
  };

  const resetForm = () => {
    setFormData({
      addressType: 'HOME',
      houseNumber: '',
      buildingName: '',
      street: '',
      area: '',
      landmark: '',
      city: '',
      state: '',
      postalCode: '',
      isDefault: false,
    });
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingAddress(null);
    resetForm();
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <div className="addresses-page">
      <div className="container">
        <div className="addresses-header">
          <h1>My Addresses</h1>
          <button
            className="btn btn-primary"
            onClick={() => setShowForm(true)}
          >
            Add New Address
          </button>
        </div>

        {error && <div className="error-message">{error}</div>}

        <AddressForm
          editingAddress={editingAddress}
          fieldErrors={fieldErrors}
          formData={formData}
          handleCancel={handleCancel}
          handleInputChange={handleInputChange}
          handleSubmit={handleSubmit}
          showForm={showForm}
        />

        <AddressList
          addresses={addresses}
          handleDelete={handleDelete}
          handleEdit={handleEdit}
          handleSetDefault={handleSetDefault}
          setShowForm={setShowForm}
        />
      </div>
    </div>
  );
};

export default Addresses;
