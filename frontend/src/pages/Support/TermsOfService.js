import React from 'react';
import { Link } from 'react-router-dom';
import { useContactInfo } from '../../services/settingsAPI';
import './TermsOfService.css';

const TermsOfService = () => {
  const contact = useContactInfo();

  return (
    <div className="terms-page">
      <div className="container">
        <div className="terms-header">
          <Link to="/" className="back-link">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            Back to Home
          </Link>
          <h1>Terms of Service</h1>
          <p className="terms-date">Last Updated: December 27, 2026</p>
        </div>

        <div className="terms-content">
          <section className="terms-section">
            <h2>1. Using BOOK-KARO</h2>
            <p>
              These terms apply when you use BOOK-KARO. BOOK-KARO lets customers book services offered by vendors. Vendors are responsible for the services they list and carry out. If you do not agree with these terms, please do not use the application.
            </p>
          </section>

          <section className="terms-section">
            <h2>2. Accounts and roles</h2>
            <ul>
              <li><strong>Customers</strong> browse services, book them, review completed bookings and request refunds</li>
              <li><strong>Vendors</strong> apply to join, are approved by an administrator, and manage their own services, working hours and bookings</li>
              <li><strong>Administrators</strong> approve vendors and services, manage content and accounts, and decide refund requests</li>
            </ul>
            <p>
              Give accurate information and keep your password to yourself. Administrators may deactivate accounts, or suspend vendors and remove services, that misuse the application.
            </p>
          </section>

          <section className="terms-section">
            <h2>3. Bookings</h2>
            <ul>
              <li>A booking must be made at least 2 hours and no more than 90 days in advance, within the service and vendor working hours</li>
              <li>The service address must be in the same city as the service</li>
              <li>A booking paid for at checkout, including by cash on delivery, is confirmed straight away</li>
              <li>Customers can cancel a pending or confirmed booking. Vendors can decline a booking while it is pending</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>4. Prices and payments</h2>
            <p>
              Prices are shown in Indian Rupees. Vendors set service prices, and a service fee per booking is added. Coupons reduce the price according to their own conditions.
            </p>
            <p>
              <strong>All payments are simulated.</strong> No money is charged, transferred or refunded, and you should not enter the details of a real card. A simulated payment may be declined, in which case you can try again.
            </p>
          </section>

          <section className="terms-section">
            <h2>5. Refunds</h2>
            <p>
              A refund can be requested for a booking with a completed (simulated) payment. The share depends on the notice given before the scheduled time, measured from when the booking was cancelled or, if it has not been cancelled, from when you ask:
            </p>
            <ul>
              <li>24 hours or more: 100% of the amount paid for the booking</li>
              <li>At least 12 but less than 24 hours: 50%</li>
              <li>Less than 12 hours: no refund</li>
              <li>Cancelled by the vendor or an administrator: 100%</li>
            </ul>
            <ul>
              <li>Completed bookings and no-shows cannot be refunded</li>
              <li>Cash on delivery that was never collected has nothing to refund</li>
              <li>Each request is reviewed by an administrator. Approving it cancels the booking if it is still active</li>
              <li>A rejected request can be made again. A booking can only be refunded once</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>6. Reviews and conduct</h2>
            <p>
              You may review a booking once it is completed. You agree not to:
            </p>
            <ul>
              <li>Use the application for anything unlawful</li>
              <li>Post false, abusive or offensive content</li>
              <li>Impersonate another person or business</li>
              <li>Try to access accounts or data that are not yours, or disrupt the application</li>
              <li>Use automated tools against the application without permission</li>
            </ul>
          </section>

          <section className="terms-section">
            <h2>7. Availability</h2>
            <p>
              The application is provided as it is. It may be unavailable, contain errors or be changed, and stored data may be reset.
            </p>
          </section>

          <section className="terms-section">
            <h2>8. Privacy</h2>
            <p>
              The <Link to="/privacy">Privacy Policy</Link> describes what is stored and who can see it.
            </p>
          </section>

          <section className="terms-section">
            <h2>9. Changes to these terms</h2>
            <p>
              If these terms change, the new version will appear on this page.
            </p>
          </section>

          <section className="terms-section">
            <h2>10. Contact</h2>
            <ul>
              {contact.email && <li>Email: <a href={`mailto:${contact.email}`}>{contact.email}</a></li>}
              {contact.phone && <li>Phone: <a href={`tel:${contact.phone.replace(/\s/g, '')}`}>{contact.phone}</a></li>}
              <li>Visit our <Link to="/contact">Contact Page</Link></li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;
