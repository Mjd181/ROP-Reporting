import { BarChart3, Calendar, ClipboardList, Database, FileText, MapPin, Phone, TrendingUp, Users } from 'lucide-react';
import { useState } from 'react';
import { QueryClient, QueryClientProvider } from 'react-query';
import Analytics from './components/Analytics';
import CDRReportTemplate from './components/CDRReportTemplate';
import CDRReporting from './components/CDRReporting';
import CDRTable from './components/CDRTable';
import ConnectionStatus from './components/ConnectionStatus';
import Dashboard from './components/Dashboard';
import DatabaseManager from './components/DatabaseManager';
import Login from './components/Login';
import Logs from './components/Logs';
import Reports from './components/Reports';
import SiteCellManager from './components/SiteCellManager';
import UserManagement from './components/UserManagement';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  const validCredentials = [
    { username: 'admin', password: 'admin123', email: 'admin@example.com', role: 'admin' },
    { username: 'majid.habsi', password: 'Oman123!', email: 'majid.habsi@vodafone.om', role: 'user' },
  ];

  const handleLogin = (username: string, password: string, adminStatus: boolean) => {
    const isValid = validCredentials.some(
      cred => cred.username === username && cred.password === password
    );

    if (isValid) {
      const user = validCredentials.find(cred => cred.username === username);
      setIsAuthenticated(true);
      setCurrentUser(username);
      setIsAdmin(adminStatus);
      localStorage.setItem('userInfo', JSON.stringify(user));
      localStorage.setItem('currentUser', username);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentUser('');
    setIsAdmin(false);
    localStorage.removeItem('userInfo');
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
  };

  const baseTabs = [
    { id: 'dashboard', name: 'Dashboard', icon: BarChart3 },
    { id: 'cdr-table', name: 'CDR Records', icon: Phone },
    { id: 'cdr-report-template', name: 'CDR Report Template', icon: FileText },
    { id: 'cdr-reporting', name: 'CDR Reporting', icon: ClipboardList },
    { id: 'analytics', name: 'Analytics', icon: TrendingUp },
    { id: 'reports', name: 'Reports', icon: Calendar },
    { id: 'site-cell', name: 'Site & Cell', icon: MapPin },
    { id: 'database', name: 'Database', icon: Database },
  ];

  const adminTabs = [
    { id: 'user-management', name: 'Users', icon: Users },
    { id: 'logs', name: 'Logs', icon: FileText },
  ];

  const allTabs = isAdmin ? [...baseTabs, ...adminTabs] : baseTabs;

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'cdr-table':
        return <CDRTable />;
      case 'cdr-report-template':
        return <CDRReportTemplate />;
      case 'cdr-reporting':
        return <CDRReporting />;
      case 'analytics':
        return <Analytics />;
      case 'reports':
        return <Reports />;
      case 'site-cell':
        return <SiteCellManager />;
      case 'database':
        return <DatabaseManager />;
      case 'user-management':
        return <UserManagement />;
      case 'logs':
        return <Logs />;
      default:
        return <Dashboard />;
    }
  };

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-slate-50">
        {/* Modern Header */}
        <header className="bg-white border-b border-slate-200 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Phone className="h-5 w-5 text-white" />
                </div>
                <h1 className="text-xl font-semibold text-slate-900">CDR Reporting</h1>
                {isAdmin && (
                  <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
                    Admin
                  </span>
                )}
              </div>
              
              <div className="flex items-center space-x-4">
                <ConnectionStatus className="w-64" />
                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    <p className="text-sm font-medium text-slate-900">Welcome, {currentUser}</p>
                    <p className="text-xs text-slate-500">Last updated: {new Date().toLocaleTimeString()}</p>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="px-3 py-1.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Modern Navigation */}
        <nav className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex space-x-8 overflow-x-auto">
              {allTabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {renderActiveTab()}
        </main>
      </div>
    </QueryClientProvider>
  );
}

export default App;
