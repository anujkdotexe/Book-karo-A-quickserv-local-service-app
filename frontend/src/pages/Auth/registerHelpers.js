export const commonDomains = ['gmail.com', 'yahoo.co.in', 'yahoo.com', 'hotmail.com', 'outlook.com', 'rediffmail.com'];

// Sanitize input to prevent XSS and injection attacks
export const sanitizeInput = (input, type = 'text') => {
  if (!input) return '';
  
  // No trim here: this runs on every keystroke, so it would block spaces. Submit trims.
  let sanitized = input;
  
  // Remove any HTML tags
  sanitized = sanitized.replace(/<[^>]*>/g, '');
  
  // Remove script tags and event handlers
  sanitized = sanitized.replace(/javascript:/gi, '');
  sanitized = sanitized.replace(/on\w+\s*=/gi, '');
  
  switch (type) {
    case 'name':
      // Only allow letters, spaces, hyphens, apostrophes (for Indian names)
      sanitized = sanitized.replace(/[^a-zA-Z\s\-'.]/g, '');
      // Limit to 50 characters
      sanitized = sanitized.substring(0, 50);
      break;
    
    case 'address':
      // Allow alphanumeric, spaces, common punctuation
      sanitized = sanitized.replace(/[^a-zA-Z0-9\s,.\-#/()]/g, '');
      // Limit to 100 characters
      sanitized = sanitized.substring(0, 100);
      break;
    
    case 'city':
    case 'state':
      // Only allow letters and spaces (Indian cities/states)
      sanitized = sanitized.replace(/[^a-zA-Z\s]/g, '');
      // Limit to 50 characters
      sanitized = sanitized.substring(0, 50);
      break;
    
    case 'postalCode':
      // Only allow digits for Indian PIN codes
      sanitized = sanitized.replace(/\D/g, '');
      // Limit to 6 digits
      sanitized = sanitized.substring(0, 6);
      break;
    
    case 'email':
      // Remove whitespace and limit to 100 characters
      sanitized = sanitized.replace(/\s/g, '').toLowerCase();
      sanitized = sanitized.substring(0, 100);
      break;
    
    case 'password':
      // Limit password to 64 characters (security best practice)
      sanitized = input.substring(0, 64); // Passwords are kept as typed
      break;
    
    default:
      sanitized = sanitized.substring(0, 100);
  }
  
  return sanitized;
};

// Calculate password strength with strict requirements
export const calculatePasswordStrength = (password) => {
  if (!password) return { score: 0, label: '', color: '' };
  
  // Reject if too long
  if (password.length > 64) {
    return { score: 0, label: 'Too Long', color: '#ef4444' };
  }
  
  let score = 0;
  const checks = {
    length: password.length >= 8,
    minLength12: password.length >= 12,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
  
  // All requirements must be met for any strength score
  if (!checks.length || !checks.uppercase || !checks.lowercase || !checks.number || !checks.special) {
    return { score: 0, label: 'Weak', color: '#ef4444' };
  }
  
  // Score calculation (all basic requirements met)
  score = 40; // Base score for meeting all requirements
  
  if (checks.minLength12) score += 20;
  if (password.length >= 16) score += 10;
  
  // Additional complexity
  const uniqueChars = new Set(password).size;
  if (uniqueChars > password.length * 0.7) score += 15;
  
  // No common patterns
  const commonPatterns = ['123', 'abc', 'password', 'admin', 'qwerty'];
  const hasCommonPattern = commonPatterns.some(pattern => 
    password.toLowerCase().includes(pattern)
  );
  if (!hasCommonPattern) score += 15;
  
  // Determine strength label and color
  if (score < 50) return { score, label: 'Fair', color: '#f59e0b' };
  if (score < 70) return { score, label: 'Good', color: '#3b82f6' };
  return { score, label: 'Strong', color: '#10b981' };
};

// Real-time field validation
export const validateField = (name, value) => {
  switch (name) {
    case 'email':
      if (!value) return null;
      // Simplified email validation - accept all valid email formats
      // Removed restrictive domain whitelist that rejected corporate emails
      // Basic format: user@domain.tld (minimum 2-letter TLD)
      return /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(value);
    
    case 'phone':
      if (!value) return null;
      const phoneDigits = value.replace(/\D/g, '');
      // Strict: exactly 10 digits, must start with 6-9 (Indian mobile numbers)
      return /^[6-9]\d{9}$/.test(phoneDigits);
    
    case 'firstName':
    case 'lastName':
      if (!value) return null;
      const trimmed = value.trim();
      // Must be 2-50 characters, only letters, spaces, hyphens, apostrophes
      return trimmed.length >= 2 && trimmed.length <= 50 && /^[a-zA-Z\s\-'.]+$/.test(trimmed);
    
    case 'address':
      if (!value) return null;
      const addrTrimmed = value.trim();
      // Must be 2-100 characters
      return addrTrimmed.length >= 2 && addrTrimmed.length <= 100;
    
    case 'city':
    case 'state':
      if (!value) return null;
      const locTrimmed = value.trim();
      // Must be 2-50 characters, only letters and spaces
      return locTrimmed.length >= 2 && locTrimmed.length <= 50 && /^[a-zA-Z\s]+$/.test(locTrimmed);
    
    case 'postalCode':
      if (!value) return null;
      // Strict: exactly 6 digits (Indian PIN code)
      return /^\d{6}$/.test(value);
    
    default:
      return null;
  }
};
