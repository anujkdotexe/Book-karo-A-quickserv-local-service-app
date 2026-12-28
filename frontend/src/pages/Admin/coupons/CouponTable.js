import React from 'react';
import { TicketIcon } from 'lucide-react';

const CouponTable = ({
  currentPage,
  filteredCoupons,
  handleEdit,
  handleToggleActive,
  itemsPerPage,
  loading,
  setCurrentPage,
  setShowModal,
}) => (
    <div className="coupons-table-container">
      <table className="coupons-table">
        <thead>
          <tr>
            <th>Code</th>
            <th>Description</th>
            <th>Type</th>
            <th>Value</th>
            <th>Min Order</th>
            <th>Valid Period</th>
            <th>Usage</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {(() => {
            const startIndex = (currentPage - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage;
            const paginatedCoupons = filteredCoupons.slice(startIndex, endIndex);

            return paginatedCoupons.map(coupon => {
              // Check if coupon is expired
              const isExpired = coupon.endsAt && new Date(coupon.endsAt) < new Date();
              const isNotStarted = coupon.startsAt && new Date(coupon.startsAt) > new Date();

              return (
                <tr key={coupon.id} className={!coupon.isActive || isExpired ? 'inactive' : ''}>
                  <td className="coupon-code">{coupon.code}</td>
                  <td>{coupon.description}</td>
                  <td>
                    <span className={`type-badge ${coupon.discountType.toLowerCase()}`}>
                      {coupon.discountType === 'PERCENTAGE' ? '%' : '₹'}
                    </span>
                  </td>
                  <td className="discount-value">
                    {coupon.discountType === 'PERCENTAGE' 
                      ? `${coupon.discountValue}%` 
                      : `₹${coupon.discountValue}`}
                  </td>
                  <td>₹{coupon.minOrderValue || 0}</td>
                  <td className="date-range">
                    {coupon.startsAt && new Date(coupon.startsAt).toLocaleDateString()} -
                    {coupon.endsAt && new Date(coupon.endsAt).toLocaleDateString()}
                  </td>
                  <td>
                    {coupon.usageCount || 0} / {coupon.usageLimit || '∞'}
                  </td>
                  <td>
                    {isExpired ? (
                      <span className="status-badge expired">EXPIRED</span>
                    ) : isNotStarted ? (
                      <span className="status-badge scheduled">SCHEDULED</span>
                    ) : (
                      <span className={`status-badge ${coupon.isActive ? 'active' : 'inactive'}`}>
                        {coupon.isActive ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    )}
                  </td>
                  <td className="actions">
                    <button 
                      className="btn btn-edit" 
                      onClick={() => handleEdit(coupon)}
                      title="Edit Coupon"
                    >
                      Edit
                    </button>
                    <button 
                      className={`btn ${coupon.isActive ? 'btn-disable' : 'btn-enable'}`}
                      onClick={() => handleToggleActive(coupon.id, coupon.isActive)}
                      title={coupon.isActive ? 'Disable Coupon' : 'Enable Coupon'}
                      disabled={isExpired && !coupon.isActive}
                    >
                      {coupon.isActive ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              );
            });
          })()}
        </tbody>
      </table>

      {/* Pagination */}
      {Math.ceil(filteredCoupons.length / itemsPerPage) > 1 && (
        <div className="pagination">
          <button
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="btn btn-outline"
          >
            Previous
          </button>

          {(() => {
            const totalPages = Math.ceil(filteredCoupons.length / itemsPerPage);
            const pages = [];
            for (let i = 1; i <= totalPages; i++) {
              pages.push(
                <button
                  key={i}
                  onClick={() => setCurrentPage(i)}
                  className={`btn ${currentPage === i ? 'btn-primary' : 'btn-outline'}`}
                >
                  {i}
                </button>
              );
            }
            return pages;
          })()}

          <button
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredCoupons.length / itemsPerPage)))}
            disabled={currentPage === Math.ceil(filteredCoupons.length / itemsPerPage)}
            className="btn btn-outline"
          >
            Next
          </button>
        </div>
      )}

      {filteredCoupons.length === 0 && !loading && (
        <div className="no-data">
          <TicketIcon size={48} />
          <p>No coupons found</p>
          <button className="btn-primary" onClick={() => setShowModal(true)}>
            Create First Coupon
          </button>
        </div>
      )}
    </div>
);

export default CouponTable;
