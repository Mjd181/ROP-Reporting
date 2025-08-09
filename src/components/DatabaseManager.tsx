import { AlertCircle, CheckCircle, Database, RefreshCw, Server, XCircle } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import api from '../services/api';

interface DatabaseStatus {
  activeDatabase: string;
  connections: {
    sqlserver: boolean;
    postgresql: boolean;
  };
  config: {
    sqlserver: {
      host: string;
      port: number;
      database: string;
      user: string;
    };
    postgresql: {
      host: string;
      port: number;
      database: string;
      user: string;
    };
  };
}

interface HealthStatus {
  status: string;
  databases: {
    sqlserver: string;
    postgresql: string;
  };
}

const DatabaseManager: React.FC = () => {
  const [dbStatus, setDbStatus] = useState<DatabaseStatus | null>(null);
  const [healthStatus, setHealthStatus] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showConfig, setShowConfig] = useState<'sqlserver' | 'postgresql' | null>(null);
  
  // Configuration forms state
  const [sqlServerConfig, setSqlServerConfig] = useState({
    host: '10.14.25.100',
    port: 30002,
    database: 'DataMart',
    user: 'majid_alhabsi2',
    password: '4mf1iwhcplQLEGkRTBOv'
  });
  
  const [postgresConfig, setPostgresConfig] = useState({
    host: 'localhost',
    port: 5432,
    database: 'postgres',
    user: 'postgres',
    password: '',
    ssl: false
  });

  const fetchStatus = async () => {
    try {
      const [statusRes, healthRes] = await Promise.all([
        api.get('/api/database/status'),
        api.get('/api/health')
      ]);
      setDbStatus(statusRes.data);
      setHealthStatus(healthRes.data);
    } catch (error) {
      console.error('Error fetching database status:', error);
      // Set default values if API calls fail
      setDbStatus({
        activeDatabase: 'sqlserver',
        connections: { sqlserver: false, postgresql: false },
        config: {
          sqlserver: { host: '10.14.25.100', port: 30002, database: 'DataMart', user: 'majid_alhabsi2' },
          postgresql: { host: 'localhost', port: 5432, database: 'postgres', user: 'postgres' }
        }
      });
      setHealthStatus({
        status: 'degraded',
        databases: { sqlserver: 'disconnected', postgresql: 'disconnected' }
      });
    }
  };

  const switchDatabase = async (database: string) => {
    setLoading(true);
    setMessage('');
    try {
      const response = await api.post('/api/database/switch', { database });
      setMessage(response.data.message);
      await fetchStatus();
    } catch (error: any) {
      setMessage(error.response?.data?.error || 'Failed to switch database');
    } finally {
      setLoading(false);
    }
  };

  const reconnectDatabase = async (database: string) => {
    setLoading(true);
    setMessage('');
    try {
      const response = await api.post('/api/database/reconnect', { database });
      setMessage(response.data.message);
      await fetchStatus();
    } catch (error: any) {
      setMessage(error.response?.data?.error || 'Failed to reconnect database');
    } finally {
      setLoading(false);
    }
  };

  const updateDatabaseConfig = async (database: string, config: any) => {
    setLoading(true);
    setMessage('');
    try {
      const response = await api.post('/api/database/config', { database, config });
      setMessage(response.data.message);
      await fetchStatus();
      setShowConfig(null); // Close config form
    } catch (error: any) {
      setMessage(error.response?.data?.error || 'Failed to update database configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleSqlServerConfigSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateDatabaseConfig('sqlserver', {
      server: sqlServerConfig.host,
      port: sqlServerConfig.port,
      database: sqlServerConfig.database,
      user: sqlServerConfig.user,
      password: sqlServerConfig.password
    });
  };

  const handlePostgresConfigSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateDatabaseConfig('postgresql', postgresConfig);
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 10000); // Refresh every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected':
        return 'text-green-400';
      case 'error':
        return 'text-red-400';
      default:
        return 'text-yellow-400';
    }
  };

  if (!dbStatus || !healthStatus) {
    return (
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-gray-400">Loading database connections...</p>
            <p className="text-gray-500 text-sm mt-2">Checking SQL Server and PostgreSQL status</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white flex items-center">
          <Database className="h-5 w-5 mr-2" />
          Database Connections
        </h3>
        <button
          onClick={fetchStatus}
          disabled={loading}
          className="text-gray-400 hover:text-white transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {message && (
        <div className="mb-4 p-3 bg-blue-900/50 border border-blue-700 rounded-md">
          <p className="text-blue-300 text-sm">{message}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* SQL Server */}
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-white font-medium flex items-center">
              <Server className="h-4 w-4 mr-2" />
              SQL Server (DataMart)
            </h4>
            {getStatusIcon(healthStatus.databases.sqlserver)}
          </div>
          
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">Host:</span>
              <span className="text-white">{dbStatus.config.sqlserver.host}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Port:</span>
              <span className="text-white">{dbStatus.config.sqlserver.port}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Database:</span>
              <span className="text-white">{dbStatus.config.sqlserver.database}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">User:</span>
              <span className="text-white">{dbStatus.config.sqlserver.user}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Status:</span>
              <span className={getStatusColor(healthStatus.databases.sqlserver)}>
                {healthStatus.databases.sqlserver}
              </span>
            </div>
          </div>

          <div className="flex space-x-2 mt-4">
            <button
              onClick={() => switchDatabase('sqlserver')}
              disabled={loading || !dbStatus.connections.sqlserver || dbStatus.activeDatabase === 'sqlserver'}
              className={`px-3 py-1 text-xs rounded-md transition-colors ${
                dbStatus.activeDatabase === 'sqlserver'
                  ? 'bg-blue-600 text-white cursor-not-allowed'
                  : dbStatus.connections.sqlserver
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-600 text-gray-400 cursor-not-allowed'
              }`}
            >
              {dbStatus.activeDatabase === 'sqlserver' ? 'Active' : 'Switch To'}
            </button>
            <button
              onClick={() => reconnectDatabase('sqlserver')}
              disabled={loading}
              className="px-3 py-1 text-xs bg-yellow-600 text-white rounded-md hover:bg-yellow-700 transition-colors"
            >
              Reconnect
            </button>
            <button
              onClick={() => setShowConfig(showConfig === 'sqlserver' ? null : 'sqlserver')}
              className="px-3 py-1 text-xs bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            >
              {showConfig === 'sqlserver' ? 'Cancel' : 'Configure'}
            </button>
          </div>
        </div>

        {/* PostgreSQL/Greenplum */}
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-white font-medium flex items-center">
              <Database className="h-4 w-4 mr-2" />
              PostgreSQL/Greenplum
            </h4>
            {getStatusIcon(healthStatus.databases.postgresql)}
          </div>
          
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">Host:</span>
              <span className="text-white">{dbStatus.config.postgresql.host}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Port:</span>
              <span className="text-white">{dbStatus.config.postgresql.port}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Database:</span>
              <span className="text-white">{dbStatus.config.postgresql.database}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">User:</span>
              <span className="text-white">{dbStatus.config.postgresql.user}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Status:</span>
              <span className={getStatusColor(healthStatus.databases.postgresql)}>
                {healthStatus.databases.postgresql}
              </span>
            </div>
          </div>

          <div className="flex space-x-2 mt-4">
            <button
              onClick={() => switchDatabase('postgresql')}
              disabled={loading || !dbStatus.connections.postgresql || dbStatus.activeDatabase === 'postgresql'}
              className={`px-3 py-1 text-xs rounded-md transition-colors ${
                dbStatus.activeDatabase === 'postgresql'
                  ? 'bg-blue-600 text-white cursor-not-allowed'
                  : dbStatus.connections.postgresql
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-600 text-gray-400 cursor-not-allowed'
              }`}
            >
              {dbStatus.activeDatabase === 'postgresql' ? 'Active' : 'Switch To'}
            </button>
            <button
              onClick={() => reconnectDatabase('postgresql')}
              disabled={loading}
              className="px-3 py-1 text-xs bg-yellow-600 text-white rounded-md hover:bg-yellow-700 transition-colors"
            >
              Reconnect
            </button>
            <button
              onClick={() => setShowConfig(showConfig === 'postgresql' ? null : 'postgresql')}
              className="px-3 py-1 text-xs bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            >
              {showConfig === 'postgresql' ? 'Cancel' : 'Configure'}
            </button>
          </div>
        </div>
      </div>

      {/* Configuration Forms */}
      {showConfig === 'sqlserver' && (
        <div className="mt-6 bg-gray-800 rounded-lg p-4 border border-gray-700">
          <h4 className="text-white font-medium mb-4">SQL Server Configuration</h4>
          <form onSubmit={handleSqlServerConfigSubmit} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Host</label>
                <input
                  type="text"
                  value={sqlServerConfig.host}
                  onChange={(e) => setSqlServerConfig({...sqlServerConfig, host: e.target.value})}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Port</label>
                <input
                  type="number"
                  value={sqlServerConfig.port}
                  onChange={(e) => setSqlServerConfig({...sqlServerConfig, port: parseInt(e.target.value)})}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Database</label>
                <input
                  type="text"
                  value={sqlServerConfig.database}
                  onChange={(e) => setSqlServerConfig({...sqlServerConfig, database: e.target.value})}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Username</label>
                <input
                  type="text"
                  value={sqlServerConfig.user}
                  onChange={(e) => setSqlServerConfig({...sqlServerConfig, user: e.target.value})}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm text-gray-400 mb-1">Password</label>
                <input
                  type="password"
                  value={sqlServerConfig.password}
                  onChange={(e) => setSqlServerConfig({...sqlServerConfig, password: e.target.value})}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>
            <div className="flex space-x-2">
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Updating...' : 'Update Configuration'}
              </button>
              <button
                type="button"
                onClick={() => setShowConfig(null)}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {showConfig === 'postgresql' && (
        <div className="mt-6 bg-gray-800 rounded-lg p-4 border border-gray-700">
          <h4 className="text-white font-medium mb-4">PostgreSQL/Greenplum Configuration</h4>
          <form onSubmit={handlePostgresConfigSubmit} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Host</label>
                <input
                  type="text"
                  value={postgresConfig.host}
                  onChange={(e) => setPostgresConfig({...postgresConfig, host: e.target.value})}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Port</label>
                <input
                  type="number"
                  value={postgresConfig.port}
                  onChange={(e) => setPostgresConfig({...postgresConfig, port: parseInt(e.target.value)})}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Database</label>
                <input
                  type="text"
                  value={postgresConfig.database}
                  onChange={(e) => setPostgresConfig({...postgresConfig, database: e.target.value})}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Username</label>
                <input
                  type="text"
                  value={postgresConfig.user}
                  onChange={(e) => setPostgresConfig({...postgresConfig, user: e.target.value})}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Password</label>
                <input
                  type="password"
                  value={postgresConfig.password}
                  onChange={(e) => setPostgresConfig({...postgresConfig, password: e.target.value})}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="ssl"
                  checked={postgresConfig.ssl}
                  onChange={(e) => setPostgresConfig({...postgresConfig, ssl: e.target.checked})}
                  className="mr-2"
                />
                <label htmlFor="ssl" className="text-sm text-gray-400">Enable SSL</label>
              </div>
            </div>
            <div className="flex space-x-2">
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Updating...' : 'Update Configuration'}
              </button>
              <button
                type="button"
                onClick={() => setShowConfig(null)}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="mt-6 p-3 bg-gray-800 rounded-md">
        <div className="flex items-center justify-between">
          <span className="text-gray-400 text-sm">Active Database:</span>
          <span className="text-white font-medium capitalize">
            {dbStatus.activeDatabase === 'sqlserver' ? 'SQL Server (DataMart)' : 'PostgreSQL/Greenplum'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default DatabaseManager;
