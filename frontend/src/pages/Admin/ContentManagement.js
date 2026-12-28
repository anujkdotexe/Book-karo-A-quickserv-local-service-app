import React from 'react';
import { useNavigate } from 'react-router-dom';
import './ContentManagement.css';
import { CircleQuestionMarkIcon, FilePlusIcon, ImageIcon, MegaphoneIcon, SettingsIcon, TagIcon } from 'lucide-react';

const ContentManagement = () => {
  const navigate = useNavigate();

  const contentItems = [
    {
      title: 'Functionality Management',
      description: 'Configure contact info and service fees',
      icon: (
        <SettingsIcon size={48} />
      ),
      path: '/admin/functionality-management',
      color: 'primary'
    },
    {
      title: 'Announcements',
      description: 'Manage system announcements and notifications',
      icon: (
        <MegaphoneIcon size={48} />
      ),
      path: '/admin/announcements',
      color: 'primary'
    },
    {
      title: 'Ads Management',
      description: 'Manage promotional banners and advertisements',
      icon: (
        <ImageIcon size={48} />
      ),
      path: '/admin/banners',
      color: 'success'
    },
    {
      title: 'FAQs',
      description: 'Manage frequently asked questions',
      icon: (
        <CircleQuestionMarkIcon size={48} />
      ),
      path: '/admin/faqs',
      color: 'warning'
    },
    {
      title: 'Coupons',
      description: 'Create and manage discount coupons',
      icon: (
        <TagIcon size={48} />
      ),
      path: '/admin/coupons',
      color: 'info'
    },
    {
      title: 'Audit Logs',
      description: 'View system activity and audit trail',
      icon: (
        <FilePlusIcon size={48} />
      ),
      path: '/admin/audit-logs',
      color: 'danger'
    }
  ];

  return (
    <div className="content-management">
      <div className="content-header">
        <h1>Content Management</h1>
        <p>Manage platform content, announcements, and promotional materials</p>
      </div>

      <div className="content-stats-grid">
        {contentItems.map((item, index) => (
          <div 
            key={index} 
            className={`content-stat-card ${item.color} clickable`}
            onClick={() => navigate(item.path)}
          >
            <div className="stat-icon">
              {item.icon}
            </div>
            <div className="stat-content">
              <h2>{item.title}</h2>
              <p>{item.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ContentManagement;
