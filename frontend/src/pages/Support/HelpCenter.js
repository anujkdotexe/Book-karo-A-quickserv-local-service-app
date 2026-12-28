import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Support.css';
import { CalendarIcon, ChevronRightIcon, CreditCardIcon, FileIcon, InfoIcon, MessageSquareIcon, SearchIcon, ShieldIcon, UserIcon, UsersIcon } from 'lucide-react';

const HelpCenter = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const helpTopics = [
    {
      title: 'Getting Started',
      icon: (
        <InfoIcon size={24} />
      ),
      description: 'Learn how to create an account, browse services, and make your first booking',
      links: [
        { text: 'Creating an Account', to: '/register' },
        { text: 'Browsing Services', to: '/services' },
        { text: 'Making a Booking', to: '/services' }
      ]
    },
    {
      title: 'Managing Bookings',
      icon: (
        <CalendarIcon size={24} />
      ),
      description: 'Track, modify, and cancel your service bookings',
      links: [
        { text: 'Viewing Bookings', to: '/bookings' },
        { text: 'Cancelling a Booking', to: '/bookings' },
        { text: 'Rescheduling Services', to: '/faq?q=reschedul' }
      ]
    },
    {
      title: 'Account & Profile',
      icon: (
        <UserIcon size={24} />
      ),
      description: 'Update personal information, manage addresses, and account settings',
      links: [
        { text: 'Updating Profile', to: '/profile' },
        { text: 'Managing Addresses', to: '/addresses' },
        { text: 'Password Reset', to: '/forgot-password' }
      ]
    },
    {
      title: 'Payments & Pricing',
      icon: (
        <CreditCardIcon size={24} />
      ),
      description: 'Understand pricing, payment methods, and billing',
      links: [
        { text: 'Payment Methods', to: '/faq?q=payment' },
        { text: 'Understanding Pricing', to: '/faq?q=pric' },
        { text: 'Refund Policy', to: '/faq?q=refund' }
      ]
    },
    {
      title: 'Service Providers',
      icon: (
        <UsersIcon size={24} />
      ),
      description: 'Information about service providers, ratings and reviews',
      links: [
        { text: 'Provider Verification', to: '/faq?q=verif' },
        { text: 'Rating & Reviews', to: '/faq?q=review' },
        { text: 'Service Quality', to: '/faq?q=quality' }
      ]
    },
    {
      title: 'Safety & Security',
      icon: (
        <ShieldIcon size={24} />
      ),
      description: 'Learn about our safety measures and data protection policies',
      links: [
        { text: 'Data Privacy', to: '/privacy' },
        { text: 'Safety Guidelines', to: '/terms' },
        { text: 'Reporting Issues', to: '/contact' }
      ]
    }
  ];

  const quickActions = [
    {
      title: 'Browse Services',
      description: 'Explore available services in your area',
      link: '/services',
      icon: (
        <SearchIcon size={24} />
      )
    },
    {
      title: 'My Bookings',
      description: 'View and manage your bookings',
      link: '/bookings',
      icon: (
        <FileIcon size={24} />
      )
    },
    {
      title: 'Contact Support',
      description: 'Get in touch with our team',
      link: '/contact',
      icon: (
        <MessageSquareIcon size={24} />
      )
    }
  ];

  const term = query.trim().toLowerCase();
  const visibleTopics = helpTopics.filter((topic) => !term || [
    topic.title, topic.description, ...topic.links.map((link) => link.text)
  ].some((text) => text.toLowerCase().includes(term)));

  const handleSearch = (e) => {
    e.preventDefault();
    if (term) navigate(`/faq?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div className="support-page">
      <div className="container">
        <div className="support-container fade-in">
          <div className="support-header">
            <h1>Help Center</h1>
            <p>Find guides, tutorials, and answers to common questions</p>
          </div>

          <form className="help-search" onSubmit={handleSearch} role="search">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search help"

              placeholder="Search for help articles..."
              className="help-search-input"
            />
            <button type="submit" className="help-search-btn" aria-label="Search FAQs">
              <SearchIcon size={20} />
            </button>
          </form>

          {visibleTopics.length === 0 && <p>No topics match. Press search to look through the FAQs.</p>}

          <div className="help-topics">
            {visibleTopics.map((topic, index) => (
              <div key={index} className="help-topic-card">
                <div className="help-topic-icon">{topic.icon}</div>
                <h3>{topic.title}</h3>
                <p>{topic.description}</p>
                <ul className="help-links">
                  {topic.links.map((link, linkIndex) => (
                    <li key={linkIndex}>
                      <Link to={link.to}>{link.text}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="quick-actions-section">
            <h2>Quick Actions</h2>
            <div className="quick-actions">
              {quickActions.map((action, index) => (
                <Link key={index} to={action.link} className="quick-action-card">
                  <div className="quick-action-icon">{action.icon}</div>
                  <div className="quick-action-content">
                    <h4>{action.title}</h4>
                    <p>{action.description}</p>
                  </div>
                  <ChevronRightIcon size={20} />
                </Link>
              ))}
            </div>
          </div>

          <div className="help-footer">
            <h3>Still need help?</h3>
            <p>Can't find what you're looking for? Our support team is here to help!</p>
            <div className="help-footer-actions">
              <Link to="/faq" className="btn btn-outline">View FAQs</Link>
              <Link to="/contact" className="btn btn-primary">Contact Support</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpCenter;
