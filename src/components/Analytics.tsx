import { Activity, BarChart3, Calendar, Database, MapPin, PieChart, Signal, TrendingDown, TrendingUp } from 'lucide-react';
import React, { useState } from 'react';
import CDRUpload from './CDRUpload';
import MTASUpload from './MTASUpload';
import MovementMap from './MovementMap';
import SiteCellMap from './SiteCellMap';

const Analytics: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('7d');
  const [selectedChart, setSelectedChart] = useState('volume');
  const [selectedCellId, setSelectedCellId] = useState<string>('');
  const [selectedSiteName, setSelectedSiteName] = useState<string>('');
  const [activeMapTab, setActiveMapTab] = useState<'movement' | 'sites'>('sites');
  const [activeSection, setActiveSection] = useState<'analytics' | 'cdr-upload' | 'mtas-upload'>('analytics');

  const callVolumeData = [
    { day: 'Mon', calls: 145, revenue: 45.50 },
    { day: 'Tue', calls: 167, revenue: 52.30 },
    { day: 'Wed', calls: 189, revenue: 58.90 },
    { day: 'Thu', calls: 156, revenue: 48.75 },
    { day: 'Fri', calls: 178, revenue: 55.20 },
    { day: 'Sat', calls: 134, revenue: 42.10 },
    { day: 'Sun', calls: 123, revenue: 38.45 },
  ];

  const callTypeDistribution = [
    { type: 'Incoming', percentage: 45, color: 'bg-blue-500' },
    { type: 'Outgoing', percentage: 35, color: 'bg-green-500' },
    { type: 'Missed', percentage: 20, color: 'bg-red-500' },
  ];

  const topNumbers = [
    { number: '+968 1234 5678', calls: 45, duration: '3h 22m' },
    { number: '+968 9876 5432', calls: 38, duration: '2h 45m' },
    { number: '+968 4567 8901', calls: 32, duration: '2h 18m' },
    { number: '+968 7890 1234', calls: 28, duration: '1h 55m' },
    { number: '+968 3210 6543', calls: 25, duration: '1h 42m' },
  ];

  // Mock movement data for Oman
  const movementData = [
    {
      id: '1',
      cellId: 'OM001',
      siteName: 'Muscat Central',
      latitude: 23.5880,
      longitude: 58.3829,
      timestamp: '2024-01-15T14:30:00Z',
      signalStrength: 85,
      callDuration: 320,
      callType: 'outgoing'
    },
    {
      id: '2',
      cellId: 'OM002',
      siteName: 'Salalah Tower',
      latitude: 17.0151,
      longitude: 54.0924,
      timestamp: '2024-01-15T15:45:00Z',
      signalStrength: 72,
      callDuration: 180,
      callType: 'incoming'
    },
    {
      id: '3',
      cellId: 'OM003',
      siteName: 'Sohar Industrial',
      latitude: 24.3641,
      longitude: 56.7466,
      timestamp: '2024-01-15T16:20:00Z',
      signalStrength: 65,
      callDuration: 0,
      callType: 'missed'
    },
    {
      id: '4',
      cellId: 'OM004',
      siteName: 'Nizwa Fort',
      latitude: 22.9333,
      longitude: 57.5333,
      timestamp: '2024-01-15T17:10:00Z',
      signalStrength: 90,
      callDuration: 450,
      callType: 'outgoing'
    },
    {
      id: '5',
      cellId: 'OM005',
      siteName: 'Sur Port',
      latitude: 22.5667,
      longitude: 59.5289,
      timestamp: '2024-01-15T18:30:00Z',
      signalStrength: 78,
      callDuration: 210,
      callType: 'incoming'
    },
    {
      id: '6',
      cellId: 'OM006',
      siteName: 'Ibri City',
      latitude: 23.2254,
      longitude: 56.5156,
      timestamp: '2024-01-15T19:15:00Z',
      signalStrength: 55,
      callDuration: 120,
      callType: 'outgoing'
    }
  ];

  const uniqueCellIds = Array.from(new Set(movementData.map(m => m.cellId)));
  const uniqueSiteNames = Array.from(new Set(movementData.map(m => m.siteName)));

  const getMaxValue = (data: any[], key: string) => {
    return Math.max(...data.map(item => item[key]));
  };

  const maxCalls = getMaxValue(callVolumeData, 'calls');

  return (
    <div className="space-y-6">
      {/* Main Section Tabs */}
      <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
        <div className="flex space-x-1">
          <button
            onClick={() => setActiveSection('analytics')}
            className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeSection === 'analytics'
                ? 'bg-blue-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <BarChart3 className="h-4 w-4" />
              <span>Analytics Dashboard</span>
            </div>
          </button>
          <button
            onClick={() => setActiveSection('cdr-upload')}
            className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeSection === 'cdr-upload'
                ? 'bg-blue-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <Signal className="h-4 w-4" />
              <span>CDR Upload</span>
            </div>
          </button>
          <button
            onClick={() => setActiveSection('mtas-upload')}
            className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeSection === 'mtas-upload'
                ? 'bg-blue-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <Database className="h-4 w-4" />
              <span>MTAS Upload</span>
            </div>
          </button>
        </div>
      </div>

      {activeSection === 'analytics' && (
        <>
          {/* Page Header */}
          <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Analytics</h1>
          <p className="text-gray-400">Call analytics and insights</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Calendar className="h-4 w-4 text-gray-400" />
            <select
              className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400">Total Calls</p>
              <p className="text-2xl font-bold text-white">1,092</p>
            </div>
            <div className="p-3 rounded-full bg-blue-500">
              <Activity className="h-6 w-6 text-white" />
            </div>
          </div>
          <div className="flex items-center mt-4">
            <TrendingUp className="h-4 w-4 text-green-400" />
            <span className="ml-2 text-sm font-medium text-green-400">+12.5%</span>
            <span className="ml-2 text-sm text-gray-400">from last period</span>
          </div>
        </div>

        <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400">Total Revenue</p>
              <p className="text-2xl font-bold text-white">$341.20</p>
            </div>
            <div className="p-3 rounded-full bg-green-500">
              <TrendingUp className="h-6 w-6 text-white" />
            </div>
          </div>
          <div className="flex items-center mt-4">
            <TrendingUp className="h-4 w-4 text-green-400" />
            <span className="ml-2 text-sm font-medium text-green-400">+8.3%</span>
            <span className="ml-2 text-sm text-gray-400">from last period</span>
          </div>
        </div>

        <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400">Avg Call Duration</p>
              <p className="text-2xl font-bold text-white">4m 32s</p>
            </div>
            <div className="p-3 rounded-full bg-yellow-500">
              <BarChart3 className="h-6 w-6 text-white" />
            </div>
          </div>
          <div className="flex items-center mt-4">
            <TrendingDown className="h-4 w-4 text-red-400" />
            <span className="ml-2 text-sm font-medium text-red-400">-2.1%</span>
            <span className="ml-2 text-sm text-gray-400">from last period</span>
          </div>
        </div>

        <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400">Success Rate</p>
              <p className="text-2xl font-bold text-white">94.2%</p>
            </div>
            <div className="p-3 rounded-full bg-purple-500">
              <PieChart className="h-6 w-6 text-white" />
            </div>
          </div>
          <div className="flex items-center mt-4">
            <TrendingUp className="h-4 w-4 text-green-400" />
            <span className="ml-2 text-sm font-medium text-green-400">+1.8%</span>
            <span className="ml-2 text-sm text-gray-400">from last period</span>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Call Volume Chart */}
        <div className="lg:col-span-2 bg-gray-900 rounded-lg p-6 border border-gray-800">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Call Volume Trend</h3>
            <div className="flex space-x-2">
              <button 
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  selectedChart === 'volume' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
                onClick={() => setSelectedChart('volume')}
              >
                Volume
              </button>
              <button 
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  selectedChart === 'revenue' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
                onClick={() => setSelectedChart('revenue')}
              >
                Revenue
              </button>
            </div>
          </div>
          
          <div className="h-64 flex items-end justify-between space-x-2">
            {callVolumeData.map((data, index) => {
              const height = selectedChart === 'volume' 
                ? (data.calls / maxCalls) * 100 
                : (data.revenue / Math.max(...callVolumeData.map(d => d.revenue))) * 100;
              
              return (
                <div key={index} className="flex-1 flex flex-col items-center">
                  <div 
                    className="w-full bg-gradient-to-t from-blue-600 to-blue-400 rounded-t transition-all duration-300" 
                    style={{ height: `${height}%` }}
                  />
                  <div className="mt-2 text-xs text-gray-400">{data.day}</div>
                </div>
              );
            })}
          </div>
          
          <div className="mt-4 text-center text-sm text-gray-400">
            {selectedChart === 'volume' ? 'Call Volume' : 'Revenue ($)'} by Day
          </div>
        </div>

        {/* Call Type Distribution */}
        <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
          <h3 className="text-lg font-semibold text-white mb-6">Call Type Distribution</h3>
          
          <div className="space-y-4">
            {callTypeDistribution.map((item, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-4 h-4 rounded-full ${item.color}`} />
                  <span className="text-sm text-white">{item.type}</span>
                </div>
                <span className="text-sm font-medium text-white">{item.percentage}%</span>
              </div>
            ))}
          </div>
          
          {/* Pie Chart Visualization */}
          <div className="mt-6 relative w-32 h-32 mx-auto">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              {callTypeDistribution.map((item, index) => {
                const previousPercentages = callTypeDistribution
                  .slice(0, index)
                  .reduce((sum, curr) => sum + curr.percentage, 0);
                const startAngle = (previousPercentages / 100) * 360;
                const endAngle = ((previousPercentages + item.percentage) / 100) * 360;
                
                const x1 = 50 + 40 * Math.cos((startAngle * Math.PI) / 180);
                const y1 = 50 + 40 * Math.sin((startAngle * Math.PI) / 180);
                const x2 = 50 + 40 * Math.cos((endAngle * Math.PI) / 180);
                const y2 = 50 + 40 * Math.sin((endAngle * Math.PI) / 180);
                
                const largeArcFlag = item.percentage > 50 ? 1 : 0;
                
                return (
                  <path
                    key={index}
                    d={`M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
                    fill={item.color.replace('bg-', '').replace('-500', '') === 'blue' ? '#3B82F6' :
                          item.color.replace('bg-', '').replace('-500', '') === 'green' ? '#10B981' : '#EF4444'}
                  />
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Network Maps */}
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white">Network Maps</h3>
          
          {/* Map Type Tabs */}
          <div className="flex bg-gray-800 rounded-lg p-1">
            <button
              onClick={() => setActiveMapTab('sites')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeMapTab === 'sites'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Site & Cell Network
            </button>
            <button
              onClick={() => setActiveMapTab('movement')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeMapTab === 'movement'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Movement Tracking
            </button>
          </div>
        </div>

        {/* Movement Tracking Filters (only show when movement tab is active) */}
        {activeMapTab === 'movement' && (
          <div className="flex items-center space-x-4 mb-4">
            <div className="flex items-center space-x-2">
              <Signal className="h-4 w-4 text-gray-400" />
              <select
                className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                value={selectedCellId}
                onChange={(e) => setSelectedCellId(e.target.value)}
              >
                <option value="">All Cell IDs</option>
                {uniqueCellIds.map(cellId => (
                  <option key={cellId} value={cellId}>{cellId}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center space-x-2">
              <MapPin className="h-4 w-4 text-gray-400" />
              <select
                className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                value={selectedSiteName}
                onChange={(e) => setSelectedSiteName(e.target.value)}
              >
                <option value="">All Sites</option>
                {uniqueSiteNames.map(siteName => (
                  <option key={siteName} value={siteName}>{siteName}</option>
                ))}
              </select>
            </div>
          </div>
        )}
        
        {/* Map Content */}
        {activeMapTab === 'sites' ? (
          <SiteCellMap />
        ) : (
          <MovementMap 
            movements={movementData}
            selectedCellId={selectedCellId}
            selectedSiteName={selectedSiteName}
          />
        )}
      </div>

      {/* Top Numbers */}
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <h3 className="text-lg font-semibold text-white mb-6">Most Called Numbers</h3>
        
        <div className="space-y-4">
          {topNumbers.map((number, index) => (
            <div key={index} className="flex items-center justify-between p-4 bg-gray-800 rounded-lg">
              <div className="flex items-center space-x-4">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                  <span className="text-sm font-bold text-white">{index + 1}</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{number.number}</p>
                  <p className="text-xs text-gray-400">{number.calls} calls</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-white">{number.duration}</p>
                <p className="text-xs text-gray-400">Total duration</p>
              </div>
            </div>
          ))}
        </div>
      </div>
        </>
      )}
      
      {activeSection === 'cdr-upload' && (
        <CDRUpload />
      )}
      
      {activeSection === 'mtas-upload' && (
        <MTASUpload />
      )}
    </div>
  );
};

export default Analytics;
