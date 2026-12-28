import React from 'react';
import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';

const SearchFilters = ({
  categories,
  cities,
  clearFilters,
  handleBlur,
  handleKeyPress,
  handleSearch,
  handleSearchChange,
  handleSortChange,
  searchParams,
  setShowFilters,
  showFilters,
  sortBy,
  sortDir,
  sortLoading,
  validationErrors,
}) => (
    <div className="search-filter-section fade-in">
      <form onSubmit={handleSearch} className="search-form">
        <div className="search-inputs">
          <input
            type="text"
            name="keyword"
            placeholder="Search services (e.g., Plumbing, Cleaning)"
            value={searchParams.keyword}
            onChange={handleSearchChange}
            onKeyPress={handleKeyPress}
            aria-label="Search by keyword"
            className="keyword-search"
          />
          <select
            name="category"
            value={searchParams.category}
            onChange={handleSearchChange}
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {searchParams.category && !categories.includes(searchParams.category) && (
              <option value={searchParams.category}>{searchParams.category}</option>
            )}
            {categories.map((cat, index) => (
              <option key={index} value={cat}>{cat}</option>
            ))}
          </select>
          <select
            name="city"
            value={searchParams.city}
            onChange={handleSearchChange}
            aria-label="Filter by city"
          >
            <option value="">All Cities</option>
            {cities.map((city, index) => (
              <option key={index} value={city}>{city}</option>
            ))}
          </select>
          <input
            type="text"
            name="location"
            placeholder="Location or area"
            value={searchParams.location}
            onChange={handleSearchChange}
            onKeyPress={handleKeyPress}
            onBlur={handleBlur}
            aria-label="Search by location or area"
            aria-invalid={!!validationErrors.location}
            aria-describedby={validationErrors.location ? 'location-error' : undefined}
            maxLength="100"
          />
          {validationErrors.location && (
            <span id="location-error" className="validation-error" role="alert">
              {validationErrors.location}
            </span>
          )}
          <button type="submit" className="btn btn-primary" aria-label="Search services">
            Search
          </button>
          <button 
            type="button" 
            className="btn btn-outline"
            onClick={() => setShowFilters(!showFilters)}
            aria-expanded={showFilters}
            aria-controls="filters-panel"
            aria-label={showFilters ? 'Hide filters' : 'Show filters'}
          >
            {showFilters ? 'Hide' : 'Show'} Filters
          </button>
        </div>
      </form>

      {showFilters && (
        <div className="filters-panel" id="filters-panel" role="region" aria-label="Advanced filters">
          <div className="filter-group">
            <label htmlFor="minPrice">Price Range</label>
            <div className="price-inputs">
              <input
                id="minPrice"
                type="number"
                name="minPrice"
                placeholder="Min"
                value={searchParams.minPrice}
                onChange={handleSearchChange}
                onBlur={handleBlur}
                min="0"
                step="1"
                aria-label="Minimum price"
                aria-invalid={!!validationErrors.priceRange}
              />
              <span>to</span>
              <input
                id="maxPrice"
                type="number"
                name="maxPrice"
                placeholder="Max"
                value={searchParams.maxPrice}
                onChange={handleSearchChange}
                onBlur={handleBlur}
                min="0"
                step="1"
                aria-label="Maximum price"
                aria-invalid={!!validationErrors.priceRange}
              />
            </div>
            {validationErrors.priceRange && (
              <span className="validation-error" role="alert">
                {validationErrors.priceRange}
              </span>
            )}
          </div>

          <div className="filter-group">
            <label htmlFor="minRating">Minimum Rating</label>
            <select
              id="minRating"
              name="minRating"
              value={searchParams.minRating}
              onChange={handleSearchChange}
              aria-label="Filter by minimum rating"
            >
              <option value="">Any Rating</option>
              <option value="4">4+ Stars</option>
              <option value="4.5">4.5+ Stars</option>
              <option value="4.8">4.8+ Stars</option>
            </select>
          </div>

          <div className="filter-group">
            <button className="btn btn-outline" onClick={clearFilters} aria-label="Clear all filters">
              Clear All Filters
            </button>
          </div>
        </div>
      )}

      <div className="sort-section" role="toolbar" aria-label="Sort options">
        <span aria-hidden="true">Sort by:</span>
        {sortLoading && <span className="sort-loading-spinner" aria-label="Loading sorted results"></span>}
        <button 
          className={`sort-btn ${sortBy === 'averageRating' ? 'active' : ''}`}
          onClick={() => handleSortChange('averageRating')}
          aria-label={`Sort by rating ${sortBy === 'averageRating' ? (sortDir === 'desc' ? 'descending' : 'ascending') : ''}`}
          aria-pressed={sortBy === 'averageRating'}
        >
          Rating {sortBy === 'averageRating' && (sortDir === 'desc' ? <ArrowDownIcon size={16} aria-label="descending" /> : <ArrowUpIcon size={16} aria-label="ascending" />)}
        </button>
        <button 
          className={`sort-btn ${sortBy === 'price' ? 'active' : ''}`}
          onClick={() => handleSortChange('price')}
          aria-label={`Sort by price ${sortBy === 'price' ? (sortDir === 'desc' ? 'descending' : 'ascending') : ''}`}
          aria-pressed={sortBy === 'price'}
        >
          Price {sortBy === 'price' && (sortDir === 'desc' ? <ArrowDownIcon size={16} aria-label="descending" /> : <ArrowUpIcon size={16} aria-label="ascending" />)}
        </button>
        <button 
          className={`sort-btn ${sortBy === 'serviceName' ? 'active' : ''}`}
          onClick={() => handleSortChange('serviceName')}
          aria-label={`Sort by name ${sortBy === 'serviceName' ? (sortDir === 'desc' ? 'descending' : 'ascending') : ''}`}
          aria-pressed={sortBy === 'serviceName'}
        >
          Name {sortBy === 'serviceName' && (sortDir === 'desc' ? <ArrowDownIcon size={16} aria-label="descending" /> : <ArrowUpIcon size={16} aria-label="ascending" />)}
        </button>
      </div>
    </div>
);

export default SearchFilters;
