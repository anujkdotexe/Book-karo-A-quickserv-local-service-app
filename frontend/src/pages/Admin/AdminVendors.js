import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { adminAPI } from '../../services/adminAPI';
import { useModal } from '../../components/Modal/Modal';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import ErrorModal from '../../components/ErrorModal/ErrorModal';
import './AdminVendors.css';

const AdminVendors = () => {
  const location = useLocation();
  const [vendors, setVendors] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [counts, setCounts] = useState({ ALL: 0, PENDING: 0, APPROVED: 0, SUSPENDED: 0, REJECTED: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [activeTab, setActiveTab] = useState(location.state?.filter === 'PENDING' ? 'pending' : 'all');
  const modal = useModal();
  const latestRequest = useRef(0);

  // One page of the active tab, plus the counts for the tab labels
  const loadVendors = useCallback(async () => {
    // Ignore responses that arrive after the tab or page has changed
    const request = ++latestRequest.current;
    try {
      setLoading(true);
      setError(null);
      const status = activeTab === 'all' ? null : activeTab.toUpperCase();
      const [data, countData] = await Promise.all([
        adminAPI.getAllVendors(currentPage, 20, status),
        adminAPI.getVendorCounts()
      ]);
      if (request !== latestRequest.current) return;
      setVendors(data.content || []);
      setTotalPages(data.totalPages || 0);
      setCounts(countData);
      // The last item on this page was just moved to another status
      if (currentPage > 0 && !data.content?.length) setCurrentPage(currentPage - 1);
    } catch (err) {
      if (request !== latestRequest.current) return;
      setError(err.response?.data?.message || 'Failed to load vendors. Please try again.');
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, [activeTab, currentPage]);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  const selectTab = (tab) => {
    if (tab === activeTab) return;
    setActiveTab(tab);
    setCurrentPage(0);
    setVendors([]);
    setLoading(true);
  };

  const handleApprove = async (vendorId) => {
    modal.confirm(
      'Are you sure you want to approve this vendor?',
      {
        title: 'Approve Vendor',
        confirmText: 'Approve',
        onConfirm: async () => {
          try {
            await adminAPI.approveVendor(vendorId);
            modal.success('Vendor approved successfully');
            loadVendors();
          } catch (err) {
            modal.error(err.response?.data?.message || 'Failed to approve vendor');
          }
        }
      }
    );
  };

  const handleReject = async (vendorId) => {
    modal.prompt('Please provide a detailed reason for rejecting this vendor application:', {
      title: 'Reject Vendor',
      placeholder: 'Enter rejection reason (e.g., incomplete documents, invalid information, etc.)...',
      minLength: 10,
      maxLength: 500,
      confirmText: 'Reject Vendor',
      cancelText: 'Cancel',
      onConfirm: async (reason) => {
        modal.confirm(
          `Are you sure you want to reject this vendor?\n\nReason: ${reason}`,
          {
            title: 'Confirm Rejection',
            confirmText: 'Yes, Reject',
            cancelText: 'No, Cancel',
            onConfirm: async () => {
              try {
                await adminAPI.rejectVendor(vendorId, reason);
                modal.success('Vendor rejected successfully');
                loadVendors();
              } catch (err) {
                modal.error(err.response?.data?.message || 'Failed to reject vendor. Please try again.');
              }
            }
          }
        );
      }
    });
  };

  const handleSuspend = async (vendorId) => {
    modal.prompt('Please provide a detailed reason for suspending this vendor:', {
      title: 'Suspend Vendor',
      placeholder: 'Enter suspension reason (e.g., policy violation, quality issues, customer complaints, etc.)...',
      minLength: 10,
      maxLength: 500,
      confirmText: 'Suspend Vendor',
      cancelText: 'Cancel',
      onConfirm: async (reason) => {
        modal.confirm(
          `Are you sure you want to suspend this vendor?\n\nReason: ${reason}\n\nThe vendor will be unable to accept new bookings.`,
          {
            title: 'Confirm Suspension',
            confirmText: 'Yes, Suspend',
            cancelText: 'No, Cancel',
            onConfirm: async () => {
              try {
                await adminAPI.suspendVendor(vendorId, reason);
                modal.success('Vendor suspended successfully');
                loadVendors();
              } catch (err) {
                modal.error(err.response?.data?.message || 'Failed to suspend vendor');
              }
            }
          }
        );
      }
    });
  };

  const handleReactivate = async (vendorId) => {
    modal.confirm(
      'Are you sure you want to reactivate this vendor? They will be able to accept bookings again.',
      {
        title: 'Reactivate Vendor',
        confirmText: 'Reactivate',
        onConfirm: async () => {
          try {
            await adminAPI.reactivateVendor(vendorId);
            modal.success('Vendor reactivated successfully');
            loadVendors();
          } catch (err) {
            modal.error(err.response?.data?.message || 'Failed to reactivate vendor');
          }
        }
      }
    );
  };

  if (loading && vendors.length === 0) {
    return <LoadingSpinner message="Loading vendors..." fullScreen />;
  }

  if (error && vendors.length === 0) {
    return (
      <ErrorModal
        title="Failed to Load Vendors"
        message={error}
        onRefresh={loadVendors}
        onClose={() => setError(null)}
      />
    );
  }

  return (
    <div className="admin-vendors">
      <div className="vendors-header">
        <div>
          <h1>Vendor Management</h1>
          <p>Approve and manage service vendors</p>
        </div>
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => selectTab('all')}
        >
          All Vendors ({counts.ALL})
        </button>
        <button
          className={`tab ${activeTab === 'pending' ? 'active' : ''}`}
          onClick={() => selectTab('pending')}
        >
          Pending Approvals ({counts.PENDING})
        </button>
        <button
          className={`tab ${activeTab === 'approved' ? 'active' : ''}`}
          onClick={() => selectTab('approved')}
        >
          Approved ({counts.APPROVED})
        </button>
        <button
          className={`tab ${activeTab === 'suspended' ? 'active' : ''}`}
          onClick={() => selectTab('suspended')}
        >
          Suspended ({counts.SUSPENDED})
        </button>
        <button
          className={`tab ${activeTab === 'rejected' ? 'active' : ''}`}
          onClick={() => selectTab('rejected')}
        >
          Rejected ({counts.REJECTED})
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {vendors.length === 0 ? (
        <div className="empty-state">
          <p>No {activeTab === 'all' ? '' : activeTab + ' '}vendors found.</p>
        </div>
      ) : (
        <div className="vendors-grid">
          {vendors.map(vendor => (
            <div key={vendor.id} className="vendor-card">
              <div className="vendor-header">
                <div>
                  <h3>{vendor.businessName}</h3>
                  <p className="vendor-code">Code: {vendor.vendorCode}</p>
                </div>
                <span className={`status-badge status-${vendor.approvalStatus?.toLowerCase()}`}>
                  {vendor.approvalStatus}
                </span>
              </div>

              <div className="vendor-details">
                <div className="detail-item">
                  <span className="detail-label">Owner:</span>
                  <span>{vendor.contactPerson}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Contact:</span>
                  <span>{vendor.email}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Phone:</span>
                  <span>{vendor.phone}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Location:</span>
                  <span>{vendor.location}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Category:</span>
                  <span>{vendor.primaryCategory}</span>
                </div>
                {vendor.averageRating > 0 && (
                  <div className="detail-item">
                    <span className="detail-label">Rating:</span>
                    <span>{vendor.averageRating.toFixed(1)} / 5.0</span>
                  </div>
                )}
              </div>

              {vendor.description && (
                <p className="vendor-description">{vendor.description}</p>
              )}

              {vendor.approvalReason && vendor.approvalStatus !== 'APPROVED' && (
                <div className="rejection-reason">
                  <strong>Reason:</strong>
                  <p>{vendor.approvalReason}</p>
                </div>
              )}

              <div className="vendor-actions">
                {vendor.approvalStatus === 'PENDING' && (
                  <>
                    <button onClick={() => handleApprove(vendor.id)} className="btn btn-success btn-sm">
                      Approve
                    </button>
                    <button onClick={() => handleReject(vendor.id)} className="btn btn-danger btn-sm">
                      Reject
                    </button>
                  </>
                )}
                {vendor.approvalStatus === 'APPROVED' && (
                  <button onClick={() => handleSuspend(vendor.id)} className="btn btn-warning btn-sm">
                    Suspend
                  </button>
                )}
                {vendor.approvalStatus === 'SUSPENDED' && (
                  <button onClick={() => handleReactivate(vendor.id)} className="btn btn-success btn-sm">
                    Reactivate
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="pagination">
          <button
            onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
            disabled={currentPage === 0}
            className="btn btn-outline"
          >
            Previous
          </button>
          <span className="page-info">
            Page {currentPage + 1} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={currentPage >= totalPages - 1}
            className="btn btn-outline"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminVendors;
