import React from 'react';
import { BadgeCheckIcon, StarIcon } from 'lucide-react';

const ServiceSidebar = ({
  service,
}) => (
    <div className="service-sidebar">
      <div className="vendor-card">
        <h3>Service Provider</h3>
        <div className="vendor-info">
          {service.vendor?.firstName && service.vendor?.lastName && (
            <p><strong>Name:</strong> {service.vendor.firstName} {service.vendor.lastName}</p>
          )}
          <p><strong>Business:</strong> {service.vendor?.businessName || 'N/A'}</p>
          {service.vendor?.location && (
            <p><strong>Location:</strong> {service.vendor.location}</p>
          )}
          {service.vendor?.yearsOfExperience && (
            <p><strong>Experience:</strong> {service.vendor.yearsOfExperience} years</p>
          )}
          {service.vendor?.phone && (
            <p><strong>Contact:</strong> {service.vendor.phone}</p>
          )}
          {service.vendor?.email && (
            <p><strong>Email:</strong> {service.vendor.email}</p>
          )}
          {service.vendor?.availability && (
            <p><strong>Availability:</strong> {service.vendor.availability}</p>
          )}
          <div className="vendor-rating">
            <span>{service.vendor?.averageRating || '0.0'} <StarIcon size={16} fill="currentColor" className="rating-star" /></span>
            <span>({service.vendor?.totalReviews || 0} reviews)</span>
            {service.vendor?.isVerified && (
              <span className="verified-badge" title="Verified Vendor"><BadgeCheckIcon size={16} /> Verified</span>
            )}
          </div>
        </div>
      </div>
    </div>
);

export default ServiceSidebar;
