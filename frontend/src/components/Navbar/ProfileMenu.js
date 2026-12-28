import React from 'react';
import { Link } from 'react-router-dom';
import { BriefcaseIcon, CalendarIcon, ChartNoAxesColumnIncreasingIcon, ChevronDownIcon, FileTextIcon, HeartIcon, LayoutGridIcon, LogOutIcon, MapPinIcon, StoreIcon, UploadIcon, UserCheckIcon, UserIcon, UsersIcon } from 'lucide-react';

const ProfileMenu = ({
  handleLogout,
  profileMenuRef,
  setShowProfileMenu,
  showProfileMenu,
  userRole,
}) => (
    <div className="profile-dropdown" ref={profileMenuRef}>
      <button 
        className="profile-button"
        onClick={() => setShowProfileMenu(!showProfileMenu)}
        aria-label="Open profile menu"
        aria-expanded={showProfileMenu}
        aria-haspopup="true"
      >
        <UserIcon size={24} aria-hidden="true" />
        <ChevronDownIcon size={16} style={{marginLeft: '4px'}} aria-hidden="true" />
      </button>

      {showProfileMenu && (
        <div className="profile-menu" role="menu" aria-label="Profile menu options">
          <Link 
            to="/profile" 
            className="profile-menu-item"
            onClick={() => setShowProfileMenu(false)}
            role="menuitem"
          >
            <UserIcon size={20} aria-hidden="true" />
            Edit Profile
          </Link>

          {/* Role-based menu items */}
          {userRole === 'USER' && (
            <>
              <Link 
                to="/bookings" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <CalendarIcon size={20} aria-hidden="true" />
                My Bookings
              </Link>
              <Link 
                to="/addresses" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <MapPinIcon size={20} aria-hidden="true" />
                My Addresses
              </Link>
              <Link 
                to="/favorites" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <HeartIcon size={20} aria-hidden="true" />
                Favorites
              </Link>
              <Link 
                to="/become-vendor" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <StoreIcon size={20} aria-hidden="true" />
                Become a vendor
              </Link>
            </>
          )}

          {userRole === 'VENDOR' && (
            <>
              <Link 
                to="/vendor/dashboard" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <LayoutGridIcon size={20} aria-hidden="true" />
                Dashboard
              </Link>
              <Link 
                to="/vendor/services" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <FileTextIcon size={20} aria-hidden="true" />
                My Services
              </Link>
              <Link 
                to="/vendor/bookings" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <CalendarIcon size={20} aria-hidden="true" />
                Bookings
              </Link>
              <Link 
                to="/vendor/analytics" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <ChartNoAxesColumnIncreasingIcon size={20} aria-hidden="true" />
                Analytics
              </Link>
            </>
          )}

          {userRole === 'ADMIN' && (
            <>
              <Link 
                to="/admin/dashboard" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <LayoutGridIcon size={20} aria-hidden="true" />
                Dashboard
              </Link>
              <Link 
                to="/admin/analytics" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <ChartNoAxesColumnIncreasingIcon size={20} aria-hidden="true" />
                Platform Analytics
              </Link>
              <Link 
                to="/admin/users" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <UsersIcon size={20} aria-hidden="true" />
                Manage Users
              </Link>
              <Link 
                to="/admin/vendors" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <UserCheckIcon size={20} aria-hidden="true" />
                Manage Vendors
              </Link>
              <Link 
                to="/admin/services" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <BriefcaseIcon size={20} aria-hidden="true" />
                Manage Services
              </Link>
              <Link 
                to="/admin/content" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <FileTextIcon size={20} aria-hidden="true" />
                Content Management
              </Link>
              <Link 
                to="/admin/import" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <UploadIcon size={20} aria-hidden="true" />
                CSV Import
              </Link>

            </>
          )}

          <div className="profile-menu-divider" role="separator"></div>
          <button 
            onClick={handleLogout}
            className="profile-menu-item logout-item"
            role="menuitem"
            aria-label="Log out of account"
          >
            <LogOutIcon size={20} aria-hidden="true" />
            Logout
          </button>
        </div>
      )}
    </div>
);

export default ProfileMenu;
