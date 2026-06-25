// src/services/adminStorageService.js
import apiClient from './apiClient';
import { emitDataChange } from './eventDispatcher';

// Helper: always return an array from API responses
const extractList = (data) => {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && Array.isArray(data.results)) return data.results;
  return [];
};

// ---- Centralised user storage (medilex_users) ----
const getMedilexUsers = () => {
  try {
    const raw = localStorage.getItem('medilex_users');
    if (raw) {
      const users = JSON.parse(raw);
      if (Array.isArray(users) && users.length > 0) {
        console.log('📦 getMedilexUsers: found', users.length, 'users');
        return users;
      }
    }
  } catch (e) {
    console.error('⚠️ Error reading medilex_users:', e);
  }
  console.log('📦 getMedilexUsers: no valid data, returning empty array');
  return [];
};

const setMedilexUsers = (users) => {
  if (!Array.isArray(users)) {
    console.warn('⚠️ setMedilexUsers: users is not an array, ignoring');
    return;
  }
  if (users.length === 0) {
    console.warn('⚠️ setMedilexUsers: attempt to save empty array – ignoring to prevent data loss');
    // Only allow empty if we are explicitly clearing (we never clear)
    // So we will not save empty arrays.
    return;
  }
  localStorage.setItem('medilex_users', JSON.stringify(users));
  console.log('✅ setMedilexUsers: saved', users.length, 'users');
};

// ---- Merge local and backend users (local takes precedence for custom fields) ----
const mergeUsers = (localUsers, backendUsers) => {
  // If both are empty, return empty
  if (localUsers.length === 0 && backendUsers.length === 0) return [];

  // If local is not empty but backend is empty, return local
  if (localUsers.length > 0 && backendUsers.length === 0) {
    console.log('🔄 mergeUsers: backend empty, returning local');
    return localUsers;
  }

  // If backend is not empty but local is empty, return backend
  if (localUsers.length === 0 && backendUsers.length > 0) {
    console.log('🔄 mergeUsers: local empty, returning backend');
    return backendUsers;
  }

  // Create maps by email (case‑insensitive)
  const localMap = new Map();
  localUsers.forEach(u => localMap.set(u.email.toLowerCase(), u));

  const backendMap = new Map();
  backendUsers.forEach(u => backendMap.set(u.email.toLowerCase(), u));

  // Merge: start with backend users, override with local fields
  const merged = backendUsers.map(bu => {
    const email = bu.email.toLowerCase();
    if (localMap.has(email)) {
      const local = localMap.get(email);
      return {
        ...bu,
        ...local,
        // Preserve custom fields from local
        patient_id: local.patient_id || bu.patient_id || '',
        date_of_birth: local.date_of_birth || bu.date_of_birth || '',
        gender: local.gender || bu.gender || '',
        address: local.address || bu.address || '',
        password: local.password || bu.password || '', // keep local password
      };
    }
    return bu;
  });

  // Add local users not in backend
  const localEmails = new Set(backendUsers.map(u => u.email.toLowerCase()));
  localUsers.forEach(u => {
    if (!localEmails.has(u.email.toLowerCase())) {
      merged.push(u);
      console.log('🔄 mergeUsers: adding local user not in backend:', u.email);
    }
  });

  // Deduplicate by email (in case of duplicates)
  const uniqueMap = new Map();
  merged.forEach(u => {
    const key = u.email.toLowerCase();
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, u);
    } else {
      // Merge again (shouldn't happen)
      const existing = uniqueMap.get(key);
      uniqueMap.set(key, { ...existing, ...u });
    }
  });

  const result = Array.from(uniqueMap.values());
  console.log('🔄 mergeUsers: merged', result.length, 'users');
  return result;
};

