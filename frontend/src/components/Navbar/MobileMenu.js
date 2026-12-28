import React from 'react';
import { Link } from 'react-router-dom';
import { BriefcaseIcon, CalendarIcon, ChartNoAxesColumnIncreasingIcon, FileTextIcon, HeartIcon, HouseIcon, LayoutGridIcon, LogInIcon, LogOutIcon, MapPinIcon, SearchIcon, StoreIcon, UploadIcon, UserCheckIcon, UserIcon, UserPlusIcon, UsersIcon } from 'lucide-react';

const MobileMenu = ({
  closeMobileMenu,
  handleLogout,
  handleSearch,
  isActive,
  isAuthenticated,
  mobileMenuRef,
  searchQuery,
  setSearchQuery,
  showMobileMenu,
  userRole,
}) => (
    <>
      {/* Mobile Dropdown Menu */}
      {showMobileMenu && (
        <div className="mobile-menu" ref={mobileMenuRef} id="mobile-menu">
          <div className="mobile-menu-content">
            {isAuthenticated && userRole === 'USER' && (
              <form className="mobile-search" onSubmit={handleSearch}>
                <input
                  type="text"
                  placeholder="Search services..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="mobile-search-input"
                />
                <button type="submit" className="mobile-search-button" aria-label="Search">
                  <SearchIcon size={20} />
                </button>
              </form>
            )}

            {/* Home - only for non-authenticated or USER role */}
            {(!isAuthenticated || userRole === 'USER') && (
              <Link to="/" className={`mobile-menu-item ${isActive('/') ? 'active' : ''}`} onClick={closeMobileMenu}>
                <HouseIcon size={20} />
                Home
              </Link>
            )}

            {/* Services - only for non-authenticated or USER role */}
            {(!isAuthenticated || userRole === 'USER') && (
              <Link to="/services" className={`mobile-menu-item ${isActive('/services') ? 'active' : ''}`} onClick={closeMobileMenu}>
                <BriefcaseIcon size={20} />
                Services
              </Link>
            )}

            {isAuthenticated && (
              <>
                {/* Role-based menu items */}
                {userRole === 'USER' && (
                  <>
                    <Link to="/bookings" className={`mobile-menu-item ${isActive('/bookings') ? 'active' : ''}`} onClick={closeMobileMenu}>
                      <CalendarIcon size={20} />
                      My Bookings
                    </Link>
                    <Link to="/favorites" className={`mobile-menu-item ${isActive('/favorites') ? 'active' : ''}`} onClick={closeMobileMenu}>
                      <HeartIcon size={20} />
                      Favorites
                    </Link>
                    <Link to="/addresses" className={`mobile-menu-item ${isActive('/addresses') ? 'active' : ''}`} onClick={closeMobileMenu}>
                      <MapPinIcon size={20} />
                      My Addresses
                    </Link>
                    <Link to="/become-vendor" className={`mobile-menu-item ${isActive('/become-vendor') ? 'active' : ''}`} onClick={closeMobileMenu}>
                      <StoreIcon size={20} />
                      Become a vendor
                    </Link>
                  </>
                )}

                {userRole === 'VENDOR' && (
                  <>
                    <Link to="/vendor/dashboard" className={`mobile-menu-item ${isActive('/vendor/dashboard') ? 'active' : ''}`} onClick={closeMobileMenu}>
                      <LayoutGridIcon size={20} />
                      Dashboard
                    </Link>
                    <Link to="/vendor/services" className={`mobile-menu-item ${isActive('/vendor/services') ? 'active' : ''}`} onClick={closeMobileMenu}>
                      <FileTextIcon size={20} />
                      My Services
                    </Link>
                    <Link to="/vendor/bookings" className={`mobile-menu-item ${isActive('/vendor/bookings') ? 'active' : ''}`} onClick={closeMobileMenu}>
                      <CalendarIcon size={20} />
                      Bookings
                    </Link>
                    <Link to="/vendor/analytics" className={`mobile-menu-item ${isActive('/vendor/analytics') ? 'active' : ''}`} onClick={closeMobileMenu}>
                      <ChartNoAxesColumnIncreasingIcon size={20} />
                      Analytics
                    </Link>
                  </>
                )}

                {userRole === 'ADMIN' && (
                  <>
                    <Link to="/admin/dashboard" className={`mobile-menu-item ${isActive('/admin/dashboard') ? 'active' : ''}`} onClick={closeMobileMenu}>
                      <LayoutGridIcon size={20} />
                      Dashboard
                    </Link>
                    <Link to="/admin/users" className={`mobile-menu-item ${isActive('/admin/users') ? 'active' : ''}`} onClick={closeMobileMenu}>
                      <UsersIcon size={20} />
                      Manage Users
                    </Link>
                    <Link to="/admin/vendors" className={`mobile-menu-item ${isActive('/admin/vendors') ? 'active' : ''}`} onClick={closeMobileMenu}>
                      <UserCheckIcon size={20} />
                      Manage Vendors
                    </Link>
                    <Link to="/admin/services" className={`mobile-menu-item ${isActive('/admin/services') ? 'active' : ''}`} onClick={closeMobileMenu}>
                      <BriefcaseIcon size={20} />
                      Manage Services
                    </Link>
                    <Link to="/admin/import" className={`mobile-menu-item ${isActive('/admin/import') ? 'active' : ''}`} onClick={closeMobileMenu}>
                      <UploadIcon size={20} />
                      CSV Import
                    </Link>

                  </>
                )}

                <Link to="/profile" className={`mobile-menu-item ${isActive('/profile') ? 'active' : ''}`} onClick={closeMobileMenu}>
                  <UserIcon size={20} />
                  Profile
                </Link>

                <div className="mobile-menu-divider"></div>

                <button onClick={handleLogout} className="mobile-menu-item logout-item">
                  <LogOutIcon size={20} />
                  Logout
                </button>
              </>
            )}

            {!isAuthenticated && (
              <>
                <Link to="/login" className="mobile-menu-item" onClick={closeMobileMenu}>
                  <LogInIcon size={20} />
                  Login
                </Link>
                <Link to="/register" className="mobile-menu-item" onClick={closeMobileMenu}>
                  <UserPlusIcon size={20} />
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
);

export default MobileMenu;
