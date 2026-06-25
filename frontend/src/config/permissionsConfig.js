// src/config/permissionsConfig.js
import { ALL_MENU_ITEMS } from './menuConfig';

export const getDefaultPermissionsForRole = (role) => {
  const items = ALL_MENU_ITEMS[role] || [];
  return items.map(item => item.permissionId).filter(Boolean);
};

// All possible sidebar permissions across all roles
export const getAllPermissionIds = () => {
  const allIds = new Set();
  Object.values(ALL_MENU_ITEMS).forEach(roleItems => {
    roleItems.forEach(item => {
      if (item.permissionId) allIds.add(item.permissionId);
    });
  });
  return Array.from(allIds);
};

export const ALL_PERMISSIONS = getAllPermissionIds();