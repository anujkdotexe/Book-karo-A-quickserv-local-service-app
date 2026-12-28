import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarIcon, ChartNoAxesColumnIncreasingIcon, ChevronDownIcon, ClockIcon, FileTextIcon, HeartIcon, LogOutIcon, MapPinIcon, StarIcon, StoreIcon, UploadIcon, UserIcon } from 'lucide-react';

const ProfileMenu = ({
  handleLogout,
  profileMenuRef,
  setShowProfileMenu,
  showProfileMenu,
  user,
  userRole,
}) => {
  const close = () => setShowProfileMenu(false);
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ');
  const initials = [user?.firstName, user?.lastName].map(part => part?.[0] || '').join('').toUpperCase();

  return (
    <div className="profile-dropdown" ref={profileMenuRef}>
      <button
        type="button"
        className="profile-button"
        onClick={() => setShowProfileMenu(!showProfileMenu)}
        aria-label={`Account menu${name ? ` for ${name}` : ''}`}
        aria-expanded={showProfileMenu}
      >
        <span className="profile-avatar" aria-hidden="true">{initials || <UserIcon size={20} />}</span>
        <ChevronDownIcon size={16} className="profile-chevron" aria-hidden="true" />
      </button>

      {showProfileMenu && (
        <div className="profile-menu">
          <div className="profile-menu-header">
            <strong>{name || 'My account'}</strong>
            <span>{user?.email}</span>
          </div>
          <Link to="/profile" className="profile-menu-item" onClick={close}>
            <UserIcon size={20} aria-hidden="true" />
            Profile
          </Link>
          {userRole === 'USER' && (
            <>
              <Link to="/bookings" className="profile-menu-item" onClick={close}>
                <CalendarIcon size={20} aria-hidden="true" />
                My Bookings
              </Link>
              <Link to="/addresses" className="profile-menu-item" onClick={close}>
                <MapPinIcon size={20} aria-hidden="true" />
                My Addresses
              </Link>
              <Link to="/favorites" className="profile-menu-item" onClick={close}>
                <HeartIcon size={20} aria-hidden="true" />
                Favorites
              </Link>
              <Link to="/become-vendor" className="profile-menu-item" onClick={close}>
                <StoreIcon size={20} aria-hidden="true" />
                Become a vendor
              </Link>
            </>
          )}
          {userRole === 'VENDOR' && (
            <>
              <Link to="/vendor/availability" className="profile-menu-item" onClick={close}>
                <ClockIcon size={20} aria-hidden="true" />
                Availability
              </Link>
              <Link to="/vendor/reviews" className="profile-menu-item" onClick={close}>
                <StarIcon size={20} aria-hidden="true" />
                Reviews
              </Link>
            </>
          )}
          {userRole === 'ADMIN' && (
            <>
              <Link to="/admin/analytics" className="profile-menu-item" onClick={close}>
                <ChartNoAxesColumnIncreasingIcon size={20} aria-hidden="true" />
                Platform Analytics
              </Link>
              <Link to="/admin/content" className="profile-menu-item" onClick={close}>
                <FileTextIcon size={20} aria-hidden="true" />
                Content Management
              </Link>
              <Link to="/admin/import" className="profile-menu-item" onClick={close}>
                <UploadIcon size={20} aria-hidden="true" />
                CSV Import
              </Link>
            </>
          )}
          <div className="profile-menu-divider" role="separator"></div>
          <button type="button" onClick={handleLogout} className="profile-menu-item logout-item">
            <LogOutIcon size={20} aria-hidden="true" />
            Log out
          </button>
        </div>
      )}
    </div>
  );
};

export default ProfileMenu;
