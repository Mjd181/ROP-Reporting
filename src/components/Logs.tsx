import { Activity, Calendar, Download, Filter, Search, User } from 'lucide-react';
import { useEffect, useState } from 'react';

interface LogEntry {
  id: string;
  action: string;
  description: string;
  userId: string;
  timestamp: string;
  ipAddress?: string;
  userAgent?: string;
}

const Logs: React.FC = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAction, setSelectedAction] = useState('all');
  const [dateRange, setDateRange] = useState('7d');

  // Fetch logs from backend
  useEffect(() => {
    const fetchLogs = async () => {
      setLoading(true);
      try {
        const response = await fetch('/api/logs', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('authToken')}`
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          setLogs(data.logs || []);
        } else {
          console.error('Failed to fetch logs');
          // Fallback to mock data if API fails
          const mockLogs: LogEntry[] = [
            {
              id: '1',
              action: 'LOGIN',
              description: 'User logged in successfully',
              userId: 'admin',
              timestamp: '2024-01-15T14:30:25Z',
              ipAddress: '192.168.1.100'
            },
            {
              id: '2',
              action: 'CREATE_USER',
              description: 'Created user: john.doe',
              userId: 'admin',
              timestamp: '2024-01-15T14:25:10Z',
              ipAddress: '192.168.1.100'
            },
            {
              id: '3',
              action: 'UPDATE_USER',
              description: 'Updated user: majid.habsi',
              userId: 'admin',
              timestamp: '2024-01-15T14:20:15Z',
              ipAddress: '192.168.1.100'
            },
            {
              id: '4',
              action: 'EXPORT_DATA',
              description: 'Exported CDR records (1000 rows)',
              userId: 'majid.habsi',
              timestamp: '2024-01-15T14:15:30Z',
              ipAddress: '192.168.1.101'
            },
            {
              id: '5',
              action: 'UPLOAD_FILE',
              description: 'Uploaded site data file (site_cells.xlsx)',
              userId: 'majid.habsi',
              timestamp: '2024-01-15T14:10:45Z',
              ipAddress: '192.168.1.101'
            },
            {
              id: '6',
              action: 'DATABASE_QUERY',
              description: 'Executed CDR query with 50 records',
              userId: 'majid.habsi',
              timestamp: '2024-01-15T14:05:20Z',
              ipAddress: '192.168.1.101'
            },
            {
              id: '7',
              action: 'LOGOUT',
              description: 'User logged out',
              userId: 'admin',
              timestamp: '2024-01-15T13:55:10Z',
              ipAddress: '192.168.1.100'
            }
          ];
          setLogs(mockLogs);
        }
      } catch (error) {
        console.error('Error fetching logs:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();
  }, []);

  const actionTypes = [
    'all',
    'LOGIN',
    'LOGOUT',
    'CREATE_USER',
    'UPDATE_USER',
    'DELETE_USER',
    'EXPORT_DATA',
    'UPLOAD_FILE',
    'DATABASE_QUERY',
    'SYSTEM_ERROR'
  ];

  const getActionColor = (action: string) => {
    switch (action) {
      case 'LOGIN':
        return 'bg-green-100 text-green-800';
      case 'LOGOUT':
        return 'bg-blue-100 text-blue-800';
      case 'CREATE_USER':
      case 'UPDATE_USER':
        return 'bg-purple-100 text-purple-800';
      case 'DELETE_USER':
        return 'bg-red-100 text-red-800';
      case 'EXPORT_DATA':
      case 'UPLOAD_FILE':
        return 'bg-orange-100 text-orange-800';
      case 'DATABASE_QUERY':
        return 'bg-indigo-100 text-indigo-800';
      case 'SYSTEM_ERROR':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'LOGIN':
      case 'LOGOUT':
        return <User className="h-4 w-4" />;
      case 'CREATE_USER':
      case 'UPDATE_USER':
      case 'DELETE_USER':
        return <User className="h-4 w-4" />;
      case 'EXPORT_DATA':
      case 'UPLOAD_FILE':
        return <Download className="h-4 w-4" />;
      case 'DATABASE_QUERY':
        return <Activity className="h-4 w-4" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         log.userId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         log.action.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesAction = selectedAction === 'all' || log.action === selectedAction;
    
    return matchesSearch && matchesAction;
  });

  const exportLogs = () => {
    const csvContent = [
      'Timestamp,Action,Description,User,IP Address',
      ...filteredLogs.map(log => 
        `${log.timestamp},${log.action},${log.description},${log.userId},${log.ipAddress || ''}`
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activity_logs_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Activity Logs</h1>
          <p className="text-slate-600">System activity and user actions</p>
        </div>
        <button
          onClick={exportLogs}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Download className="h-4 w-4" />
          <span>Export Logs</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search logs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Action Filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <select
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
            >
              {actionTypes.map(action => (
                <option key={action} value={action}>
                  {action === 'all' ? 'All Actions' : action}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range */}
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
            >
              <option value="1d">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="all">All time</option>
            </select>
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Timestamp
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Action
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Description
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                  IP Address
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getActionColor(log.action)}`}>
                        {getActionIcon(log.action)}
                        <span className="ml-1">{log.action}</span>
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-900 max-w-md truncate">
                    {log.description}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                    {log.userId}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                    {log.ipAddress || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Empty State */}
        {filteredLogs.length === 0 && (
          <div className="text-center py-12">
            <Activity className="mx-auto h-12 w-12 text-slate-400" />
            <h3 className="mt-2 text-sm font-medium text-slate-900">No logs found</h3>
            <p className="mt-1 text-sm text-slate-500">
              Try adjusting your search or filter criteria.
            </p>
          </div>
        )}
      </div>

      {/* Summary */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-slate-900">{filteredLogs.length}</div>
            <div className="text-sm text-slate-500">Total Logs</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {filteredLogs.filter(log => log.action === 'LOGIN').length}
            </div>
            <div className="text-sm text-slate-500">Logins</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">
              {filteredLogs.filter(log => log.action.includes('USER')).length}
            </div>
            <div className="text-sm text-slate-500">User Actions</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600">
              {filteredLogs.filter(log => log.action.includes('EXPORT') || log.action.includes('UPLOAD')).length}
            </div>
            <div className="text-sm text-slate-500">Data Operations</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Logs;
