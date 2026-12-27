import React from 'react';
import { Link } from 'react-router-dom';
import { useContactInfo } from '../../services/settingsAPI';
import './TermsOfService.css';

const PrivacyPolicy = () => {
  const contact = useContactInfo();

  return (
    <div className="privacy-page">
      <div className="container">
        <div className="privacy-header">
          <Link to="/" className="back-link">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            Back to Home
          </Link>
          <h1>Privacy Policy</h1>
          <p className="privacy-date">Last Updated: December 27, 2026</p>
        </div>

        <div className="privacy-content">
          <section className="privacy-section">
            <h2>1. About this policy</h2>
            <p>
              This policy describes what BOOK-KARO stores when you use it, where it is kept and who can see it. BOOK-KARO is a service booking application in which payments are simulated: no money is charged or transferred.
            </p>
          </section>

          <section className="privacy-section">
            <h2>2. Information stored on the server</h2>
            <h3>Account and profile</h3>
            <ul>
              <li>Name, email address and phone number</li>
              <li>Password, stored only as a BCrypt hash</li>
              <li>Address, city, state, pincode and any map coordinates you provide</li>
              <li>Profile picture, if you upload one</li>
              <li>Account role and notification preferences</li>
            </ul>
            <h3>Your activity</h3>
            <ul>
              <li>Saved addresses, cart, favorites, bookings and booking notes</li>
              <li>Reviews and ratings you write</li>
              <li>Simulated payment records: amount, method, status and a generated transaction reference</li>
              <li>Refund requests and the reasons you give</li>
              <li>Notifications addressed to you</li>
              <li>Messages sent through the contact form, with your name, email, phone and IP address</li>
            </ul>
            <h3>Vendors</h3>
            <ul>
              <li>Business name, contact person, phone, email, address, category, description and experience</li>
              <li>Services offered, working hours and replies to reviews</li>
            </ul>
            <h3>Technical records</h3>
            <ul>
              <li>Searches, with the signed-in account if any, IP address and browser identifier</li>
              <li>An audit log of actions such as creating or changing bookings, which can include IP address and browser identifier</li>
            </ul>
          </section>

          <section className="privacy-section">
            <h2>3. Simulated payments</h2>
            <p>
              The payment screen is a simulation. Card details typed there are sent to the BOOK-KARO server with your checkout request and are not saved in the payment record. Do not enter the details of a real card.
            </p>
          </section>

          <section className="privacy-section">
            <h2>4. Information stored in your browser</h2>
            <p>
              BOOK-KARO uses your browser&apos;s local storage and session storage for the following. The application does not include advertising or analytics trackers.
            </p>
            <ul>
              <li>Your sign-in token and basic account details, until you sign out or the session expires</li>
              <li>Your email address, if you choose to be remembered on the sign-in page</li>
              <li>Cart contents, favorite services, service search filters and sorting</li>
              <li>Your recent searches</li>
              <li>A temporary checkout reference that stops the same order being placed twice</li>
            </ul>
            <p>
              Clearing your browser data removes these items.
            </p>
          </section>

          <section className="privacy-section">
            <h2>5. How the information is used</h2>
            <ul>
              <li>To create your account and keep you signed in</li>
              <li>To arrange bookings between customers and vendors and record their status and refunds</li>
              <li>To show in-app notifications and reviews</li>
              <li>To respond to contact messages</li>
              <li>To limit abuse, investigate problems and show platform statistics to administrators</li>
            </ul>
          </section>

          <section className="privacy-section">
            <h2>6. Who can see it</h2>
            <ul>
              <li><strong>Vendors</strong> see the details needed to carry out bookings for their services, including your name, contact details and service address</li>
              <li><strong>Administrators</strong> can see and manage accounts, vendors, services, bookings, refunds, reviews and audit logs</li>
              <li><strong>Other visitors</strong> can see published services, vendor business information and reviews, including the name shown on a review</li>
            </ul>
          </section>

          <section className="privacy-section">
            <h2>7. Security</h2>
            <p>
              Passwords are hashed, signing in uses expiring tokens and access is limited by role. No system is completely secure, so avoid storing anything you would not want exposed, and use a password you do not use elsewhere.
            </p>
          </section>

          <section className="privacy-section">
            <h2>8. Your choices</h2>
            <ul>
              <li>View and correct your details on your profile page</li>
              <li>Manage saved addresses and favorites from your account</li>
              <li>Clear your recent searches from the search box</li>
              <li>Ask for your account to be deactivated or for other help with your data through the <Link to="/contact">Contact Page</Link></li>
            </ul>
            <p>
              Deactivating an account stops it being used to sign in. It does not by itself erase booking, payment or audit records.
            </p>
          </section>

          <section className="privacy-section">
            <h2>9. Changes to this policy</h2>
            <p>
              If the policy changes, the new version will appear on this page.
            </p>
          </section>

          <section className="privacy-section">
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

export default PrivacyPolicy;
