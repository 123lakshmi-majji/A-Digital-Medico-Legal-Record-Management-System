// src/utils/profileStorage.js

/**
 * Get the profile storage key for a specific user and role.
 * @param {string} role - e.g., 'admin', 'doctor', 'court'
 * @param {string} email - user's email (used as unique identifier)
 * @returns {string} localStorage key
 */
export const getProfileKey = (role, email) => {
  if (!email) return `${role}ProfileData`; // fallback for backward compatibility
  return `profile_${role}_${email.toLowerCase()}`;
};

/**
 * Load profile data from localStorage.
 * Returns defaultData if no valid saved data exists.
 * @param {string} role - user role
 * @param {string} email - user email
 * @param {object} defaultData - default profile data
 * @returns {object} profile data (merged with defaultData to ensure all fields exist)
 */
export const loadProfile = (role, email, defaultData = {}) => {
  const key = getProfileKey(role, email);
  const saved = localStorage.getItem(key);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      // Only return parsed data if it's a non‑empty object
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        // Merge with defaultData to ensure all fields exist (in case schema changed)
        return { ...defaultData, ...parsed };
      }
    } catch (e) {
      console.warn('Failed to parse saved profile:', e);
    }
  }
  // No valid saved data, return defaultData
  return { ...defaultData };
};

/**
 * Save profile data to localStorage.
 * @param {string} role - user role
 * @param {string} email - user email
 * @param {object} data - profile data to save
 */
export const saveProfile = (role, email, data) => {
  const key = getProfileKey(role, email);
  localStorage.setItem(key, JSON.stringify(data));
};

/**
 * Clear profile data (for testing).
 */
export const clearProfile = (role, email) => {
  const key = getProfileKey(role, email);
  localStorage.removeItem(key);
};