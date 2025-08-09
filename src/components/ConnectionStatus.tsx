import { AlertCircle, Clock, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';

interface HealthStatus {
  status: string;
  server: string;
  databases: {
    sqlserver: string;
    postgresql: string;
  };
  timestamp: string;
}

interface ConnectionStatusProps {
  className?: string;
}

const ConnectionStatus: React.FC<ConnectionStatusProps> = ({ className = '' }) => {
  const [healthStatus, setHealthStatus] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/health');
      const data = await response.json();
      setHealthStatus(data);
      setLastChecked(new Date());
    } catch (error) {
      console.error('Failed to fetch health status:', error);
      setHealthStatus({
        status: 'error',
        server: 'disconnected',
        databases: {
          sqlserver: 'disconnected',
          postgresql: 'disconnected'
        },
        timestamp: new Date().toISOString()
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected':
      case 'healthy':
        return 'bg-green-500';
      case 'connecting':
      case 'busy':
        return 'bg-yellow-500';
      case 'disconnected':
      case 'error':
      case 'unhealthy':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
      case 'healthy':
        return <Wifi className="h-4 w-4 text-white" />;
      case 'connecting':
      case 'busy':
        return <Clock className="h-4 w-4 text-white" />;
      case 'disconnected':
      case 'error':
      case 'unhealthy':
        return <WifiOff className="h-4 w-4 text-white" />;
      default:
        return <AlertCircle className="h-4 w-4 text-white" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'connected':
      case 'healthy':
        return 'Connected';
      case 'connecting':
      case 'busy':
        return 'Connecting';
      case 'disconnected':
      case 'error':
      case 'unhealthy':
        return 'Disconnected';
      default:
        return 'Unknown';
    }
  };

  if (loading && !healthStatus) {
    return (
      <div className={`flex items-center space-x-3 p-3 bg-slate-100 rounded-lg ${className}`}>
        <RefreshCw className="h-4 w-4 text-slate-500 animate-spin" />
        <span className="text-sm text-slate-600">Checking connection...</span>
      </div>
    );
  }

  if (!healthStatus) {
    return (
      <div className={`flex items-center space-x-3 p-3 bg-slate-100 rounded-lg ${className}`}>
        <AlertCircle className="h-4 w-4 text-slate-500" />
        <span className="text-sm text-slate-600">Connection status unavailable</span>
      </div>
    );
  }

  const primaryDbStatus = healthStatus.databases.postgresql || healthStatus.databases.sqlserver;

  return (
    <div className={`flex items-center space-x-3 p-3 bg-white border border-slate-200 rounded-lg ${className}`}>
      {/* Status Indicator */}
      <div className={`w-3 h-3 ${getStatusColor(primaryDbStatus)} rounded-full flex items-center justify-center`}>
        {getStatusIcon(primaryDbStatus)}
      </div>
      
      {/* Status Text */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900">
          {getStatusText(primaryDbStatus)}
        </p>
        <p className="text-xs text-slate-500">
          {lastChecked ? `Last checked: ${lastChecked.toLocaleTimeString()}` : 'Never checked'}
        </p>
      </div>

      {/* Refresh Button */}
      <button
        onClick={fetchStatus}
        disabled={loading}
        className="p-1 text-slate-400 hover:text-slate-600 disabled:opacity-50 transition-colors"
        title="Refresh connection status"
      >
        <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
      </button>
    </div>
  );
};

export default ConnectionStatus;


