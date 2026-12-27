import React from 'react';
import { Link } from 'react-router-dom';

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
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
          <circle cx="12" cy="7" r="4"></circle>
        </svg>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{marginLeft: '4px'}} aria-hidden="true">
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>

      {showProfileMenu && (
        <div className="profile-menu" role="menu" aria-label="Profile menu options">
          <Link 
            to="/profile" 
            className="profile-menu-item"
            onClick={() => setShowProfileMenu(false)}
            role="menuitem"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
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
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                My Bookings
              </Link>
              <Link 
                to="/addresses" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                My Addresses
              </Link>
              <Link 
                to="/favorites" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
                Favorites
              </Link>
              <Link 
                to="/become-vendor" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M3 9l1-5h16l1 5"></path>
                  <path d="M5 9v11h14V9"></path>
                </svg>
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
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="3" width="7" height="7"></rect>
                  <rect x="14" y="3" width="7" height="7"></rect>
                  <rect x="14" y="14" width="7" height="7"></rect>
                  <rect x="3" y="14" width="7" height="7"></rect>
                </svg>
                Dashboard
              </Link>
              <Link 
                to="/vendor/services" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                  <polyline points="14 2 14 8 20 8"></polyline>
                  <line x1="16" y1="13" x2="8" y2="13"></line>
                  <line x1="16" y1="17" x2="8" y2="17"></line>
                </svg>
                My Services
              </Link>
              <Link 
                to="/vendor/bookings" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                Bookings
              </Link>
              <Link 
                to="/vendor/analytics" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <line x1="12" y1="20" x2="12" y2="10"></line>
                  <line x1="18" y1="20" x2="18" y2="4"></line>
                  <line x1="6" y1="20" x2="6" y2="16"></line>
                </svg>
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
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="3" width="7" height="7"></rect>
                  <rect x="14" y="3" width="7" height="7"></rect>
                  <rect x="14" y="14" width="7" height="7"></rect>
                  <rect x="3" y="14" width="7" height="7"></rect>
                </svg>
                Dashboard
              </Link>
              <Link 
                to="/admin/analytics" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <line x1="12" y1="20" x2="12" y2="10"></line>
                  <line x1="18" y1="20" x2="18" y2="4"></line>
                  <line x1="6" y1="20" x2="6" y2="16"></line>
                </svg>
                Platform Analytics
              </Link>
              <Link 
                to="/admin/users" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                </svg>
                Manage Users
              </Link>
              <Link 
                to="/admin/vendors" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="8.5" cy="7" r="4"></circle>
                  <polyline points="17 11 19 13 23 9"></polyline>
                </svg>
                Manage Vendors
              </Link>
              <Link 
                to="/admin/services" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                  <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
                </svg>
                Manage Services
              </Link>
              <Link 
                to="/admin/content" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                  <polyline points="14 2 14 8 20 8"></polyline>
                  <line x1="16" y1="13" x2="8" y2="13"></line>
                  <line x1="16" y1="17" x2="8" y2="17"></line>
                  <polyline points="10 9 9 9 8 9"></polyline>
                </svg>
                Content Management
              </Link>
              <Link 
                to="/admin/import" 
                className="profile-menu-item"
                onClick={() => setShowProfileMenu(false)}
                role="menuitem"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="17 8 12 3 7 8"></polyline>
                  <line x1="12" y1="3" x2="12" y2="15"></line>
                </svg>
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
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
            Logout
          </button>
        </div>
      )}
    </div>
);

export default ProfileMenu;
