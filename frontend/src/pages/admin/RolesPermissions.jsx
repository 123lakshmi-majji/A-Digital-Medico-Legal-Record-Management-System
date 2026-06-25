import { useState, useEffect, Fragment } from 'react';
import {
  Shield, Users, UserCheck, Eye, Edit, Trash2, Copy, Plus, X,
  Search, CheckCircle, XCircle, AlertCircle, Activity,
  UserPlus, ChevronLeft, ChevronRight
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import {
  getRoles,
  getPermissions,
  updateRolePermissions,
  createRole,
  updateRole,
  deleteRole,
  cloneRole,
  getUsers,
  addAuditLog,
  assignUserRole,
  getUsersByRole
} from '../../services/adminStorageService';
import { useAuth } from '../../hooks/useAuth';
import { ALL_MENU_ITEMS } from '../../config/menuConfig';

const SYSTEM_ROLES = ['admin', 'super_admin'];

// ---- Helper: map custom role to base role by name ----
const getBaseRole = (role) => {
  const name = role.name.toLowerCase();
  if (name.includes('patient')) return 'patient';
  if (name.includes('doctor')) return 'doctor';
  if (name.includes('admin')) return 'admin';
  if (name.includes('legal') || name.includes('police')) return 'legal_authority';
  if (name.includes('forensic')) return 'forensic';
  if (name.includes('lab')) return 'lab_specialist';
  if (name.includes('court')) return 'court';
  return 'custom';
};

// ---- Helper: get menu items for a role ----
const getMenuItemsForRole = (role) => {
  if (ALL_MENU_ITEMS[role.id]) return ALL_MENU_ITEMS[role.id];
  const base = getBaseRole(role);
  if (base && ALL_MENU_ITEMS[base]) return ALL_MENU_ITEMS[base];
  return [];
};

// ---- Helper: get action permissions for a role ----
const getActionPermissionsForRole = (role) => {
  const base = getBaseRole(role);
  switch (base) {
    case 'admin':
      return [
        { id: 'view_dashboard', label: 'View Dashboard', category: 'Dashboard' },
        { id: 'view_users', label: 'View Users', category: 'User Management' },
        { id: 'add_users', label: 'Add Users', category: 'User Management' },
        { id: 'edit_users', label: 'Edit Users', category: 'User Management' },
        { id: 'delete_users', label: 'Delete Users', category: 'User Management' },
        { id: 'activate_users', label: 'Activate Users', category: 'User Management' },
        { id: 'deactivate_users', label: 'Deactivate Users', category: 'User Management' },
        { id: 'reset_password', label: 'Reset Password', category: 'User Management' },
        { id: 'view_roles', label: 'View Roles', category: 'Roles & Permissions' },
        { id: 'create_roles', label: 'Create Roles', category: 'Roles & Permissions' },
        { id: 'edit_roles', label: 'Edit Roles', category: 'Roles & Permissions' },
        { id: 'delete_roles', label: 'Delete Roles', category: 'Roles & Permissions' },
        { id: 'assign_permissions', label: 'Assign Permissions', category: 'Roles & Permissions' },
        { id: 'view_cases', label: 'View Cases', category: 'Case Management' },
        { id: 'create_cases', label: 'Create Cases', category: 'Case Management' },
        { id: 'edit_cases', label: 'Edit Cases', category: 'Case Management' },
        { id: 'delete_cases', label: 'Delete Cases', category: 'Case Management' },
        { id: 'close_cases', label: 'Close Cases', category: 'Case Management' },
        { id: 'reopen_cases', label: 'Reopen Cases', category: 'Case Management' },
        { id: 'assign_cases', label: 'Assign Cases', category: 'Case Management' },
        { id: 'view_evidence', label: 'View Evidence', category: 'Evidence Management' },
        { id: 'upload_evidence', label: 'Upload Evidence', category: 'Evidence Management' },
        { id: 'edit_evidence', label: 'Edit Evidence', category: 'Evidence Management' },
        { id: 'delete_evidence', label: 'Delete Evidence', category: 'Evidence Management' },
        { id: 'verify_evidence', label: 'Verify Evidence', category: 'Evidence Management' },
        { id: 'download_evidence', label: 'Download Evidence', category: 'Evidence Management' },
        { id: 'view_records', label: 'View Records', category: 'Records Management' },
        { id: 'create_records', label: 'Create Records', category: 'Records Management' },
        { id: 'edit_records', label: 'Edit Records', category: 'Records Management' },
        { id: 'delete_records', label: 'Delete Records', category: 'Records Management' },
        { id: 'download_records', label: 'Download Records', category: 'Records Management' },
        { id: 'print_records', label: 'Print Records', category: 'Records Management' },
      ];
    case 'patient':
      return [
        { id: 'view_dashboard', label: 'View Dashboard', category: 'Dashboard' },
        { id: 'view_cases', label: 'View My Cases', category: 'Case Management' },
        { id: 'view_records', label: 'View Medical Records', category: 'Records Management' },
        { id: 'download_records', label: 'Download Reports', category: 'Records Management' },
        { id: 'upload_documents', label: 'Upload Documents', category: 'Uploads' },
        { id: 'view_appointments', label: 'View Appointments', category: 'Appointments' },
      ];
    case 'doctor':
      return [
        { id: 'view_dashboard', label: 'View Dashboard', category: 'Dashboard' },
        { id: 'view_cases', label: 'View Cases', category: 'Case Management' },
        { id: 'create_cases', label: 'Create Cases', category: 'Case Management' },
        { id: 'edit_cases', label: 'Edit Cases', category: 'Case Management' },
        { id: 'view_patients', label: 'View Patients', category: 'Patient Management' },
        { id: 'upload_documents', label: 'Upload Documents', category: 'Uploads' },
        { id: 'view_appointments', label: 'View Appointments', category: 'Appointments' },
        { id: 'view_records', label: 'View Medical Records', category: 'Records Management' },
      ];
    case 'legal_authority':
      return [
        { id: 'view_dashboard', label: 'View Dashboard', category: 'Dashboard' },
        { id: 'view_cases', label: 'View Cases', category: 'Case Management' },
        { id: 'verify_evidence', label: 'Verify Evidence', category: 'Evidence Management' },
        { id: 'download_evidence', label: 'Download Evidence', category: 'Evidence Management' },
        { id: 'view_evidence', label: 'View Evidence', category: 'Evidence Management' },
        { id: 'view_records', label: 'View Records', category: 'Records Management' },
        { id: 'download_records', label: 'Download Reports', category: 'Records Management' },
      ];
    case 'forensic':
      return [
        { id: 'view_dashboard', label: 'View Dashboard', category: 'Dashboard' },
        { id: 'view_evidence', label: 'View Evidence', category: 'Evidence Management' },
        { id: 'upload_evidence', label: 'Upload Evidence', category: 'Evidence Management' },
        { id: 'verify_evidence', label: 'Verify Evidence', category: 'Evidence Management' },
        { id: 'download_evidence', label: 'Download Evidence', category: 'Evidence Management' },
        { id: 'view_cases', label: 'View Cases', category: 'Case Management' },
        { id: 'view_records', label: 'View Records', category: 'Records Management' },
      ];
    case 'lab_specialist':
      return [
        { id: 'view_dashboard', label: 'View Dashboard', category: 'Dashboard' },
        { id: 'view_test_requests', label: 'View Test Requests', category: 'Lab Management' },
        { id: 'upload_results', label: 'Upload Lab Results', category: 'Lab Management' },
        { id: 'generate_reports', label: 'Generate Reports', category: 'Lab Management' },
        { id: 'view_cases', label: 'View Cases', category: 'Case Management' },
        { id: 'view_evidence', label: 'View Evidence', category: 'Evidence Management' },
      ];
    case 'court':
      return [
        { id: 'view_dashboard', label: 'View Dashboard', category: 'Dashboard' },
        { id: 'view_cases', label: 'View Cases', category: 'Case Management' },
        { id: 'view_hearings', label: 'View Hearings', category: 'Hearings' },
        { id: 'view_judgments', label: 'View Judgments', category: 'Judgments' },
        { id: 'download_records', label: 'Download Records', category: 'Records Management' },
      ];
    default:
      return [
        { id: 'view_dashboard', label: 'View Dashboard', category: 'Dashboard' },
        { id: 'view_cases', label: 'View Cases', category: 'Case Management' },
        { id: 'view_records', label: 'View Records', category: 'Records Management' },
        { id: 'download_records', label: 'Download Records', category: 'Records Management' },
      ];
  }
};

// ----- Main Component -----
const RolesPermissions = () => {
  // ---- State ----
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedRoleId, setSelectedRoleId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // ---- Modal states ----
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCloneModal, setShowCloneModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '', status: 'active' });
  const [cloneSourceId, setCloneSourceId] = useState('');
  const [selectedUser, setSelectedUser] = useState('');
  const [userList, setUserList] = useState([]);

  // ---- Toast ----
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });

  // ---- Auth ----
  const { user } = useAuth();

  // ---- Load data ----
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const rolesData = await getRoles();
      // Ensure each role has a status field (default to 'active')
      const rolesWithStatus = rolesData.map(role => ({
        ...role,
        status: role.status || 'active'
      }));
      setRoles(Array.isArray(rolesWithStatus) ? rolesWithStatus : []);
      
      const permsData = await getPermissions();
      setPermissions(typeof permsData === 'object' ? permsData : {});
      
      if (!selectedRoleId && rolesWithStatus.length > 0) {
        setSelectedRoleId(rolesWithStatus[0].id);
      }
      
      const usersData = await getUsers();
      setUserList(Array.isArray(usersData) ? usersData : []);
    } catch (err) {
      console.error('Load error:', err);
      showToast('Failed to load roles and permissions', 'error');
    } finally {
      setLoading(false);
    }
  };

  // ---- Helpers ----
  const showToast = (message, type = 'success') => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ visible: false, message: '', type: 'success' }), 3000);
  };

  const getPermissionCount = (roleId) => (permissions[roleId] || []).length;

  // ---- Filters & Pagination ----
  const filteredRoles = roles.filter(r => {
    const matchSearch = r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        r.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter === 'all' ? true :
                        statusFilter === 'active' ? r.status === 'active' : r.status === 'inactive';
    const matchType = typeFilter === 'all' ? true :
                      typeFilter === 'system' ? SYSTEM_ROLES.includes(r.id) :
                      !SYSTEM_ROLES.includes(r.id);
    return matchSearch && matchStatus && matchType;
  });

  const paginatedRoles = filteredRoles.slice((currentPage-1)*itemsPerPage, currentPage*itemsPerPage);
  const totalPages = Math.ceil(filteredRoles.length / itemsPerPage);
  const selectedRoleObj = roles.find(r => r.id === selectedRoleId);

  // ---- Role CRUD ----
  const handleCreateRole = async () => {
    if (!formData.name) {
      showToast('Role name is required', 'error');
      return;
    }
    try {
      await createRole(formData);
      await addAuditLog({ action: 'ROLE_CREATED', details: `Role ${formData.name} created` });
      showToast('Role created successfully');
      setShowAddModal(false);
      setFormData({ name: '', description: '', status: 'active' });
      loadData();
    } catch (err) {
      showToast('Failed to create role', 'error');
    }
  };

  const handleUpdateRole = async () => {
    if (!selectedRole) return;
    console.log('🔄 Updating role with data:', formData);
    try {
      await updateRole(selectedRole.id, formData);
      await addAuditLog({ action: 'ROLE_UPDATED', details: `Role ${selectedRole.name} updated` });
      showToast('Role updated successfully');
      setShowEditModal(false);
      loadData();
    } catch (err) {
      console.error('Update role error:', err);
      showToast('Failed to update role', 'error');
    }
  };

  const handleDeleteRole = async () => {
    if (!selectedRole) return;
    if (SYSTEM_ROLES.includes(selectedRole.id)) {
      showToast('Cannot delete system roles', 'error');
      return;
    }
    const assignedUsers = await getUsersByRole(selectedRole.id);
    if (assignedUsers.length > 0) {
      showToast(`Role assigned to ${assignedUsers.length} user(s). Remove first.`, 'error');
      return;
    }
    try {
      await deleteRole(selectedRole.id);
      await addAuditLog({ action: 'ROLE_DELETED', details: `Role ${selectedRole.name} deleted` });
      showToast('Role deleted successfully');
      setShowDeleteModal(false);
      loadData();
    } catch (err) {
      showToast('Failed to delete role', 'error');
    }
  };

  const handleCloneRole = async () => {
    if (!cloneSourceId || !formData.name) {
      showToast('Select source and provide new role name', 'error');
      return;
    }
    try {
      await cloneRole(cloneSourceId, { name: formData.name, description: formData.description, status: formData.status });
      await addAuditLog({ action: 'ROLE_CLONED', details: `Role ${formData.name} cloned from ${cloneSourceId}` });
      showToast('Role cloned successfully');
      setShowCloneModal(false);
      setFormData({ name: '', description: '', status: 'active' });
      loadData();
    } catch (err) {
      showToast('Failed to clone role', 'error');
    }
  };

  // ---- Permission toggle ----
  const handleTogglePermission = async (permId) => {
    if (!selectedRoleId) return;
    const current = permissions[selectedRoleId] || [];
    const updated = current.includes(permId)
      ? current.filter(p => p !== permId)
      : [...current, permId];
    
    setPermissions({ ...permissions, [selectedRoleId]: updated });

    try {
      await updateRolePermissions(selectedRoleId, updated);
      await addAuditLog({
        action: updated.includes(permId) ? 'PERMISSION_ADDED' : 'PERMISSION_REMOVED',
        details: `${permId} ${updated.includes(permId) ? 'added to' : 'removed from'} ${selectedRoleObj?.name}`
      });

      if (user && selectedRoleId === user.role) {
        localStorage.setItem('userPermissions', JSON.stringify(updated));
        window.dispatchEvent(new Event('permissionsUpdated'));
        console.log('✅ userPermissions updated for current role:', user.role, updated);
      }

      showToast('Permission updated successfully', 'success');
    } catch (err) {
      console.error('Permission toggle error:', err);
      showToast('Saved locally (backend unavailable)', 'info');
    }
  };

  // ---- Assign role to user ----
  const handleAssignRole = async () => {
    if (!selectedUser || !selectedRoleId) {
      showToast('Select a user and a role', 'error');
      return;
    }
    try {
      await assignUserRole(selectedUser, selectedRoleId);
      await addAuditLog({ action: 'USER_ROLE_ASSIGNED', details: `User ${selectedUser} assigned role ${selectedRoleObj?.name}` });
      showToast('Role assigned successfully');
      setShowAssignModal(false);
      loadData();
    } catch (err) {
      showToast('Failed to assign role', 'error');
    }
  };

  // ---- Pagination ----
  const goToPage = (page) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
  };

  // ---- RENDER PERMISSION MATRIX ----
  const renderPermissionMatrix = () => {
    if (!selectedRoleId || !selectedRoleObj) {
      return (
        <div className="text-center py-12 text-gray-500">
          <Shield className="h-12 w-12 mx-auto text-gray-300 mb-3" />
          <p>Select a role from the left panel to manage permissions</p>
        </div>
      );
    }

    const menuItems = getMenuItemsForRole(selectedRoleObj);
    const navigationCategory = `${selectedRoleObj.name} Navigation`;
    const sidebarPermissions = menuItems.map(item => ({
      id: item.permissionId,
      label: item.label,
      category: navigationCategory
    }));

    const actionPermissions = getActionPermissionsForRole(selectedRoleObj);
    const allPerms = [...sidebarPermissions, ...actionPermissions];

    const grouped = allPerms.reduce((acc, perm) => {
      if (!acc[perm.category]) acc[perm.category] = [];
      acc[perm.category].push(perm);
      return acc;
    }, {});

    const filteredGroups = Object.fromEntries(
      Object.entries(grouped).map(([category, perms]) => [
        category,
        perms.filter(p => p.label.toLowerCase().includes(searchTerm.toLowerCase()))
      ]).filter(([_, perms]) => perms.length > 0)
    );

    if (Object.keys(filteredGroups).length === 0) {
      return (
        <div className="text-center py-8 text-gray-500">
          <p>No permissions match your search</p>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left py-2 px-3 text-xs font-semibold text-gray-600 uppercase">Category</th>
              <th className="text-left py-2 px-3 text-xs font-semibold text-gray-600 uppercase">Permission</th>
              <th className="text-center py-2 px-3 text-xs font-semibold text-gray-600 uppercase w-24">Status</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(filteredGroups).map(([category, perms]) => (
              <Fragment key={category}>
                <tr className="bg-blue-50/50">
                  <td colSpan="3" className="py-2 px-3 text-sm font-semibold text-blue-800 border-b border-blue-100">
                    {category}
                  </td>
                </tr>
                {perms.map(perm => {
                  const isEnabled = (permissions[selectedRoleId] || []).includes(perm.id);
                  return (
                    <tr key={perm.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-2 px-3 text-sm text-gray-500"></td>
                      <td className="py-2 px-3 text-sm text-gray-700">{perm.label}</td>
                      <td className="py-2 px-3 text-center">
                        <button
                          onClick={() => handleTogglePermission(perm.id)}
                          className={`p-1 rounded-full transition-all ${
                            isEnabled ? 'text-emerald-600 hover:bg-emerald-50' : 'text-gray-400 hover:bg-gray-100'
                          }`}
                        >
                          {isEnabled ? <CheckCircle className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // ---- JSX ----
  return (
    <div className="bg-blue-50 min-h-screen p-6 space-y-6">
      {/* Toast */}
      {toast.visible && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-2 rounded-lg shadow-lg text-white ${
          toast.type === 'error' ? 'bg-red-500' : 
          toast.type === 'info' ? 'bg-blue-500' : 
          'bg-emerald-500'
        }`}>
          <CheckCircle className="h-5 w-5" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Administration</p>
          <h1 className="text-2xl font-bold text-gray-800">Roles & Permissions</h1>
          <p className="text-sm text-gray-500 mt-1">Role‑specific permissions – changes reflect immediately for logged‑in users</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowCloneModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            <Copy className="h-4 w-4" /> Clone Role
          </button>
          <button
            onClick={() => { setFormData({ name: '', description: '', status: 'active' }); setShowAddModal(true); }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" /> Add Role
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-0 shadow-sm bg-white">
          <CardContent className="p-4">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs text-gray-500">Total Roles</p>
                <p className="text-2xl font-bold text-gray-800">{roles.length}</p>
              </div>
              <Shield className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-white">
          <CardContent className="p-4">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs text-gray-500">Active Roles</p>
                <p className="text-2xl font-bold text-green-600">{roles.filter(r => r.status === 'active').length}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-white">
          <CardContent className="p-4">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs text-gray-500">Total Permissions</p>
                <p className="text-2xl font-bold text-amber-600">{Object.values(permissions).reduce((sum, arr) => sum + arr.length, 0)}</p>
              </div>
              <Activity className="h-8 w-8 text-amber-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-white">
          <CardContent className="p-4">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs text-gray-500">Users Assigned</p>
                <p className="text-2xl font-bold text-purple-600">—</p>
              </div>
              <Users className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-lg shadow-sm">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search permissions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Types</option>
          <option value="system">System Roles</option>
          <option value="custom">Custom Roles</option>
        </select>
        <button onClick={() => { setSearchTerm(''); setStatusFilter('all'); setTypeFilter('all'); }} className="text-sm text-blue-600 hover:underline">
          Clear Filters
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-0 shadow-md bg-white lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-md font-bold text-gray-800 flex items-center gap-2">
              <Shield className="h-5 w-5 text-blue-600" />
              Roles ({filteredRoles.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1 max-h-[600px] overflow-y-auto">
              {paginatedRoles.map(role => (
                <div
                  key={role.id}
                  className={`p-3 rounded-lg cursor-pointer transition-all ${
                    selectedRoleId === role.id ? 'bg-blue-50 border-l-4 border-blue-600 shadow-sm' : 'hover:bg-gray-50 border-l-4 border-transparent'
                  }`}
                  onClick={() => setSelectedRoleId(role.id)}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-semibold text-gray-800">{role.name}</p>
                      <p className="text-xs text-gray-500 truncate">{role.description || '—'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 text-xs rounded-full ${
                        role.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {role.status}
                      </span>
                      {SYSTEM_ROLES.includes(role.id) && (
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">System</span>
                      )}
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                        {getPermissionCount(role.id)} permissions
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {totalPages > 1 && (
              <div className="flex justify-between items-center mt-4 pt-2 border-t border-gray-100">
                <button
                  onClick={() => goToPage(currentPage-1)}
                  disabled={currentPage === 1}
                  className="p-1 text-gray-500 hover:text-blue-600 disabled:opacity-50"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <span className="text-sm text-gray-500">Page {currentPage} of {totalPages}</span>
                <button
                  onClick={() => goToPage(currentPage+1)}
                  disabled={currentPage === totalPages}
                  className="p-1 text-gray-500 hover:text-blue-600 disabled:opacity-50"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-white lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <CardTitle className="text-md font-bold text-gray-800 flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-blue-600" />
                {selectedRoleObj ? `Permissions for ${selectedRoleObj.name}` : 'Select a role'}
              </CardTitle>
              {selectedRoleObj && (
                <div className="flex gap-2">
                  <button
                    onClick={() => { setSelectedRole(selectedRoleObj); setFormData({ name: selectedRoleObj.name, description: selectedRoleObj.description || '', status: selectedRoleObj.status || 'active' }); setShowEditModal(true); }}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => { setSelectedRole(selectedRoleObj); setShowDetailsModal(true); }}
                    className="p-1.5 text-gray-600 hover:bg-gray-50 rounded"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => { setSelectedRole(selectedRoleObj); setShowDeleteModal(true); }}
                    disabled={SYSTEM_ROLES.includes(selectedRoleObj.id)}
                    className={`p-1.5 ${SYSTEM_ROLES.includes(selectedRoleObj.id) ? 'text-gray-300' : 'text-red-600 hover:bg-red-50'}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => { setShowAssignModal(true); }}
                    className="p-1.5 text-amber-600 hover:bg-amber-50 rounded"
                  >
                    <UserPlus className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {renderPermissionMatrix()}
          </CardContent>
        </Card>
      </div>

      {/* ====== MODALS ====== */}
      {/* Add Role */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Create New Role</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-500 hover:text-gray-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Role Name *"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <textarea
                placeholder="Description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows="3"
              />
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <button onClick={handleCreateRole} className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                Create Role
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Role */}
      {showEditModal && selectedRole && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Edit Role</h3>
              <button onClick={() => setShowEditModal(false)} className="text-gray-500 hover:text-gray-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Role Name *"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <textarea
                placeholder="Description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows="3"
              />
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <button onClick={handleUpdateRole} className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                Update Role
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clone Role */}
      {showCloneModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Clone Role</h3>
              <button onClick={() => setShowCloneModal(false)} className="text-gray-500 hover:text-gray-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <select
                value={cloneSourceId}
                onChange={(e) => setCloneSourceId(e.target.value)}
                className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select source role</option>
                {roles.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="New Role Name *"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <textarea
                placeholder="Description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows="3"
              />
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <button onClick={handleCloneRole} className="w-full py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
                Clone Role
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Role */}
      {showDeleteModal && selectedRole && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Delete Role</h3>
              <button onClick={() => setShowDeleteModal(false)} className="text-gray-500 hover:text-gray-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <AlertCircle className="h-8 w-8 text-red-500 mx-auto" />
              <p className="text-center">Are you sure you want to delete the role <strong>"{selectedRole.name}"</strong>?</p>
              <p className="text-sm text-center text-gray-500">This action cannot be undone.</p>
              <div className="flex gap-3 mt-4">
                <button onClick={() => setShowDeleteModal(false)} className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                  Cancel
                </button>
                <button onClick={handleDeleteRole} className="flex-1 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Role Details */}
      {showDetailsModal && selectedRole && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Role Details</h3>
              <button onClick={() => setShowDetailsModal(false)} className="text-gray-500 hover:text-gray-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-gray-500">Role Name</p>
                  <p className="font-semibold">{selectedRole.name}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Status</p>
                  <span className={`px-2 py-0.5 text-xs rounded-full ${
                    selectedRole.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>{selectedRole.status}</span>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-gray-500">Description</p>
                  <p className="text-sm">{selectedRole.description || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Created</p>
                  <p className="text-sm">{selectedRole.createdAt ? new Date(selectedRole.createdAt).toLocaleString() : '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Last Updated</p>
                  <p className="text-sm">{selectedRole.updatedAt ? new Date(selectedRole.updatedAt).toLocaleString() : '—'}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-gray-500">Assigned Permissions ({ (permissions[selectedRole.id] || []).length })</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {(permissions[selectedRole.id] || []).map(pid => {
                      const menuItems = getMenuItemsForRole(selectedRole);
                      const allPerms = [...menuItems.map(item => ({ id: item.permissionId, label: item.label })), ...getActionPermissionsForRole(selectedRole)];
                      const perm = allPerms.find(p => p.id === pid);
                      return perm ? (
                        <span key={pid} className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">{perm.label}</span>
                      ) : null;
                    })}
                    {(permissions[selectedRole.id] || []).length === 0 && (
                      <span className="text-sm text-gray-400">No permissions assigned</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assign User Role */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Assign Role to User</h3>
              <button onClick={() => setShowAssignModal(false)} className="text-gray-500 hover:text-gray-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className="w-full p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select a user</option>
                {userList.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.full_name || user.name} ({user.email})
                  </option>
                ))}
              </select>
              <button onClick={handleAssignRole} className="w-full py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700">
                Assign Role
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RolesPermissions;