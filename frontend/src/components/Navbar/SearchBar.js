import React from 'react';
import { BriefcaseIcon, ClockIcon, SearchIcon, TrendingUpIcon, XIcon } from 'lucide-react';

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
                <XIcon size={16} />
              </button>
            )}
            <button type="submit" className="search-button" aria-label="Search for services">
              <SearchIcon size={20} aria-hidden="true" />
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
                      <BriefcaseIcon size={16} className="suggestion-icon" />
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
                      <ClockIcon size={16} className="suggestion-icon history-icon" />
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
                      <TrendingUpIcon size={16} className="suggestion-icon trending-icon" />
                      <span>{item}</span>
                    </div>
                  ))}
                </>
              )}

              {!isSearching && suggestions.length === 0 && searchQuery.trim().length >= 2 && (
                <div className="suggestion-empty">
                  <SearchIcon size={48} />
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
