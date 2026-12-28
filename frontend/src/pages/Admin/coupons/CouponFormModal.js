import React from 'react';
import { XIcon } from 'lucide-react';

const CouponFormModal = ({
  editingCoupon,
  formData,
  handleCloseModal,
  handleInputChange,
  handleSubmit,
  loading,
  showModal,
}) => (
    <>
      {/* Create/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingCoupon ? 'Edit Coupon' : 'Create New Coupon'}</h2>
              <button className="modal-close" onClick={handleCloseModal}>
                <XIcon size={20} aria-label="Close" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="coupon-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Coupon Code *</label>
                  <input
                    type="text"
                    name="code"
                    value={formData.code}
                    onChange={handleInputChange}
                    placeholder="e.g., SAVE20"
                    required
                    disabled={editingCoupon}
                  />
                </div>

                <div className="form-group">
                  <label>Discount Type *</label>
                  <select
                    name="discountType"
                    value={formData.discountType}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="PERCENTAGE">Percentage</option>
                    <option value="FIXED">Fixed Amount</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Brief description of the coupon"
                  rows="3"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Discount Value *</label>
                  <input
                    type="number"
                    name="discountValue"
                    value={formData.discountValue}
                    onChange={handleInputChange}
                    placeholder={formData.discountType === 'PERCENTAGE' ? '10' : '100'}
                    min="0"
                    step="0.01"
                    required
                    onKeyDown={(e) => {
                      if (e.key === '-' || e.key === 'e' || e.key === 'E') {
                        e.preventDefault();
                      }
                    }}
                    onPaste={(e) => {
                      const pasteValue = e.clipboardData.getData('text');
                      if (parseFloat(pasteValue) <= 0 || isNaN(parseFloat(pasteValue))) {
                        e.preventDefault();
                      }
                    }}
                  />
                </div>

                <div className="form-group">
                  <label>Min Order Value</label>
                  <input
                    type="number"
                    name="minOrderValue"
                    value={formData.minOrderValue}
                    onChange={handleInputChange}
                    placeholder="500"
                    min="0"
                    step="0.01"
                    onKeyDown={(e) => {
                      if (e.key === '-' || e.key === 'e' || e.key === 'E') {
                        e.preventDefault();
                      }
                    }}
                    onPaste={(e) => {
                      const pasteValue = e.clipboardData.getData('text');
                      if (parseFloat(pasteValue) < 0 || isNaN(parseFloat(pasteValue))) {
                        e.preventDefault();
                      }
                    }}
                  />
                </div>

                <div className="form-group">
                  <label>Max Discount Amount</label>
                  <input
                    type="number"
                    name="maxDiscountAmount"
                    value={formData.maxDiscountAmount}
                    onChange={handleInputChange}
                    placeholder="200"
                    min="0"
                    step="0.01"
                    onKeyDown={(e) => {
                      if (e.key === '-' || e.key === 'e' || e.key === 'E') {
                        e.preventDefault();
                      }
                    }}
                    onPaste={(e) => {
                      const pasteValue = e.clipboardData.getData('text');
                      if (parseFloat(pasteValue) <= 0 || isNaN(parseFloat(pasteValue))) {
                        e.preventDefault();
                      }
                    }}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Start Date</label>
                  <input
                    type="date"
                    name="startsAt"
                    value={formData.startsAt}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="form-group">
                  <label>End Date</label>
                  <input
                    type="date"
                    name="endsAt"
                    value={formData.endsAt}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Total Usage Limit</label>
                  <input
                    type="number"
                    name="usageLimit"
                    value={formData.usageLimit}
                    onChange={handleInputChange}
                    placeholder="100"
                    min="1"
                    onKeyDown={(e) => {
                      if (e.key === '-' || e.key === 'e' || e.key === 'E') {
                        e.preventDefault();
                      }
                    }}
                    onPaste={(e) => {
                      const pasteValue = e.clipboardData.getData('text');
                      if (parseInt(pasteValue) < 1 || isNaN(parseInt(pasteValue))) {
                        e.preventDefault();
                      }
                    }}
                  />
                </div>

                <div className="form-group">
                  <label>Per User Limit</label>
                  <input
                    type="number"
                    name="perUserLimit"
                    value={formData.perUserLimit}
                    onChange={handleInputChange}
                    placeholder="1"
                    min="1"
                    onKeyDown={(e) => {
                      if (e.key === '-' || e.key === 'e' || e.key === 'E') {
                        e.preventDefault();
                      }
                    }}
                    onPaste={(e) => {
                      const pasteValue = e.clipboardData.getData('text');
                      if (parseInt(pasteValue) < 1 || isNaN(parseInt(pasteValue))) {
                        e.preventDefault();
                      }
                    }}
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
                  <span>Active</span>
                </label>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={handleCloseModal}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : (editingCoupon ? 'Update Coupon' : 'Create Coupon')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
);

export default CouponFormModal;
