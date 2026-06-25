import { useState, useEffect } from 'react';
import { Edit2, Trash2, Power, RotateCcw, Search, X, UserPlus, CheckCircle } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import {
  getUsers,
  saveUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
  addAuditLog
} from '../../services/adminStorageService';
import { useAuth } from '../../hooks/useAuth';
import { addNotification } from '../../services/notificationService';

const initialFormData = {
  id: '',
  name: '',
  email: '',
  phone: '',
  role: 'patient',
  patient_id: '',
  status: 'active',
  password: '',
  date_of_birth: '',
  gender: '',
  address: ''
};

const UserManagement = () => {
  const { user } = useAuth();
  const adminId = user?.id || 'admin';
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({ ...initialFormData });
  const [toast, setToast] = useState(null);

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    try {
      const data = await getUsers();
      const allUsers = Array.isArray(data) ? data : [];
      const patientList = allUsers
        .filter(u => u.role === 'patient')
        .map(u => ({
          ...u,
          patient_id: u.patient_id || u.profile?.patient_id || '',
          date_of_birth: u.date_of_birth || u.profile?.date_of_birth || '',
          gender: u.gender || u.profile?.gender || '',
          address: u.address || u.profile?.address || '',
        }));
      console.log('✅ Patients loaded:', patientList);
      setUsers(patientList);
    } catch (err) {
      console.error('loadUsers error:', err);
      setUsers([]);
      showToast('Failed to load users. Check console.', 'error');
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.email || !formData.phone) {
      showToast('Please fill all required fields.', 'error');
      return;
    }
    if (!editingUser && !formData.password) {
      showToast('Password is required for new users.', 'error');
      return;
    }

    try {
      let patientId = formData.patient_id.trim();
      const displayName = formData.name;

      if (editingUser) {
        const updatedData = {
          id: editingUser.id,
          full_name: formData.name,
          phone_number: formData.phone,
          email: formData.email,
          status: formData.status,
          patient_id: patientId || editingUser.patient_id || '',
          date_of_birth: formData.date_of_birth || null,
          gender: formData.gender || '',
          address: formData.address || '',
        };
        if (formData.password) updatedData.password = formData.password;
        await updateUser(updatedData);

        addNotification(adminId, {
          title: 'Patient Updated',
          message: `You updated patient ${displayName} (${editingUser.patient_id || editingUser.id}).`,
          type: 'success',
          link: '/admin/users'
        });
        if (editingUser.id) {
          addNotification(editingUser.id, {
            title: 'Profile Updated',
            message: `Your profile has been updated by an administrator.`,
            type: 'info',
            link: '/profile'
          });
        }
        showToast('User updated successfully.');
      } else {
        const newPatientId = patientId || `PAT-${Date.now().toString(36).toUpperCase()}`;
        const newUser = {
          full_name: formData.name,
          email: formData.email,
          phone_number: formData.phone,
          role: 'patient',
          status: formData.status,
          password: formData.password,
          patient_id: newPatientId,
          date_of_birth: formData.date_of_birth || null,
          gender: formData.gender || '',
          address: formData.address || '',
        };
        const created = await saveUser(newUser);

        addNotification(adminId, {
          title: 'New Patient Added',
          message: `You added a new patient: ${displayName} (${newPatientId}).`,
          type: 'success',
          link: '/admin/users'
        });
        if (created?.id) {
          addNotification(created.id, {
            title: 'Welcome to MediLex',
            message: `Your patient account has been created. You can now access your health records.`,
            type: 'success',
            link: '/patient/dashboard'
          });
        }
        showToast('Patient added successfully.');
      }

      setShowModal(false);
      setEditingUser(null);
      setFormData({ ...initialFormData });
      await loadUsers();

    } catch (err) {
      console.error('handleSubmit error:', err);
      showToast(err.message || 'Operation failed', 'error');
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setFormData({
      id: user.id,
      name: user.full_name || user.name || '',
      email: user.email || '',
      phone: user.phone_number || user.phone || '',
      role: user.role || 'patient',
      patient_id: user.patient_id || '',
      status: user.status || 'active',
      password: '',
      date_of_birth: user.date_of_birth || '',
      gender: user.gender || '',
      address: user.address || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      const userToDelete = users.find(u => u.id === userId);
      await deleteUser(userId);
      await loadUsers();
      addNotification(adminId, {
        title: 'Patient Deleted',
        message: `You deleted patient ${userToDelete?.full_name || userToDelete?.name || 'Unknown'} (${userId}).`,
        type: 'warning',
        link: '/admin/users'
      });
      showToast('User deleted.');
    } catch (err) {
      showToast(err.message || 'Delete failed', 'error');
    }
  };

  const handleToggleStatus = async (userId) => {
    try {
      const userToToggle = users.find(u => u.id === userId);
      await toggleUserStatus(userId);
      await loadUsers();
      const newStatus = userToToggle?.status === 'active' ? 'inactive' : 'active';
      addNotification(adminId, {
        title: 'User Status Changed',
        message: `You ${newStatus === 'active' ? 'activated' : 'deactivated'} ${userToToggle?.full_name || userToToggle?.name || 'Unknown'} (${userId}).`,
        type: 'info',
        link: '/admin/users'
      });
      if (userId) {
        addNotification(userId, {
          title: 'Account Status Updated',
          message: `Your account has been ${newStatus === 'active' ? 'activated' : 'deactivated'} by an administrator.`,
          type: 'warning',
          link: '/login'
        });
      }
      showToast('User status toggled.');
    } catch (err) {
      showToast(err.message || 'Status toggle failed', 'error');
    }
  };

  const handleResetPassword = async (userId) => {
    try {
      const user = users.find(u => u.id === userId);
      if (!user) throw new Error('User not found');
      const updatedUser = {
        id: user.id,
        full_name: user.full_name || user.name,
        phone_number: user.phone_number || user.phone,
        email: user.email,
        patient_id: user.patient_id || '',
        status: user.status,
        password: 'reset123'
      };
      await updateUser(updatedUser);
      await addAuditLog({ action: 'RESET_PASSWORD', userId, details: `Password reset for ${userId}` });

      addNotification(adminId, {
        title: 'Password Reset',
        message: `You reset the password for ${user.full_name || user.name} (${userId}).`,
        type: 'info',
        link: '/admin/users'
      });
      if (userId) {
        addNotification(userId, {
          title: 'Password Reset',
          message: 'Your password has been reset by an administrator. Please log in with the new temporary password.',
          type: 'warning',
          link: '/login'
        });
      }
      showToast(`Password for ${user.full_name || user.name} has been reset.`);
    } catch (err) {
      showToast(err.message || 'Password reset failed', 'error');
    }
  };

  const filteredUsers = users.filter(u =>
    (u.full_name || u.name || '').toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.patient_id?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="bg-blue-50 min-h-screen p-6 space-y-6">
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-2 rounded-lg shadow-lg text-white ${
          toast.type === 'error' ? 'bg-red-500' : 'bg-emerald-500'
        }`}>
          <CheckCircle className="h-5 w-5" />
          <span>{toast.message}</span>
        </div>
      )}

      <div className="flex justify-between items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Administration</p>
          <h1 className="text-2xl font-bold text-gray-800">User Management</h1>
          <p className="text-sm text-gray-500 mt-1">Manage registered patients and account controls</p>
        </div>
        <button
          onClick={() => {
            setEditingUser(null);
            setFormData({ ...initialFormData });
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <UserPlus className="h-4 w-4" /> Add Patient
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search patients..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <Card className="border-0 shadow-md bg-white">
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">ID</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Patient ID</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Name</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Email</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Phone</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Status</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-6 text-gray-500">
                    {search ? 'No matching patients found.' : 'No patients registered yet.'}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-800">{user.id}</td>
                    <td className="py-3 px-4 text-gray-800 font-mono">{user.patient_id || '—'}</td>
                    <td className="py-3 px-4 font-medium text-gray-800">{user.full_name || user.name}</td>
                    <td className="py-3 px-4 text-gray-600">{user.email}</td>
                    <td className="py-3 px-4 text-gray-600">{user.phone_number || user.phone}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        user.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {user.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex gap-2">
                        <button onClick={() => handleEdit(user)} className="p-1 text-blue-600 hover:bg-blue-50 rounded">
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleDelete(user.id)} className="p-1 text-red-600 hover:bg-red-50 rounded">
                          <Trash2 className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleToggleStatus(user.id)} className="p-1 text-amber-600 hover:bg-amber-50 rounded">
                          <Power className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleResetPassword(user.id)} className="p-1 text-blue-600 hover:bg-blue-50 rounded">
                          <RotateCcw className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-800">
                {editingUser ? 'Edit Patient' : 'Add New Patient'}
              </h3>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Full Name *"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full p-2 border rounded-lg"
              />
              <input
                type="email"
                placeholder="Email *"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="w-full p-2 border rounded-lg"
              />
              <input
                type="tel"
                placeholder="Phone *"
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                className="w-full p-2 border rounded-lg"
              />

              <input
                type="text"
                placeholder="Patient ID (optional – auto‑generated if blank)"
                value={formData.patient_id}
                onChange={(e) => setFormData({...formData, patient_id: e.target.value})}
                className="w-full p-2 border rounded-lg"
              />

              <input
                type="date"
                placeholder="Date of Birth"
                value={formData.date_of_birth}
                onChange={(e) => setFormData({...formData, date_of_birth: e.target.value})}
                className="w-full p-2 border rounded-lg"
              />

              <select
                value={formData.gender}
                onChange={(e) => setFormData({...formData, gender: e.target.value})}
                className="w-full p-2 border rounded-lg"
              >
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </select>

              <textarea
                placeholder="Address"
                value={formData.address}
                onChange={(e) => setFormData({...formData, address: e.target.value})}
                className="w-full p-2 border rounded-lg"
                rows="2"
              />

              <input
                type="text"
                value="Patient"
                disabled
                className="w-full p-2 border rounded-lg bg-gray-100 text-gray-600"
              />
              <select
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value})}
                className="w-full p-2 border rounded-lg"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              {!editingUser && (
                <input
                  type="password"
                  placeholder="Password *"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  className="w-full p-2 border rounded-lg"
                />
              )}
              {editingUser && (
                <p className="text-xs text-gray-500">
                  Leave password blank to keep current, or enter a new one.
                </p>
              )}
              <button
                onClick={handleSubmit}
                className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                {editingUser ? 'Update' : 'Create Patient'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;