import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { categoryAPI } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import './CategoryBrowse.css';
import { ArrowRightIcon, BookOpenIcon, BrushCleaningIcon, BugIcon, CameraIcon, ChevronDownIcon, ClipboardListIcon, DumbbellIcon, Flower2Icon, HammerIcon, PackageIcon, PaintRollerIcon, PanelLeftIcon, PlugIcon, ScissorsIcon, SnowflakeIcon, SparklesIcon, SproutIcon, UtensilsIcon, WrenchIcon, ZapIcon } from 'lucide-react';

/**
 * Category Browse Component
 * Hierarchical category browsing with parent-child relationships
 */
const CategoryBrowse = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedParent, setSelectedParent] = useState(null);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const response = await categoryAPI.getAll();
      setCategories(response.data.data || []);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const getParentCategories = () => {
    return categories.filter(cat => !cat.parent && cat.isActive !== false);
  };

  const getChildCategories = (parentId) => {
    return categories.filter(cat => cat.parent?.id === parentId && cat.isActive !== false);
  };

  const handleCategoryClick = (categoryName) => {
    navigate(`/services?category=${encodeURIComponent(categoryName)}`);
  };

  const onEnterOrSpace = (action) => (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      action();
    }
  };

  if (loading) {
    return (
      <div className="category-browse">
        <LoadingSpinner message="Loading categories..." size="large" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="category-browse">
        <div className="error-container">
          <h2>Unable to Load Categories</h2>
          <p>{error}</p>
          <button onClick={loadCategories} className="btn btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  const parentCategories = getParentCategories();

  return (
    <div className="category-browse">
      <div className="container">
        <div className="category-header">
          <h1>Browse Services by Category</h1>
          <p>Find the perfect service for your needs</p>
        </div>

        {parentCategories.length === 0 ? (
          <div className="empty-state">
            <PanelLeftIcon size={48} />
            <h2>No Categories Available</h2>
            <p>Check back later for service categories</p>
          </div>
        ) : (
          <div className="categories-grid">
            {parentCategories.map(parent => {
              const children = getChildCategories(parent.id);
              const isExpanded = selectedParent === parent.id;

              const CategoryIcon = getCategoryIcon(parent.name);
              return (
                <div 
                  key={parent.id} 
                  className={`category-card ${isExpanded ? 'expanded' : ''}`}
                >
                  <div 
                    className="category-header-section"
                    onClick={() => setSelectedParent(isExpanded ? null : parent.id)}
                    onKeyDown={onEnterOrSpace(() => setSelectedParent(isExpanded ? null : parent.id))}
                    role="button"
                    tabIndex={0}
                    aria-expanded={children.length > 0 ? isExpanded : undefined}
                  >
                    <div className="category-icon">
                      <CategoryIcon size={24} />
                    </div>
                    <div className="category-info">
                      <h3>{parent.name}</h3>
                      {parent.description && (
                        <p className="category-description">{parent.description}</p>
                      )}
                      {children.length > 0 && (
                        <span className="subcategory-count">
                          {children.length} subcategories
                        </span>
                      )}
                    </div>
                    {children.length > 0 && (
                      <div className={`expand-icon ${isExpanded ? 'rotated' : ''}`}>
                        <ChevronDownIcon size={24} />
                      </div>
                    )}
                  </div>

                  {children.length > 0 && isExpanded && (
                    <div className="subcategories">
                      {children.map(child => (
                        <div
                          key={child.id}
                          className="subcategory-item"
                          onClick={() => handleCategoryClick(child.name)}
                          onKeyDown={onEnterOrSpace(() => handleCategoryClick(child.name))}
                          role="button"
                          tabIndex={0}
                        >
                          <div className="subcategory-icon"><ArrowRightIcon size={16} /></div>
                          <div className="subcategory-info">
                            <h4>{child.name}</h4>
                            {child.description && (
                              <p className="subcategory-description">{child.description}</p>
                            )}
                          </div>
                          <div className="browse-arrow">
                            <ArrowRightIcon size={20} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {children.length === 0 && (
                    <button
                      className="btn btn-outline btn-sm view-services-btn"
                      onClick={() => handleCategoryClick(parent.name)}
                    >
                      View Services
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="browse-info">
          <h3>Can't find what you're looking for?</h3>
          <p>Browse all services to search and filter them</p>
          <div className="browse-actions">
            <button 
              className="btn btn-primary"
              onClick={() => navigate('/services')}
            >
              View All Services
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Helper function to get category icon based on name
const getCategoryIcon = (categoryName) => {
  const iconMap = {
    'Cleaning': BrushCleaningIcon,
    'Plumbing': WrenchIcon,
    'Electrical': ZapIcon,
    'Painting': PaintRollerIcon,
    'Carpentry': HammerIcon,
    'Beauty': SparklesIcon,
    'Salon': ScissorsIcon,
    'Spa': Flower2Icon,
    'Fitness': DumbbellIcon,
    'Tutoring': BookOpenIcon,
    'Photography': CameraIcon,
    'Catering': UtensilsIcon,
    'Gardening': SproutIcon,
    'Pest Control': BugIcon,
    'Moving': PackageIcon,
    'Appliance': PlugIcon,
    'AC Repair': SnowflakeIcon,
    'default': ClipboardListIcon
  };

  for (const [key, icon] of Object.entries(iconMap)) {
    if (categoryName.toLowerCase().includes(key.toLowerCase())) {
      return icon;
    }
  }

  return iconMap.default;
};

export default CategoryBrowse;