// ---- Get users (backend + local merge) ----
export const getUsers = async () => {
  // Always read local first
  const localUsers = getMedilexUsers();
  console.log('📦 getUsers: local users:', localUsers.length);

  try {
    const response = await apiClient.get('/users');
    const backendUsers = extractList(response.data);
    console.log('✅ getUsers: backend users:', backendUsers.length);

    // If backend is empty but we have local users, keep local
    if (backendUsers.length === 0 && localUsers.length > 0) {
      console.warn('⚠️ getUsers: backend empty, returning local users');
      return localUsers;
    }

    // Merge local and backend (local fields take precedence)
    const merged = mergeUsers(localUsers, backendUsers);
    console.log('🔄 getUsers: merged users:', merged.length);

    // Save merged list back to localStorage (only if not empty)
    if (merged.length > 0) {
      setMedilexUsers(merged);
    } else {
      console.warn('⚠️ getUsers: merged list is empty, not overwriting localStorage');
    }
    return merged;
  } catch (error) {
    console.warn('⚠️ getUsers: backend failed – returning local users');
    return localUsers;
  }
};

// ---- Save a new user ----
export const saveUser = async (user) => {
  // Generate an ID if not provided
  const userId = user.id || `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  // Build a complete user object with all fields
  const newUser = {
    id: userId,
    full_name: user.full_name || user.name || '',
    name: user.full_name || user.name || '',
    email: user.email?.toLowerCase() || '', // Normalize email to lowercase
    phone_number: user.phone_number || user.phone || '',
    role: user.role || 'patient',
    status: user.status || 'active',
    password: user.password || '',
    patient_id: user.patient_id || '',
    date_of_birth: user.date_of_birth || '',
    gender: user.gender || '',
    address: user.address || '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // Always save locally first (so we don't lose data if backend fails)
  const users = getMedilexUsers();
  // Check for duplicate email (case‑insensitive)
  if (users.some(u => u.email.toLowerCase() === newUser.email.toLowerCase())) {
    console.error('❌ saveUser: duplicate email:', newUser.email);
    throw new Error('User with this email already exists.');
  }
  users.push(newUser);
  setMedilexUsers(users);
  emitDataChange('usersUpdated', { users });
  console.log('✅ saveUser: saved locally:', newUser.email);

  try {
    // Try backend
    const response = await apiClient.post('/users', newUser);
    const createdUser = response.data;
    // Merge backend response with our local data (keep patient_id etc.)
    const finalUser = { ...createdUser, patient_id: newUser.patient_id || createdUser.patient_id };
    // Update local storage with the merged user (replace the local version)
    const updatedUsers = getMedilexUsers();
    const idx = updatedUsers.findIndex(u => u.email.toLowerCase() === finalUser.email.toLowerCase());
    if (idx !== -1) {
      updatedUsers[idx] = { ...finalUser, ...updatedUsers[idx] };
      setMedilexUsers(updatedUsers);
      emitDataChange('usersUpdated', { users: updatedUsers });
    }
    console.log('✅ saveUser (backend) success:', finalUser.email);
    return finalUser;
  } catch (error) {
    console.warn('⚠️ saveUser: backend failed, but user is saved locally:', error.message);
    return newUser;
  }
};

// ---- Update an existing user ----
export const updateUser = async (updatedUser) => {
  // Update local storage first
  let users = getMedilexUsers();
  const index = users.findIndex(u => u.id === updatedUser.id);
  if (index !== -1) {
    // Merge with existing, keep custom fields
    const existing = users[index];
    const merged = {
      ...existing,
      ...updatedUser,
      updated_at: new Date().toISOString(),
      patient_id: existing.patient_id || updatedUser.patient_id || '',
      date_of_birth: existing.date_of_birth || updatedUser.date_of_birth || '',
      gender: existing.gender || updatedUser.gender || '',
      address: existing.address || updatedUser.address || '',
    };
    users[index] = merged;
    setMedilexUsers(users);
    emitDataChange('usersUpdated', { users });
    console.log('✅ updateUser: updated local user:', merged.email);
  } else {
    // If not found, add as new (upsert)
    users.push({ ...updatedUser, updated_at: new Date().toISOString() });
    setMedilexUsers(users);
    emitDataChange('usersUpdated', { users });
    console.log('✅ updateUser: added new user (upsert):', updatedUser.email);
  }

  try {
    const response = await apiClient.put(`/users/${updatedUser.id}`, updatedUser);
    return response.data;
  } catch (error) {
    console.warn('⚠️ updateUser: backend failed, but local is updated');
    return updatedUser;
  }
};

// ---- Delete a user ----
export const deleteUser = async (userId) => {
  let users = getMedilexUsers();
  const deletedUser = users.find(u => u.id === userId);
  users = users.filter(u => u.id !== userId);
  setMedilexUsers(users);
  emitDataChange('usersUpdated', { users });
  console.log('✅ deleteUser: deleted user:', deletedUser?.email || userId);

  try {
    await apiClient.delete(`/users/${userId}`);
  } catch (error) {
    console.warn('⚠️ deleteUser: backend failed, but local is deleted');
  }
};

// ---- Toggle user status ----
export const toggleUserStatus = async (userId) => {
  const users = getMedilexUsers();
  const user = users.find(u => u.id === userId);
  if (user) {
    user.status = user.status === 'active' ? 'inactive' : 'active';
    user.updated_at = new Date().toISOString();
    setMedilexUsers(users);
    emitDataChange('usersUpdated', { users });
    console.log('✅ toggleUserStatus: toggled user:', user.email, '->', user.status);
  } else {
    console.warn('⚠️ toggleUserStatus: user not found:', userId);
  }

  try {
    const response = await apiClient.patch(`/users/${userId}/status`);
    return response.data;
  } catch (error) {
    console.warn('⚠️ toggleUserStatus: backend failed, but local is toggled');
    return { status: user?.status || 'inactive' };
  }
};

// ---- Helper to map a role name to its base role ----
export const getBaseRole = (roleName) => {
  const name = String(roleName || '').toLowerCase();
  if (name.includes('patient')) return 'patient';
  if (name.includes('doctor')) return 'doctor';
  if (name.includes('admin')) return 'admin';
  if (name.includes('legal') || name.includes('police')) return 'legal_authority';
  if (name.includes('forensic')) return 'forensic';
  if (name.includes('lab')) return 'lab_specialist';
  if (name.includes('court')) return 'court';
  return 'custom';
};

// ========== ROLES & PERMISSIONS ==========
export const getRoles = async () => {
  const localRoles = JSON.parse(localStorage.getItem('admin_roles') || '[]');
  if (localRoles.length > 0) {
    return localRoles.map(r => ({ ...r, status: r.status || 'active' }));
  }
  try {
    const response = await apiClient.get('/roles');
    const data = extractList(response.data);
    if (data && data.length > 0) {
      const roles = data.map(r => ({ ...r, status: r.status || 'active' }));
      localStorage.setItem('admin_roles', JSON.stringify(roles));
      return roles;
    }
    const defaultRoles = [
      { id: 'admin', name: 'Admin', description: 'Full access', status: 'active' },
      { id: 'doctor', name: 'Doctor', description: 'Medical professional', status: 'active' },
      { id: 'patient', name: 'Patient', description: 'Patient portal', status: 'active' },
      { id: 'legal', name: 'Legal Authority', description: 'Legal officer', status: 'active' },
      { id: 'forensic', name: 'Forensic Expert', description: 'Forensic analyst', status: 'active' },
      { id: 'police', name: 'Police Officer', description: 'Law enforcement', status: 'active' },
    ];
    localStorage.setItem('admin_roles', JSON.stringify(defaultRoles));
    return defaultRoles;
  } catch {
    if (localRoles.length === 0) {
      const defaultRoles = [
        { id: 'admin', name: 'Admin', description: 'Full access', status: 'active' },
        { id: 'doctor', name: 'Doctor', description: 'Medical professional', status: 'active' },
        { id: 'patient', name: 'Patient', description: 'Patient portal', status: 'active' },
        { id: 'legal', name: 'Legal Authority', description: 'Legal officer', status: 'active' },
        { id: 'forensic', name: 'Forensic Expert', description: 'Forensic analyst', status: 'active' },
        { id: 'police', name: 'Police Officer', description: 'Law enforcement', status: 'active' },
      ];
      localStorage.setItem('admin_roles', JSON.stringify(defaultRoles));
      return defaultRoles;
    }
    return localRoles;
  }
};

export const getPermissions = async () => {
  const localPerms = JSON.parse(localStorage.getItem('admin_permissions') || '{}');
  if (Object.keys(localPerms).length > 0) {
    return localPerms;
  }
  try {
    const response = await apiClient.get('/permissions');
    localStorage.setItem('admin_permissions', JSON.stringify(response.data));
    return response.data;
  } catch {
    const defaultPerms = {
      admin: ['view_cases', 'create_cases', 'edit_cases', 'delete_cases', 'upload_evidence', 'download_reports', 'manage_users'],
      doctor: ['view_cases', 'create_cases', 'edit_cases', 'upload_evidence', 'download_reports'],
      patient: ['view_cases', 'download_reports'],
      legal: ['view_cases', 'download_reports'],
      forensic: ['view_cases', 'upload_evidence', 'download_reports'],
      police: ['view_cases', 'download_reports'],
    };
    localStorage.setItem('admin_permissions', JSON.stringify(defaultPerms));
    return defaultPerms;
  }
};

export const getPermissionsForRole = async (roleName) => {
  const perms = await getPermissions();
  if (perms[roleName]) return perms[roleName];
  const baseRole = getBaseRole(roleName);
  return perms[baseRole] || [];
};

export const updateRolePermissions = async (roleId, permissions) => {
  const allPerms = JSON.parse(localStorage.getItem('admin_permissions') || '{}');
  allPerms[roleId] = permissions;
  localStorage.setItem('admin_permissions', JSON.stringify(allPerms));
  emitDataChange('permissionsUpdated', { permissions: allPerms });
  try {
    const response = await apiClient.put(`/permissions/${roleId}`, { permissions });
    return response.data;
  } catch {
    return { roleId, permissions };
  }
};

// ========== ROLE CRUD ==========
export const createRole = async (roleData) => {
  try {
    const response = await apiClient.post('/roles', roleData);
    const roles = JSON.parse(localStorage.getItem('admin_roles') || '[]');
    const newRole = { ...response.data, id: response.data.id || `role-${Date.now()}`, createdAt: new Date().toISOString(), status: roleData.status || 'active' };
    roles.push(newRole);
    localStorage.setItem('admin_roles', JSON.stringify(roles));
    emitDataChange('rolesUpdated', { roles });
    return response.data;
  } catch (error) {
    const roles = JSON.parse(localStorage.getItem('admin_roles') || '[]');
    const newRole = { ...roleData, id: roleData.id || `role-${Date.now()}`, createdAt: new Date().toISOString(), status: roleData.status || 'active' };
    roles.push(newRole);
    localStorage.setItem('admin_roles', JSON.stringify(roles));
    emitDataChange('rolesUpdated', { roles });
    return newRole;
  }
};

export const updateRole = async (roleId, roleData) => {
  const roles = JSON.parse(localStorage.getItem('admin_roles') || '[]');
  const index = roles.findIndex(r => r.id === roleId);
  if (index !== -1) {
    roles[index] = { ...roles[index], ...roleData, updatedAt: new Date().toISOString() };
    localStorage.setItem('admin_roles', JSON.stringify(roles));
    emitDataChange('rolesUpdated', { roles });
  } else {
    const newRole = { ...roleData, id: roleId, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), status: roleData.status || 'active' };
    roles.push(newRole);
    localStorage.setItem('admin_roles', JSON.stringify(roles));
    emitDataChange('rolesUpdated', { roles });
  }
  try {
    const response = await apiClient.put(`/roles/${roleId}`, roleData);
    return response.data;
  } catch {
    return roles[index] || roleData;
  }
};

export const deleteRole = async (roleId) => {
  try {
    await apiClient.delete(`/roles/${roleId}`);
    let roles = JSON.parse(localStorage.getItem('admin_roles') || '[]');
    roles = roles.filter(r => r.id !== roleId);
    localStorage.setItem('admin_roles', JSON.stringify(roles));
    emitDataChange('rolesUpdated', { roles });
  } catch {
    let roles = JSON.parse(localStorage.getItem('admin_roles') || '[]');
    roles = roles.filter(r => r.id !== roleId);
    localStorage.setItem('admin_roles', JSON.stringify(roles));
    emitDataChange('rolesUpdated', { roles });
  }
};

export const cloneRole = async (sourceRoleId, newRoleData) => {
  try {
    const response = await apiClient.post('/roles/clone', { sourceRoleId, ...newRoleData });
    const roles = JSON.parse(localStorage.getItem('admin_roles') || '[]');
    const newRole = { ...response.data, id: response.data.id || `role-${Date.now()}`, createdAt: new Date().toISOString(), status: newRoleData.status || 'active' };
    roles.push(newRole);
    localStorage.setItem('admin_roles', JSON.stringify(roles));
    emitDataChange('rolesUpdated', { roles });
    return response.data;
  } catch {
    const roles = JSON.parse(localStorage.getItem('admin_roles') || '[]');
    const source = roles.find(r => r.id === sourceRoleId);
    if (source) {
      const newRole = { ...source, ...newRoleData, id: `role-${Date.now()}`, createdAt: new Date().toISOString(), status: newRoleData.status || 'active' };
      roles.push(newRole);
      localStorage.setItem('admin_roles', JSON.stringify(roles));
      emitDataChange('rolesUpdated', { roles });
      return newRole;
    }
    throw new Error('Source role not found');
  }
};

// ========== USER ROLE ASSIGNMENT ==========
export const assignUserRole = async (userId, roleId) => {
  try {
    const response = await apiClient.post(`/users/${userId}/assign-role`, { roleId });
    const assignments = JSON.parse(localStorage.getItem('user_role_assignments') || '{}');
    assignments[userId] = roleId;
    localStorage.setItem('user_role_assignments', JSON.stringify(assignments));
    emitDataChange('userAssignmentsUpdated', { assignments });
    return response.data;
  } catch {
    const assignments = JSON.parse(localStorage.getItem('user_role_assignments') || '{}');
    assignments[userId] = roleId;
    localStorage.setItem('user_role_assignments', JSON.stringify(assignments));
    emitDataChange('userAssignmentsUpdated', { assignments });
    return { userId, roleId };
  }
};

export const getUserRole = async (userId) => {
  try {
    const response = await apiClient.get(`/users/${userId}/role`);
    return response.data;
  } catch {
    const assignments = JSON.parse(localStorage.getItem('user_role_assignments') || '{}');
    return assignments[userId] || null;
  }
};

export const getUsersByRole = async (roleId) => {
  try {
    const response = await apiClient.get(`/roles/${roleId}/users`);
    return response.data;
  } catch {
    const users = getMedilexUsers();
    return users.filter(u => u.role === roleId);
  }
};

// ========== AUDIT LOGS ==========
export const getAuditLogs = async () => {
  try {
    const response = await apiClient.get('/audit-logs');
    const logs = extractList(response.data);
    localStorage.setItem('audit_logs', JSON.stringify(logs));
    return logs;
  } catch {
    return JSON.parse(localStorage.getItem('audit_logs') || '[]');
  }
};

export const addAuditLog = async (log) => {
  try {
    const response = await apiClient.post('/audit-logs', log);
    const logs = JSON.parse(localStorage.getItem('audit_logs') || '[]');
    logs.unshift(response.data);
    localStorage.setItem('audit_logs', JSON.stringify(logs));
    emitDataChange('auditLogsUpdated', { logs });
    return response.data;
  } catch {
    // ignore
  }
};

// ========== NOTIFICATIONS ==========
export const getNotifications = async () => {
  try {
    const response = await apiClient.get('/notifications');
    const notifs = extractList(response.data);
    localStorage.setItem('notifications', JSON.stringify(notifs));
    return notifs;
  } catch {
    return JSON.parse(localStorage.getItem('notifications') || '[]');
  }
};

export const sendNotification = async (notification) => {
  try {
    const response = await apiClient.post('/notifications', notification);
    const existing = JSON.parse(localStorage.getItem('notifications') || '[]');
    const newNotif = { ...response.data, status: 'sent' };
    existing.push(newNotif);
    localStorage.setItem('notifications', JSON.stringify(existing));
    emitDataChange('notificationsUpdated', { notifications: existing });
    return response.data;
  } catch (error) {
    const existing = JSON.parse(localStorage.getItem('notifications') || '[]');
    const newNotif = { ...notification, id: Date.now(), status: 'sent' };
    existing.push(newNotif);
    localStorage.setItem('notifications', JSON.stringify(existing));
    emitDataChange('notificationsUpdated', { notifications: existing });
    return newNotif;
  }
};

// ========== BACKUP & RECOVERY ==========
export const getBackups = async () => {
  try {
    const response = await apiClient.get('/backups');
    return extractList(response.data);
  } catch { return []; }
};
export const createBackup = async () => {
  try {
    const response = await apiClient.post('/backups');
    return response.data;
  } catch {
    return { id: Date.now(), name: `Backup_${new Date().toISOString()}`, size: 1024 };
  }
};
export const restoreBackup = async (backupId) => {
  try {
    const response = await apiClient.post(`/backups/${backupId}/restore`);
    return response.data;
  } catch { return { message: 'Restore mocked' }; }
};

// ========== EVIDENCE ==========
export const getEvidence = async () => {
  try {
    const response = await apiClient.get('/evidence');
    const evidence = extractList(response.data);
    localStorage.setItem('evidence', JSON.stringify(evidence));
    return evidence;
  } catch {
    return JSON.parse(localStorage.getItem('evidence') || '[]');
  }
};
export const addEvidence = async (evidence) => {
  try {
    const response = await apiClient.post('/evidence', evidence);
    const existing = JSON.parse(localStorage.getItem('evidence') || '[]');
    const newItem = { ...response.data, uploadDate: new Date().toISOString() };
    existing.push(newItem);
    localStorage.setItem('evidence', JSON.stringify(existing));
    emitDataChange('evidenceUpdated', { evidence: existing });
    return response.data;
  } catch (error) {
    const existing = JSON.parse(localStorage.getItem('evidence') || '[]');
    const newItem = { ...evidence, id: Date.now(), uploadDate: new Date().toISOString() };
    existing.push(newItem);
    localStorage.setItem('evidence', JSON.stringify(existing));
    emitDataChange('evidenceUpdated', { evidence: existing });
    return newItem;
  }
};

// ========== REPORTS ==========
export const getReports = async () => {
  try {
    const response = await apiClient.get('/reports');
    const reports = extractList(response.data);
    localStorage.setItem('reports', JSON.stringify(reports));
    return reports;
  } catch {
    return JSON.parse(localStorage.getItem('reports') || '[]');
  }
};
export const addReport = async (report) => {
  try {
    const response = await apiClient.post('/reports', report);
    const existing = JSON.parse(localStorage.getItem('reports') || '[]');
    const newReport = { ...response.data, createdAt: new Date().toISOString() };
    existing.push(newReport);
    localStorage.setItem('reports', JSON.stringify(existing));
    emitDataChange('reportsUpdated', { reports: existing });
    return response.data;
  } catch (error) {
    const existing = JSON.parse(localStorage.getItem('reports') || '[]');
    const newReport = { ...report, id: Date.now(), createdAt: new Date().toISOString() };
    existing.push(newReport);
    localStorage.setItem('reports', JSON.stringify(existing));
    emitDataChange('reportsUpdated', { reports: existing });
    return newReport;
  }
};
export const updateReport = async (updatedReport) => {
  try {
    const response = await apiClient.put(`/reports/${updatedReport.id}`, updatedReport);
    const existing = JSON.parse(localStorage.getItem('reports') || '[]');
    const index = existing.findIndex(r => r.id === updatedReport.id);
    if (index !== -1) {
      existing[index] = { ...existing[index], ...updatedReport, updatedAt: new Date().toISOString() };
      localStorage.setItem('reports', JSON.stringify(existing));
      emitDataChange('reportsUpdated', { reports: existing });
    }
    return response.data;
  } catch (error) {
    const existing = JSON.parse(localStorage.getItem('reports') || '[]');
    const index = existing.findIndex(r => r.id === updatedReport.id);
    if (index !== -1) {
      existing[index] = { ...existing[index], ...updatedReport, updatedAt: new Date().toISOString() };
      localStorage.setItem('reports', JSON.stringify(existing));
      emitDataChange('reportsUpdated', { reports: existing });
    }
    return updatedReport;
  }
};
export const deleteReport = async (reportId) => {
  try {
    await apiClient.delete(`/reports/${reportId}`);
    let existing = JSON.parse(localStorage.getItem('reports') || '[]');
    existing = existing.filter(r => r.id !== reportId);
    localStorage.setItem('reports', JSON.stringify(existing));
    emitDataChange('reportsUpdated', { reports: existing });
  } catch (error) {
    let existing = JSON.parse(localStorage.getItem('reports') || '[]');
    existing = existing.filter(r => r.id !== reportId);
    localStorage.setItem('reports', JSON.stringify(existing));
    emitDataChange('reportsUpdated', { reports: existing });
  }
};

// ========== SECURITY ==========
export const getLoginAttempts = async () => {
  try {
    const response = await apiClient.get('/security/login-attempts');
    return extractList(response.data);
  } catch { return []; }
};
export const getBlockedUsers = async () => {
  try {
    const response = await apiClient.get('/security/blocked-users');
    return extractList(response.data);
  } catch {
    return JSON.parse(localStorage.getItem('blockedUsers') || '[]');
  }
};
export const blockUser = async (userId, reason) => {
  try {
    const response = await apiClient.post('/security/block', { userId, reason });
    const existing = JSON.parse(localStorage.getItem('blockedUsers') || '[]');
    if (!existing.find(b => b.userId === userId)) {
      existing.push({ userId, reason, blockedAt: new Date().toISOString() });
      localStorage.setItem('blockedUsers', JSON.stringify(existing));
      emitDataChange('blockedUsersUpdated', { blockedUsers: existing });
    }
    return response.data;
  } catch (error) {
    const existing = JSON.parse(localStorage.getItem('blockedUsers') || '[]');
    if (!existing.find(b => b.userId === userId)) {
      existing.push({ userId, reason, blockedAt: new Date().toISOString() });
      localStorage.setItem('blockedUsers', JSON.stringify(existing));
      emitDataChange('blockedUsersUpdated', { blockedUsers: existing });
    }
    return { message: 'User blocked (local)' };
  }
};
export const unblockUser = async (userId) => {
  try {
    const response = await apiClient.delete(`/security/unblock/${userId}`);
    let existing = JSON.parse(localStorage.getItem('blockedUsers') || '[]');
    existing = existing.filter(b => b.userId !== userId);
    localStorage.setItem('blockedUsers', JSON.stringify(existing));
    emitDataChange('blockedUsersUpdated', { blockedUsers: existing });
    return response.data;
  } catch (error) {
    let existing = JSON.parse(localStorage.getItem('blockedUsers') || '[]');
    existing = existing.filter(b => b.userId !== userId);
    localStorage.setItem('blockedUsers', JSON.stringify(existing));
    emitDataChange('blockedUsersUpdated', { blockedUsers: existing });
    return { message: 'User unblocked (local)' };
  }
};

export const initializeAdminData = async () => {
  console.warn('initializeAdminData: seeding default data should be handled server‑side.');
};

// ---- Migration: copy from old storage if needed ----
const migrateOldUsers = () => {
  try {
    const oldRaw = localStorage.getItem('registeredUsers');
    if (oldRaw) {
      const oldUsers = JSON.parse(oldRaw);
      if (Array.isArray(oldUsers) && oldUsers.length > 0) {
        const current = getMedilexUsers();
        if (current.length === 0) {
          // Only migrate if medilex_users is empty
          setMedilexUsers(oldUsers);
          console.log('✅ Migrated', oldUsers.length, 'users from registeredUsers to medilex_users');
        } else {
          // Merge old users into medilex_users (avoid duplicates)
          let merged = [...current];
          oldUsers.forEach(u => {
            if (!merged.some(m => m.email.toLowerCase() === u.email.toLowerCase())) {
              merged.push(u);
            }
          });
          if (merged.length > current.length) {
            setMedilexUsers(merged);
            console.log('✅ Merged', oldUsers.length, 'users from registeredUsers into medilex_users');
          }
        }
      }
    }
  } catch (e) { /* ignore */ }
};
migrateOldUsers();