import React from 'react';

const SearchBar = ({
  clearSearch,
  clearSearchHistory,
  handleKeyDown,
  handleSearch,
  handleSearchChange,
  handleSuggestionClick,
  isAuthenticated,
  isSearching,
  searchHistory,
  searchQuery,
  searchRef,
  selectedSuggestionIndex,
  setSelectedSuggestionIndex,
  setShowSuggestions,
  showSuggestions,
  suggestions,
  trendingSearches,
  userRole,
}) => (
    <>
      {/* Desktop Search - Only for USER role */}
      {isAuthenticated && userRole === 'USER' && (
        <div className="navbar-search-container desktop-only" ref={searchRef}>
          <form className="navbar-search" onSubmit={handleSearch}>
            <input
              type="text"
              placeholder="Search services..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setShowSuggestions(true)}
              className="search-input"
              aria-label="Search services"
              autoComplete="off"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={clearSearch}
                className="clear-search-button"
                aria-label="Clear search"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            )}
            <button type="submit" className="search-button" aria-label="Search for services">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
              </svg>
            </button>
          </form>

          {/* Enhanced Autocomplete Suggestions Dropdown */}
          {showSuggestions && (
            <div className="search-suggestions">
              {isSearching && (
                <div className="suggestion-loading">
                  <div className="loading-spinner"></div>
                  <span>Searching...</span>
                </div>
              )}

              {!isSearching && suggestions.length > 0 && (
                <>
                  <div className="suggestion-section-header">Services</div>
                  {suggestions.map((suggestion, index) => (
                    <div
                      key={suggestion.id || index}
                      className={`suggestion-item ${selectedSuggestionIndex === index ? 'selected' : ''}`}
                      onClick={() => handleSuggestionClick(suggestion)}
                      onMouseEnter={() => setSelectedSuggestionIndex(index)}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="suggestion-icon">
                        <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
                      </svg>
                      <div className="suggestion-content">
                        <span className="suggestion-name">{suggestion.name}</span>
                        {suggestion.category && (
                          <span className="suggestion-category">{suggestion.category}</span>
                        )}
                      </div>
                      {suggestion.price && (
                        <span className="suggestion-price">₹{suggestion.price}</span>
                      )}
                    </div>
                  ))}
                </>
              )}

              {!isSearching && suggestions.length === 0 && searchHistory.length > 0 && (
                <>
                  <div className="suggestion-section-header">
                    Recent Searches
                    <button onClick={clearSearchHistory} className="clear-history-btn">
                      Clear
                    </button>
                  </div>
                  {searchHistory.map((item, index) => (
                    <div
                      key={index}
                      className={`suggestion-item ${selectedSuggestionIndex === index ? 'selected' : ''}`}
                      onClick={() => handleSuggestionClick({ name: item })}
                      onMouseEnter={() => setSelectedSuggestionIndex(index)}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="suggestion-icon history-icon">
                        <circle cx="12" cy="12" r="10"></circle>
                        <polyline points="12 6 12 12 16 14"></polyline>
                      </svg>
                      <span>{item}</span>
                    </div>
                  ))}
                </>
              )}

              {!isSearching && suggestions.length === 0 && searchHistory.length === 0 && trendingSearches.length > 0 && (
                <>
                  <div className="suggestion-section-header">Trending Searches</div>
                  {trendingSearches.map((item, index) => (
                    <div
                      key={index}
                      className={`suggestion-item ${selectedSuggestionIndex === index ? 'selected' : ''}`}
                      onClick={() => handleSuggestionClick({ name: item })}
                      onMouseEnter={() => setSelectedSuggestionIndex(index)}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="suggestion-icon trending-icon">
                        <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                        <polyline points="17 6 23 6 23 12"></polyline>
                      </svg>
                      <span>{item}</span>
                    </div>
                  ))}
                </>
              )}

              {!isSearching && suggestions.length === 0 && searchQuery.trim().length >= 2 && (
                <div className="suggestion-empty">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <circle cx="11" cy="11" r="8"></circle>
                    <path d="m21 21-4.35-4.35"></path>
                  </svg>
                  <p>No services found for "{searchQuery}"</p>
                  <small>Try different keywords or browse categories</small>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </>
);

export default SearchBar;
