import { Activity, MapPin, Phone, Users } from 'lucide-react';
import React from 'react';

const Dashboard: React.FC = () => {
  const metrics = [
    {
      title: 'Total Calls',
      value: '2.4M',
      change: '+12.5%',
      changeType: 'positive',
      icon: Phone,
      color: 'bg-blue-500',
    },
    {
      title: 'Active Users',
      value: '847K',
      change: '+8.2%',
      changeType: 'positive',
      icon: Users,
      color: 'bg-green-500',
    },
    {
      title: 'Data Usage',
      value: '156TB',
      change: '+23.1%',
      changeType: 'positive',
      icon: Activity,
      color: 'bg-purple-500',
    },
    {
      title: 'Coverage Sites',
      value: '1,247',
      change: '+2.1%',
      changeType: 'positive',
      icon: MapPin,
      color: 'bg-orange-500',
    },
  ];

  const recentActivity = [
    { id: 1, type: 'call', user: '+968 1234 5678', duration: '5m 32s', time: '2 min ago' },
    { id: 2, type: 'data', user: '+968 9876 5432', usage: '45MB', time: '5 min ago' },
    { id: 3, type: 'sms', user: '+968 4567 8901', message: 'Text message sent', time: '8 min ago' },
    { id: 4, type: 'call', user: '+968 2345 6789', duration: '2m 15s', time: '12 min ago' },
    { id: 5, type: 'data', user: '+968 3456 7890', usage: '128MB', time: '15 min ago' },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-600">Overview of your CDR reporting system</p>
        </div>
        <div className="flex items-center space-x-3">
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            Export Report
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.title} className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">{metric.title}</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{metric.value}</p>
                </div>
                <div className={`w-12 h-12 ${metric.color} rounded-lg flex items-center justify-center`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
              </div>
              <div className="flex items-center mt-4">
                <span className={`text-sm font-medium ${
                  metric.changeType === 'positive' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {metric.change}
                </span>
                <span className="text-sm text-slate-500 ml-1">from last month</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Call Volume Chart */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-slate-900">Call Volume</h3>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <span className="text-sm text-slate-600">Last 7 days</span>
            </div>
          </div>
          <div className="h-64 flex items-end justify-between space-x-2">
            {[65, 78, 90, 81, 56, 55, 40].map((height, index) => (
              <div key={index} className="flex-1 bg-blue-100 rounded-t-lg" style={{ height: `${height}%` }}>
                <div className="bg-blue-500 rounded-t-lg h-full"></div>
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-4 text-xs text-slate-500">
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
            <span>Sun</span>
          </div>
        </div>

        {/* Data Usage Chart */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-slate-900">Data Usage</h3>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-sm text-slate-600">Last 7 days</span>
            </div>
          </div>
          <div className="h-64 flex items-end justify-between space-x-2">
            {[45, 52, 38, 67, 73, 61, 48].map((height, index) => (
              <div key={index} className="flex-1 bg-green-100 rounded-t-lg" style={{ height: `${height}%` }}>
                <div className="bg-green-500 rounded-t-lg h-full"></div>
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-4 text-xs text-slate-500">
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
            <span>Sun</span>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-6 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900">Recent Activity</h3>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {recentActivity.map((activity) => (
              <div key={activity.id} className="flex items-center space-x-4">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900">{activity.user}</p>
                  <p className="text-sm text-slate-600">
                    {activity.type === 'call' && `${activity.duration} call`}
                    {activity.type === 'data' && `${activity.usage} data usage`}
                    {activity.type === 'sms' && activity.message}
                  </p>
                </div>
                <span className="text-sm text-slate-500">{activity.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
