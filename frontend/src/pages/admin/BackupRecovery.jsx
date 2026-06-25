import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { 
  Database, Download, Upload, RotateCcw, Trash2, 
  CheckCircle, AlertCircle, Clock, Calendar, 
  HardDrive, RefreshCw, Bell, FileJson
} from 'lucide-react';
import { 
  getBackups, createBackup, restoreBackup, 
  addAuditLog, getUsers, getRoles, getPermissions, 
  getAuditLogs, getEvidence, getReports
} from '../../services/adminStorageService';

const BackupRecovery = () => {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [restoreStatus, setRestoreStatus] = useState(null);
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(false);
  const [autoBackupInterval, setAutoBackupInterval] = useState('daily');

  useEffect(() => {
    loadBackups();
    loadAutoBackupSettings();
  }, []);

  const loadBackups = () => {
    setBackups(getBackups());
  };

  const loadAutoBackupSettings = () => {
    const saved = localStorage.getItem('auto_backup_enabled');
    setAutoBackupEnabled(saved === 'true');
    const interval = localStorage.getItem('auto_backup_interval');
    if (interval) setAutoBackupInterval(interval);
  };

  const handleCreateBackup = async () => {
    setLoading(true);
    try {
      // Simulate async operation
      await new Promise(resolve => setTimeout(resolve, 500));
      const newBackup = createBackup();
      loadBackups();
      setRestoreStatus({ type: 'success', message: `Backup "${newBackup.name}" created successfully` });
      setTimeout(() => setRestoreStatus(null), 3000);
    } catch (error) {
      setRestoreStatus({ type: 'error', message: 'Failed to create backup' });
      setTimeout(() => setRestoreStatus(null), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreBackup = async (backupId, backupName) => {
    if (window.confirm(`Restoring "${backupName}" will overwrite current data. Are you sure?`)) {
      setLoading(true);
      try {
        await new Promise(resolve => setTimeout(resolve, 800));
        restoreBackup(backupId);
        loadBackups();
        setRestoreStatus({ type: 'success', message: `Backup "${backupName}" restored successfully` });
        setTimeout(() => setRestoreStatus(null), 3000);
      } catch (error) {
        setRestoreStatus({ type: 'error', message: 'Restore failed' });
        setTimeout(() => setRestoreStatus(null), 3000);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleDownloadBackup = (backup) => {
    const dataStr = JSON.stringify(backup.data, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `${backup.name}.json`;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    addAuditLog({ action: 'DOWNLOAD_BACKUP', details: `Downloaded backup ${backup.name}` });
  };

  const handleDeleteBackup = (backupId) => {
    if (window.confirm('Delete this backup permanently?')) {
      const updatedBackups = backups.filter(b => b.id !== backupId);
      localStorage.setItem('admin_backups', JSON.stringify(updatedBackups));
      setBackups(updatedBackups);
      addAuditLog({ action: 'DELETE_BACKUP', details: `Deleted backup ${backupId}` });
    }
  };

  const handleToggleAutoBackup = () => {
    const newValue = !autoBackupEnabled;
    setAutoBackupEnabled(newValue);
    localStorage.setItem('auto_backup_enabled', newValue);
    if (newValue) {
      // Simulate scheduling (in real app, would set an interval)
      addAuditLog({ action: 'ENABLE_AUTO_BACKUP', details: `Auto backup enabled (${autoBackupInterval})` });
    } else {
      addAuditLog({ action: 'DISABLE_AUTO_BACKUP', details: 'Auto backup disabled' });
    }
  };

  const handleIntervalChange = (e) => {
    const interval = e.target.value;
    setAutoBackupInterval(interval);
    localStorage.setItem('auto_backup_interval', interval);
    if (autoBackupEnabled) {
      addAuditLog({ action: 'UPDATE_AUTO_BACKUP', details: `Auto backup interval changed to ${interval}` });
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  const getStorageStats = () => {
    const users = getUsers();
    const roles = getRoles();
    const permissions = getPermissions();
    const auditLogs = getAuditLogs();
    const evidence = getEvidence();
    const reports = getReports();
    const totalRecords = users.length + roles.length + Object.keys(permissions).length + auditLogs.length + evidence.length + reports.length;
    return { totalRecords, lastBackup: backups[0]?.createdAt || null };
  };

  const stats = getStorageStats();

  return (
    <div className="bg-blue-50 min-h-screen p-6 space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Maintenance</p>
        <h1 className="text-2xl font-bold text-gray-800">Backup & Recovery</h1>
        <p className="text-sm text-gray-500 mt-1">Create, download, and restore system backups</p>
      </div>

      {/* Status message */}
      {restoreStatus && (
        <div className={`flex items-center gap-3 p-4 rounded-xl ${restoreStatus.type === 'success' ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'}`}>
          {restoreStatus.type === 'success' ? <CheckCircle className="h-5 w-5 text-emerald-600" /> : <AlertCircle className="h-5 w-5 text-red-600" />}
          <span className={restoreStatus.type === 'success' ? 'text-emerald-800' : 'text-red-800'}>{restoreStatus.message}</span>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-0 shadow-md bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <Database className="h-5 w-5 text-blue-600" />
              Create Backup
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 mb-4">Create a full backup of all system data including users, roles, permissions, audit logs, evidence, and reports.</p>
            <button
              onClick={handleCreateBackup}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <HardDrive className="h-4 w-4" />}
              {loading ? 'Creating...' : 'Create New Backup'}
            </button>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <Bell className="h-5 w-5 text-blue-600" />
              Scheduled Backups
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Auto Backup</span>
                <button
                  onClick={handleToggleAutoBackup}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${autoBackupEnabled ? 'bg-blue-600' : 'bg-gray-300'}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${autoBackupEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Frequency:</span>
                <select
                  value={autoBackupInterval}
                  onChange={handleIntervalChange}
                  className="p-1 border rounded text-sm"
                  disabled={!autoBackupEnabled}
                >
                  <option value="hourly">Hourly</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>
              <p className="text-xs text-gray-400 mt-1">
                {autoBackupEnabled ? `Auto backup will run ${autoBackupInterval}.` : 'Enable to schedule automatic backups.'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Storage Stats */}
      <Card className="border-0 shadow-md bg-white">
        <CardHeader>
          <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <FileJson className="h-5 w-5 text-blue-600" />
            Storage Overview
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <div><p className="text-sm text-gray-500">Total Records</p><p className="text-2xl font-bold text-gray-800">{stats.totalRecords}</p></div>
          <div><p className="text-sm text-gray-500">Last Backup</p><p className="text-2xl font-bold text-gray-800">{stats.lastBackup ? new Date(stats.lastBackup).toLocaleString() : 'Never'}</p></div>
        </CardContent>
      </Card>

      {/* Backup History */}
      <Card className="border-0 shadow-md bg-white">
        <CardHeader>
          <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Clock className="h-5 w-5 text-blue-600" />
            Backup History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {backups.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Database className="h-12 w-12 mx-auto text-gray-300 mb-3" />
              <p>No backups created yet</p>
              <p className="text-xs">Click "Create New Backup" to get started</p>
            </div>
          ) : (
            <div className="space-y-3">
              {backups.map(backup => (
                <div key={backup.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 border rounded-lg hover:bg-gray-50 transition">
                  <div className="mb-2 sm:mb-0">
                    <p className="font-semibold text-gray-800">{backup.name}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-gray-500 mt-1">
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {new Date(backup.createdAt).toLocaleString()}</span>
                      <span className="flex items-center gap-1"><HardDrive className="h-3 w-3" /> {formatFileSize(backup.size)}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleDownloadBackup(backup)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                      title="Download"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleRestoreBackup(backup.id, backup.name)}
                      className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition"
                      title="Restore"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteBackup(backup.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card className="border-0 shadow-md bg-white border-l-4 border-l-blue-500">
        <CardHeader>
          <CardTitle className="text-md font-semibold text-gray-800">How to Use Backup & Recovery</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-gray-600 space-y-1">
          <p>• <strong>Create Backup:</strong> Saves all system data (users, roles, permissions, logs, evidence, reports) to your browser's storage.</p>
          <p>• <strong>Download:</strong> Exports a backup as a JSON file for external storage.</p>
          <p>• <strong>Restore:</strong> Overwrites current data with a previous backup. Use with caution.</p>
          <p>• <strong>Scheduled Backups:</strong> Enable automatic backups at chosen intervals.</p>
        </CardContent>
      </Card>


    </div>
  );
};

export default BackupRecovery;
