import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { 
  Shield, Lock, Eye, EyeOff, Users, Ban, Activity, Settings, 
  CheckCircle, XCircle, AlertTriangle, RefreshCw, Unlock, 
  Clock, Server, Smartphone, Key
} from 'lucide-react';
import { 
  getLoginAttempts, getBlockedUsers, unblockUser, 
  addAuditLog, getUsers 
} from '../../services/adminStorageService';

const SecurityCenter = () => {
  const [loginAttempts, setLoginAttempts] = useState([]);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [activeSessions, setActiveSessions] = useState([]);
  const [passwordPolicy, setPasswordPolicy] = useState({
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    expiryDays: 90
  });
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);
  const [showPolicyEditor, setShowPolicyEditor] = useState(false);
  const [tempPolicy, setTempPolicy] = useState({});

  useEffect(() => {
    loadSecurityData();
  }, []);

  const loadSecurityData = () => {
    setLoginAttempts(getLoginAttempts());
    setBlockedUsers(getBlockedUsers());
    
    // Mock active sessions (in real app, fetch from backend)
    const users = getUsers();
    const mockSessions = users.slice(0, 3).map(user => ({
      userId: user.id,
      userName: user.name,
      loginTime: new Date(Date.now() - Math.random() * 3600000).toISOString(),
      ip: `192.168.1.${Math.floor(Math.random() * 255)}`,
      device: Math.random() > 0.5 ? 'Chrome on Windows' : 'Safari on iPhone'
    }));
    setActiveSessions(mockSessions);

    // Load password policy from localStorage
    const savedPolicy = localStorage.getItem('security_password_policy');
    if (savedPolicy) {
      setPasswordPolicy(JSON.parse(savedPolicy));
      setTempPolicy(JSON.parse(savedPolicy));
    } else {
      setTempPolicy(passwordPolicy);
    }

    // Load 2FA setting
    const saved2FA = localStorage.getItem('security_2fa_enabled');
    setTwoFAEnabled(saved2FA === 'true');
  };

  const handleUnblock = (userId) => {
    unblockUser(userId);
    setBlockedUsers(getBlockedUsers());
    addAuditLog({ action: 'UNBLOCK_USER', userId, details: `User ${userId} unblocked from security center` });
  };

  const handleRevokeSession = (sessionId) => {
    setActiveSessions(prev => prev.filter(s => s.userId !== sessionId));
    addAuditLog({ action: 'REVOKE_SESSION', details: `Session revoked for user ${sessionId}` });
  };

  const handleSavePolicy = () => {
    setPasswordPolicy(tempPolicy);
    localStorage.setItem('security_password_policy', JSON.stringify(tempPolicy));
    setShowPolicyEditor(false);
    addAuditLog({ action: 'UPDATE_PASSWORD_POLICY', details: 'Password policy updated' });
  };

  const handleToggle2FA = () => {
    const newValue = !twoFAEnabled;
    setTwoFAEnabled(newValue);
    localStorage.setItem('security_2fa_enabled', newValue);
    addAuditLog({ action: 'TOGGLE_2FA', details: `2FA ${newValue ? 'enabled' : 'disabled'}` });
  };

  const getFailedAttemptsCount = () => {
    return loginAttempts.filter(a => !a.success).length;
  };

  const getSuccessAttemptsCount = () => {
    return loginAttempts.filter(a => a.success).length;
  };

  return (
    <div className="bg-blue-50 min-h-screen p-6 space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Security</p>
        <h1 className="text-2xl font-bold text-gray-800">Security Center</h1>
        <p className="text-sm text-gray-500 mt-1">Monitor login attempts, manage blocked users, and configure security policies</p>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Failed Attempts</p><p className="text-2xl font-bold text-red-600">{getFailedAttemptsCount()}</p></div>
            <div className="p-2 bg-red-100 rounded-lg"><AlertTriangle className="h-5 w-5 text-red-600" /></div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Successful Logins</p><p className="text-2xl font-bold text-emerald-600">{getSuccessAttemptsCount()}</p></div>
            <div className="p-2 bg-emerald-100 rounded-lg"><CheckCircle className="h-5 w-5 text-emerald-600" /></div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Blocked Users</p><p className="text-2xl font-bold text-amber-600">{blockedUsers.length}</p></div>
            <div className="p-2 bg-amber-100 rounded-lg"><Ban className="h-5 w-5 text-amber-600" /></div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Active Sessions</p><p className="text-2xl font-bold text-blue-600">{activeSessions.length}</p></div>
            <div className="p-2 bg-blue-100 rounded-lg"><Users className="h-5 w-5 text-blue-600" /></div>
          </CardContent>
        </Card>
      </div>

      {/* Two Factor Authentication Toggle */}
      <Card className="border-0 shadow-md bg-white">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-blue-600" />
            Two-Factor Authentication (2FA)
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-between items-center">
          <div><p className="text-sm text-gray-600">Require 2FA for all admin and legal authority accounts</p></div>
          <button
            onClick={handleToggle2FA}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${twoFAEnabled ? 'bg-blue-600' : 'bg-gray-300'}`}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${twoFAEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
          </button>
        </CardContent>
      </Card>

      {/* Password Policy */}
      <Card className="border-0 shadow-md bg-white">
        <CardHeader className="pb-2 flex flex-row justify-between items-center">
          <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Key className="h-5 w-5 text-blue-600" />
            Password Policy
          </CardTitle>
          <button onClick={() => setShowPolicyEditor(!showPolicyEditor)} className="text-blue-600 text-sm hover:underline">Edit</button>
        </CardHeader>
        <CardContent>
          {showPolicyEditor ? (
            <div className="space-y-3">
              <div><label className="block text-sm font-medium mb-1">Minimum Length</label><input type="number" value={tempPolicy.minLength} onChange={(e) => setTempPolicy({...tempPolicy, minLength: parseInt(e.target.value)})} className="w-full p-2 border rounded" /></div>
              <div className="flex items-center gap-2"><input type="checkbox" checked={tempPolicy.requireUppercase} onChange={(e) => setTempPolicy({...tempPolicy, requireUppercase: e.target.checked})} /><label>Require Uppercase</label></div>
              <div className="flex items-center gap-2"><input type="checkbox" checked={tempPolicy.requireLowercase} onChange={(e) => setTempPolicy({...tempPolicy, requireLowercase: e.target.checked})} /><label>Require Lowercase</label></div>
              <div className="flex items-center gap-2"><input type="checkbox" checked={tempPolicy.requireNumbers} onChange={(e) => setTempPolicy({...tempPolicy, requireNumbers: e.target.checked})} /><label>Require Numbers</label></div>
              <div className="flex items-center gap-2"><input type="checkbox" checked={tempPolicy.requireSpecialChars} onChange={(e) => setTempPolicy({...tempPolicy, requireSpecialChars: e.target.checked})} /><label>Require Special Characters</label></div>
              <div><label className="block text-sm font-medium mb-1">Password Expiry (days)</label><input type="number" value={tempPolicy.expiryDays} onChange={(e) => setTempPolicy({...tempPolicy, expiryDays: parseInt(e.target.value)})} className="w-full p-2 border rounded" /></div>
              <div className="flex gap-3"><button onClick={handleSavePolicy} className="bg-blue-600 text-white px-4 py-2 rounded">Save</button><button onClick={() => setShowPolicyEditor(false)} className="border px-4 py-2 rounded">Cancel</button></div>
            </div>
          ) : (
            <div className="grid gap-2 text-sm">
              <p><strong>Minimum Length:</strong> {passwordPolicy.minLength}</p>
              <p><strong>Require Uppercase:</strong> {passwordPolicy.requireUppercase ? 'Yes' : 'No'}</p>
              <p><strong>Require Lowercase:</strong> {passwordPolicy.requireLowercase ? 'Yes' : 'No'}</p>
              <p><strong>Require Numbers:</strong> {passwordPolicy.requireNumbers ? 'Yes' : 'No'}</p>
              <p><strong>Require Special Characters:</strong> {passwordPolicy.requireSpecialChars ? 'Yes' : 'No'}</p>
              <p><strong>Password Expiry:</strong> {passwordPolicy.expiryDays} days</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Login Attempts */}
      <Card className="border-0 shadow-md bg-white">
        <CardHeader>
          <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600" />
            Recent Login Attempts
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr><th className="text-left p-2">User</th><th>Status</th><th>IP Address</th><th>Time</th></tr>
            </thead>
            <tbody>
              {loginAttempts.slice(0, 10).map(attempt => (
                <tr key={attempt.id} className="border-b">
                  <td className="p-2">{attempt.userId || 'Unknown'}</td>
                  <td className="p-2"><span className={`px-2 py-1 rounded-full text-xs ${attempt.success ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{attempt.success ? 'Success' : 'Failed'}</span></td>
                  <td className="p-2">{attempt.ip || '127.0.0.1'}</td>
                  <td className="p-2">{new Date(attempt.timestamp).toLocaleString()}</td>
                </tr>
              ))}
              {loginAttempts.length === 0 && <tr><td colSpan="4" className="text-center p-4 text-gray-500">No login attempts recorded</td></tr>}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Blocked Users */}
      <Card className="border-0 shadow-md bg-white">
        <CardHeader>
          <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Ban className="h-5 w-5 text-blue-600" />
            Blocked Users
          </CardTitle>
        </CardHeader>
        <CardContent>
          {blockedUsers.length === 0 ? (
            <p className="text-center text-gray-500 py-4">No blocked users</p>
          ) : (
            <div className="space-y-2">
              {blockedUsers.map(blocked => (
                <div key={blocked.userId} className="flex justify-between items-center border-b pb-2">
                  <div><p className="font-medium">User ID: {blocked.userId}</p><p className="text-xs text-gray-500">Reason: {blocked.reason} • Blocked: {new Date(blocked.blockedAt).toLocaleDateString()}</p></div>
                  <button onClick={() => handleUnblock(blocked.userId)} className="flex items-center gap-1 text-blue-600 hover:underline"><Unlock className="h-4 w-4" /> Unblock</button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Active Sessions */}
      <Card className="border-0 shadow-md bg-white">
        <CardHeader>
          <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Server className="h-5 w-5 text-blue-600" />
            Active Sessions
          </CardTitle>
        </CardHeader>
        <CardContent>
          {activeSessions.length === 0 ? (
            <p className="text-center text-gray-500 py-4">No active sessions</p>
          ) : (
            <div className="space-y-2">
              {activeSessions.map(session => (
                <div key={session.userId} className="flex justify-between items-center border-b pb-2">
                  <div><p className="font-medium">{session.userName}</p><p className="text-xs text-gray-500">IP: {session.ip} • Device: {session.device} • Login: {new Date(session.loginTime).toLocaleString()}</p></div>
                  <button onClick={() => handleRevokeSession(session.userId)} className="text-red-600 text-sm hover:underline">Revoke</button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>


    </div>
  );
};

export default SecurityCenter;
