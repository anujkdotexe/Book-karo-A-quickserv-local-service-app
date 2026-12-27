import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { serviceAPI, favoriteAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../components/Modal/Modal';
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb';
import { Banners } from '../../components/SiteContent/SiteContent';
import './Services.css';
import SearchFilters from './components/SearchFilters';
import ServiceResults from './components/ServiceResults';

const EMPTY_FILTERS = {
  category: '',
  city: '',
  location: '',
  keyword: '',
  minPrice: '',
  maxPrice: '',
  minRating: '',
};

// A search or category in the URL replaces the saved filters
const filtersFromUrl = (urlParams) => {
  const keyword = urlParams.get('search') || '';
  const category = urlParams.get('category') || '';
  return keyword || category ? { ...EMPTY_FILTERS, keyword, category } : null;
};

const Services = () => {
  const [urlSearchParams] = useSearchParams();
  const modal = useModal();
  const { user } = useAuth();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortLoading, setSortLoading] = useState(false);
  const [error, setError] = useState('');
  const favoritePendingRef = useRef(new Set()); // Track pending favorite operations
  const abortControllerRef = useRef(null); // For cancelling pending requests
  const debounceTimerRef = useRef(null); // For debouncing filter changes
  
  // Load filters from localStorage on mount
  const loadFiltersFromStorage = () => {
    try {
      const savedFilters = localStorage.getItem('serviceFilters');
      if (savedFilters) {
        return { ...EMPTY_FILTERS, ...JSON.parse(savedFilters) };
      }
    } catch (err) {
      localStorage.removeItem('serviceFilters');
    }
    return EMPTY_FILTERS;
  };

  const loadSortFromStorage = () => {
    try {
      const savedSort = localStorage.getItem('serviceSort');
      if (savedSort) {
        const { sortBy, sortDir } = JSON.parse(savedSort);
        return { sortBy: sortBy || 'averageRating', sortDir: sortDir || 'desc' };
      }
    } catch (err) {
    }
    return { sortBy: 'averageRating', sortDir: 'desc' };
  };

  const [searchParams, setSearchParams] = useState(() => filtersFromUrl(urlSearchParams) || loadFiltersFromStorage());
  const savedSort = loadSortFromStorage();
  const [sortBy, setSortBy] = useState(savedSort.sortBy);
  const [sortDir, setSortDir] = useState(savedSort.sortDir);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [categories, setCategories] = useState([]);
  const [cities, setCities] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [validationErrors, setValidationErrors] = useState({});

  // Save filters to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('serviceFilters', JSON.stringify(searchParams));
    } catch (err) {
    }
  }, [searchParams]);

  // Save sort to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('serviceSort', JSON.stringify({ sortBy, sortDir }));
    } catch (err) {
    }
  }, [sortBy, sortDir]);

  // Apply a search or category that arrives while the page is already open
  useEffect(() => {
    const fromUrl = filtersFromUrl(urlSearchParams);
    if (fromUrl) {
      setSearchParams((prev) =>
        prev.keyword === fromUrl.keyword && prev.category === fromUrl.category ? prev : fromUrl);
      setPage(0);
    }
  }, [urlSearchParams]);

  // Helper function to sync favorites to localStorage
  const syncFavoritesToStorage = (favoriteSet) => {
    try {
      localStorage.setItem('favoriteIds', JSON.stringify([...favoriteSet]));
    } catch (e) {
    }
  };

  const fetchFavorites = async () => {
    if (!user) {
      setFavoriteIds(new Set());
      return;
    }
    try {
      const response = await favoriteAPI.getFavorites();
      const favServices = response.data.data || [];
      const ids = new Set(favServices.map(fav => fav.id));
      setFavoriteIds(ids);
      syncFavoritesToStorage(ids);
    } catch (err) {
      try {
        const cached = localStorage.getItem('favoriteIds');
        if (cached) {
          setFavoriteIds(new Set(JSON.parse(cached)));
        } else {
          setFavoriteIds(new Set());
        }
      } catch (e) {
        setFavoriteIds(new Set());
      }
    }
  };

  const fetchCities = async () => {
    try {
      const response = await serviceAPI.getCities();
      setCities(response.data.data || []);
    } catch (err) {
      // Failed to load cities - not critical, continue without city suggestions
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await serviceAPI.getCategories();
      setCategories(response.data.data || []);
    } catch (err) {
      // Failed to load categories - will extract from services instead
    }
  };

  useEffect(() => {
    fetchCities();
    fetchCategories();

    return () => {
      // Clear debounce timer on unmount to prevent memory leak
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      // Optionally clear filters on unmount (disabled by default)
      // localStorage.removeItem('serviceFilters');
    };
  }, []);

  useEffect(() => {
    fetchFavorites();
    // Periodically refresh favorites (reduced frequency to save bandwidth)
    const favoritesRefreshInterval = setInterval(fetchFavorites, 300000);
    return () => clearInterval(favoritesRefreshInterval);
  }, [user]);

  const fetchServices = useCallback(async () => {
    // Cancel any pending request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new AbortController for this request
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setSortLoading(true);
    setLoading(true);
    setError('');
    try {
      const response = await serviceAPI.searchServices(
        searchParams,
        page,
        9,
        sortBy,
        sortDir,
        controller.signal
      );
      
      // Handle both paginated and non-paginated responses
      let servicesList = [];
      if (response.data.data) {
        if (response.data.data.content) {
          // Paginated response
          servicesList = response.data.data.content || [];
          setTotalPages(response.data.data.totalPages || 0);
          setTotalElements(response.data.data.totalElements || servicesList.length);
        } else if (Array.isArray(response.data.data)) {
          // Array response
          servicesList = response.data.data;
          setTotalPages(1);
          setTotalElements(servicesList.length);
        }
      }
      
      setServices(servicesList);
      
      // Extract unique categories from services only if not already loaded
      if (categories.length === 0) {
        const uniqueCategories = [...new Set(servicesList.map(s => s.category).filter(Boolean))];
        setCategories(uniqueCategories);
      }
    } catch (err) {
      // Ignore cancelled requests
      if (controller.signal.aborted) {
        return;
      }
      setError('Failed to load services. Please try again later.');
      setServices([]);
      setTotalPages(0);
    } finally {
      // A newer request owns the loading state
      if (!controller.signal.aborted) {
        setLoading(false);
        setSortLoading(false);
      }
    }
  }, [searchParams, page, sortBy, sortDir]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const handleToggleFavorite = async (e, serviceId) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      modal.warning('Please login to save favorites');
      return;
    }

    // Prevent duplicate requests
    if (favoritePendingRef.current.has(serviceId)) {
      return;
    }
    
    favoritePendingRef.current.add(serviceId);
    
    try {
      if (favoriteIds.has(serviceId)) {
        await favoriteAPI.removeFromFavorites(serviceId);
        setFavoriteIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(serviceId);
          syncFavoritesToStorage(newSet);
          return newSet;
        });
        modal.success('Removed from favorites');
      } else {
        await favoriteAPI.addToFavorites(serviceId);
        setFavoriteIds(prev => {
          const newSet = new Set([...prev, serviceId]);
          syncFavoritesToStorage(newSet);
          return newSet;
        });
        modal.success('Added to favorites');
      }
    } catch (err) {
      modal.error('Failed to update favorites. Please try again.');
    } finally {
      favoritePendingRef.current.delete(serviceId);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    
    // Validate price range
    const minPrice = parseFloat(searchParams.minPrice) || 0;
    const maxPrice = parseFloat(searchParams.maxPrice) || Infinity;
    
    if (minPrice > maxPrice && searchParams.maxPrice !== '') {
      modal.error('Minimum price cannot be greater than maximum price');
      return;
    }
    
    setPage(0);
    fetchServices();
  };

  const handleSearchChange = (e) => {
    const { name, value } = e.target;
    let sanitizedValue = value;
    
    if (name === 'location') {
      sanitizedValue = value.substring(0, 100);
    }
    
    // Validate numeric inputs
    if ((name === 'minPrice' || name === 'maxPrice' || name === 'minRating') && value) {
      // Remove non-numeric characters except decimal point
      sanitizedValue = value.replace(/[^\d.]/g, '');
      // Prevent negative numbers
      if (parseFloat(sanitizedValue) < 0) {
        sanitizedValue = '0';
      }
      // Limit rating to 0-5
      if (name === 'minRating' && parseFloat(sanitizedValue) > 5) {
        sanitizedValue = '5';
      }
    }
    
    // Debounce filter changes to avoid excessive API calls
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    setSearchParams(prevParams => ({
      ...prevParams,
      [name]: sanitizedValue,
    }));
    
    // Debounce page reset and fetch (500ms delay)
    debounceTimerRef.current = setTimeout(() => {
      setPage(0);
    }, 500);
  };

  const handleKeyPress = (e) => {
    // Allow Enter key to submit search from location input
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch(e);
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    const errors = { ...validationErrors };
    
    // Validate price range
    if (name === 'minPrice' || name === 'maxPrice') {
      const minPrice = parseFloat(name === 'minPrice' ? value : searchParams.minPrice) || 0;
      const maxPrice = parseFloat(name === 'maxPrice' ? value : searchParams.maxPrice) || Infinity;
      
      if (searchParams.maxPrice && minPrice > maxPrice) {
        errors.priceRange = 'Minimum price cannot be greater than maximum price';
      } else {
        delete errors.priceRange;
      }
    }
    
    // Validate rating
    if (name === 'minRating' && value) {
      const rating = parseFloat(value);
      if (rating < 0 || rating > 5) {
        errors.minRating = 'Rating must be between 0 and 5';
      } else {
        delete errors.minRating;
      }
    }
    
    // Validate location length
    if (name === 'location' && value && value.length > 100) {
      errors.location = 'Location must be less than 100 characters';
    } else if (name === 'location') {
      delete errors.location;
    }
    
    setValidationErrors(errors);
  };

  const handleSortChange = (newSortBy) => {
    setSortLoading(true);
    if (sortBy === newSortBy) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(newSortBy);
      setSortDir('desc');
    }
  };

  const clearFilters = () => {
    setSearchParams(EMPTY_FILTERS);
    setPage(0);
  };

  if (loading && services.length === 0) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading services...</p>
      </div>
    );
  }

  return (
    <div className="services-page">
      <div className="services-hero">
        <div className="container">
          <h1 className="fade-in">Find Your Perfect Service</h1>
          <p className="fade-in">Browse services and service providers</p>
        </div>
      </div>

      <Banners position="SERVICES_TOP" />

      <div className="container">
        <Breadcrumb customItems={[{ label: 'Services' }]} />
        
        {/* ARIA Live Region for Search Results Announcement */}
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {!loading && !error && services.length > 0 && (
            `Found ${totalElements} services${searchParams.category ? ` in ${searchParams.category}` : ''}${searchParams.city ? ` in ${searchParams.city}` : ''}.`
          )}
          {!loading && !error && services.length === 0 && (
            'No services found matching your criteria.'
          )}
        </div>
        
        <SearchFilters
          categories={categories}
          cities={cities}
          clearFilters={clearFilters}
          handleBlur={handleBlur}
          handleKeyPress={handleKeyPress}
          handleSearch={handleSearch}
          handleSearchChange={handleSearchChange}
          handleSortChange={handleSortChange}
          searchParams={searchParams}
          setShowFilters={setShowFilters}
          showFilters={showFilters}
          sortBy={sortBy}
          sortDir={sortDir}
          sortLoading={sortLoading}
          validationErrors={validationErrors}
        />

        {error && (
          <div className="error-message-card" role="alert">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <h3>Unable to Load Services</h3>
            <p>{error}</p>
            <button onClick={fetchServices} className="btn btn-primary">
              Try Again
            </button>
          </div>
        )}

        <ServiceResults
          cities={cities}
          clearFilters={clearFilters}
          error={error}
          favoriteIds={favoriteIds}
          favoritePendingRef={favoritePendingRef}
          handleToggleFavorite={handleToggleFavorite}
          loading={loading}
          page={page}
          searchParams={searchParams}
          services={services}
          setPage={setPage}
          totalPages={totalPages}
        />
      </div>
    </div>
  );
};

export default Services;
