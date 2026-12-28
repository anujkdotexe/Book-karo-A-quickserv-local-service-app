import React, { useState, useEffect } from 'react';
import adminAPI from '../../services/adminAPI';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import ErrorModal from '../../components/ErrorModal/ErrorModal';
import './AdminCoupons.css';
import CouponStats from './coupons/CouponStats';
import CouponTable from './coupons/CouponTable';
import CouponFormModal from './coupons/CouponFormModal';
import { PlusIcon } from 'lucide-react';

const AdminCoupons = () => {
  const [coupons, setCoupons] = useState([]);
  const [filteredCoupons, setFilteredCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [statusFilter, setStatusFilter] = useState('all');
  const [formData, setFormData] = useState({
    code: '',
    description: '',
    discountType: 'PERCENTAGE',
    discountValue: '',
    minOrderValue: '',
    maxDiscountAmount: '',
    startsAt: '',
    endsAt: '',
    usageLimit: '',
    perUserLimit: '',
    isActive: true
  });

  useEffect(() => {
    fetchCoupons();
  }, []);

  useEffect(() => {
    filterCoupons();
  }, [coupons, statusFilter]);

  const filterCoupons = () => {
    let filtered = [...coupons];
    
    if (statusFilter !== 'all') {
      const now = new Date();
      filtered = filtered.filter(coupon => {
        const isExpired = coupon.endsAt && new Date(coupon.endsAt) < now;
        const isNotStarted = coupon.startsAt && new Date(coupon.startsAt) > now;
        
        switch (statusFilter) {
          case 'active':
            return coupon.isActive && !isExpired && !isNotStarted;
          case 'inactive':
            return !coupon.isActive;
          case 'expired':
            return isExpired;
          case 'scheduled':
            return isNotStarted;
          default:
            return true;
        }
      });
    }
    
    setFilteredCoupons(filtered);
    setCurrentPage(1);
  };

  const fetchCoupons = async () => {
    try {
      setLoading(true);
      const data = await adminAPI.getAllCoupons();
      setCoupons(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to load coupons');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const validateCouponForm = () => {
    const errors = {};
    
    // Date range validation
    if (formData.startsAt && formData.endsAt) {
      const startDate = new Date(formData.startsAt);
      const endDate = new Date(formData.endsAt);
      if (endDate < startDate) {
        errors.endsAt = 'End date must be after start date';
      }
    }
    
    // Numeric validations
    if (formData.discountValue && parseFloat(formData.discountValue) <= 0) {
      errors.discountValue = 'Discount value must be greater than 0';
    }
    
    if (formData.minOrderValue && parseFloat(formData.minOrderValue) < 0) {
      errors.minOrderValue = 'Minimum order value cannot be negative';
    }
    
    if (formData.maxDiscountAmount && parseFloat(formData.maxDiscountAmount) <= 0) {
      errors.maxDiscountAmount = 'Maximum discount must be greater than 0';
    }
    
    if (formData.usageLimit && parseInt(formData.usageLimit) < 1) {
      errors.usageLimit = 'Usage limit must be at least 1';
    }
    
    if (formData.perUserLimit && parseInt(formData.perUserLimit) < 1) {
      errors.perUserLimit = 'Per user limit must be at least 1';
    }
    
    // Code validation
    if (!formData.code || formData.code.trim() === '') {
      errors.code = 'Coupon code is required';
    }
    
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate form before submission
    const validationErrors = validateCouponForm();
    if (Object.keys(validationErrors).length > 0) {
      setError(Object.values(validationErrors).join(', '));
      return;
    }
    
    try {
      setLoading(true);
      
      // Prepare coupon data with proper datetime formatting
      const couponData = {
        ...formData,
        // Convert date strings to ISO datetime format for backend
        // Local date-times: a coupon runs through the whole of its end date
        startsAt: formData.startsAt ? `${formData.startsAt}T00:00:00` : null,
        endsAt: formData.endsAt ? `${formData.endsAt}T23:59:59` : null,
        // Convert empty strings to null for numeric fields
        minOrderValue: formData.minOrderValue === '' ? null : formData.minOrderValue,
        maxDiscountAmount: formData.maxDiscountAmount === '' ? null : formData.maxDiscountAmount,
        usageLimit: formData.usageLimit === '' ? null : formData.usageLimit,
        perUserLimit: formData.perUserLimit === '' ? null : formData.perUserLimit
      };
      
      if (editingCoupon) {
        await adminAPI.updateCoupon(editingCoupon.id, couponData);
      } else {
        await adminAPI.createCoupon(couponData);
      }
      setShowModal(false);
      setEditingCoupon(null);
      resetForm();
      await fetchCoupons();
    } catch (err) {
      setError(err.message || `Failed to ${editingCoupon ? 'update' : 'create'} coupon`);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (coupon) => {
    setEditingCoupon(coupon);
    setFormData({
      code: coupon.code,
      description: coupon.description || '',
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minOrderValue: coupon.minOrderValue || '',
      maxDiscountAmount: coupon.maxDiscountAmount || '',
      startsAt: coupon.startsAt ? coupon.startsAt.split('T')[0] : '',
      endsAt: coupon.endsAt ? coupon.endsAt.split('T')[0] : '',
      usageLimit: coupon.usageLimit || '',
      perUserLimit: coupon.perUserLimit || '',
      isActive: coupon.isActive
    });
    setShowModal(true);
  };

  const handleToggleActive = async (id, currentStatus) => {
    try {
      setLoading(true);
      await adminAPI.toggleCouponStatus(id);
      await fetchCoupons();
    } catch (err) {
      setError(err.message || 'Failed to update coupon status');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      code: '',
      description: '',
      discountType: 'PERCENTAGE',
      discountValue: '',
      minOrderValue: '',
      maxDiscountAmount: '',
      startsAt: '',
      endsAt: '',
      usageLimit: '',
      perUserLimit: '',
      isActive: true
    });
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingCoupon(null);
    resetForm();
  };

  if (loading && coupons.length === 0) return <LoadingSpinner />;

  return (
    <div className="admin-coupons">
      {error && <ErrorModal message={error} onClose={() => setError(null)} />}
      
      <div className="coupons-header">
        <h1>Coupon Management</h1>
        <div className="header-actions">
          <select 
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Coupons</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="expired">Expired</option>
            <option value="scheduled">Scheduled</option>
          </select>
          <button className="btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
            <PlusIcon size={16} /> Create New Coupon
          </button>
        </div>
      </div>

      <CouponStats
        coupons={coupons}
      />

      <CouponTable
        currentPage={currentPage}
        filteredCoupons={filteredCoupons}
        handleEdit={handleEdit}
        handleToggleActive={handleToggleActive}
        itemsPerPage={itemsPerPage}
        loading={loading}
        setCurrentPage={setCurrentPage}
        setShowModal={setShowModal}
      />

      <CouponFormModal
        editingCoupon={editingCoupon}
        formData={formData}
        handleCloseModal={handleCloseModal}
        handleInputChange={handleInputChange}
        handleSubmit={handleSubmit}
        loading={loading}
        showModal={showModal}
      />
    </div>
  );
};

export default AdminCoupons;
