import React from 'react';
import { Link } from 'react-router-dom';
import { useContactInfo } from '../../services/settingsAPI';
import './Footer.css';
import { BriefcaseIcon, CalendarIcon, HouseIcon, MailIcon, PhoneIcon, UserIcon } from 'lucide-react';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const contactInfo = useContactInfo();

  return (
    <footer className="footer">
      <div className="footer-container container">
        <div className="footer-section">
          <h3 className="footer-title">BOOK-KARO</h3>
          <p className="footer-description">
            Your trusted service marketplace platform. 
            Book services easily and securely.
          </p>
        </div>

        <div className="footer-section">
          <h4 className="footer-heading">Quick Links</h4>
          <ul className="footer-links">
            <li>
              <Link to="/">
                <HouseIcon size={16} />
                Home
              </Link>
            </li>
            <li>
              <Link to="/services">
                <BriefcaseIcon size={16} />
                Services
              </Link>
            </li>
            <li>
              <Link to="/bookings">
                <CalendarIcon size={16} />
                Bookings
              </Link>
            </li>
            <li>
              <Link to="/profile">
                <UserIcon size={16} />
                Profile
              </Link>
            </li>
          </ul>
        </div>

        <div className="footer-section">
          <h4 className="footer-heading">Support</h4>
          <ul className="footer-links">
            <li><Link to="/faq">FAQ</Link></li>
            <li><Link to="/help">Help Center</Link></li>
            <li><Link to="/contact">Contact Us</Link></li>
            <li><Link to="/terms">Terms of Service</Link></li>
            <li><Link to="/privacy">Privacy Policy</Link></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4 className="footer-heading">Connect</h4>
          <div className="footer-contact">
            {contactInfo.email && (
              <p className="footer-text">
                <MailIcon size={16} style={{marginRight: '8px', verticalAlign: 'middle'}} />
                <a href={`mailto:${contactInfo.email}`} className="footer-link">{contactInfo.email}</a>
              </p>
            )}
            {contactInfo.phone && (
              <p className="footer-text">
                <PhoneIcon size={16} style={{marginRight: '8px', verticalAlign: 'middle'}} />
                <a href={`tel:${contactInfo.phone.replace(/\s/g, '')}`} className="footer-link">{contactInfo.phone}</a>
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container">
          <p>&copy; {currentYear} BOOK-KARO. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
