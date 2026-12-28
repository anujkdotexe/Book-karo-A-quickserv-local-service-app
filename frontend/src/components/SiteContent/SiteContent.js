import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { cached } from '../../services/cache';
import { useAuth } from '../../context/AuthContext';
import './SiteContent.css';
import { XIcon } from 'lucide-react';

const AUDIENCE_BY_ROLE = { USER: 'USERS', VENDOR: 'VENDORS', ADMIN: 'ADMINS' };

// The public endpoints do not filter every case, so check the schedule here as well
const isCurrent = (item) => {
  const now = new Date();
  return item.isActive !== false
    && (!item.startsAt || new Date(item.startsAt) <= now)
    && (!item.endsAt || new Date(item.endsAt) >= now);
};

const usePublicContent = (path, params) => {
  const [items, setItems] = useState([]);
  const query = JSON.stringify(params || {});

  useEffect(() => {
    let active = true;
    cached(`content:${path}:${query}`, () => api.get(path, { params: JSON.parse(query) }), 60 * 1000)
      .then((response) => { if (active) setItems((response.data?.data || []).filter(isCurrent)); })
      .catch(() => {}); // Optional content: the page works without it
    return () => { active = false; };
  }, [path, query]);

  return items;
};

export const Announcements = () => {
  const { user } = useAuth();
  const audience = AUDIENCE_BY_ROLE[user?.role] || 'ALL';
  const items = usePublicContent('/public/content/announcements', { role: audience });
  const [dismissed, setDismissed] = useState([]);

  const visible = items.filter((item) =>
    !dismissed.includes(item.id) && (!item.audience || item.audience === 'ALL' || item.audience === audience));

  if (visible.length === 0) return null;

  return (
    <div className="site-announcements container">
      {visible.map((item) => (
        <div key={item.id} className={`site-announcement ${item.announcementType?.toLowerCase() || 'info'}`}>
          <div>
            <strong>{item.title}</strong>
            <p>{item.content}</p>
          </div>
          <button type="button" aria-label="Dismiss announcement" onClick={() => setDismissed((ids) => [...ids, item.id])}>
            <XIcon size={20} />
          </button>
        </div>
      ))}
    </div>
  );
};

export const BANNER_POSITIONS = [
  { value: 'HOME_TOP', label: 'Home - top' },
  { value: 'HOME_MIDDLE', label: 'Home - middle' },
  { value: 'HOME_BOTTOM', label: 'Home - bottom' },
  { value: 'SERVICES_TOP', label: 'Services - top' },
];

// A banner with no position, or one this site does not show, goes to the top of the home page
const positionOf = (banner) =>
  BANNER_POSITIONS.some(({ value }) => value === banner.position) ? banner.position : 'HOME_TOP';

export const Banners = ({ position = 'HOME_TOP' }) => {
  const items = usePublicContent('/public/content/banners')
    .filter((banner) => positionOf(banner) === position);

  if (items.length === 0) return null;

  return (
    <div className="site-banners container">
      {items.map((banner) => {
        const image = <img src={banner.imageUrl} alt={banner.title} loading="lazy" />;
        // Only http(s) links, so a stored javascript: URL is never rendered
        const isLink = /^https?:\/\//i.test(banner.linkUrl || '');
        return isLink ? (
          <a key={banner.id} href={banner.linkUrl} target={banner.target === '_blank' ? '_blank' : '_self'} rel="noopener noreferrer">{image}</a>
        ) : (
          <div key={banner.id}>{image}</div>
        );
      })}
    </div>
  );
};
