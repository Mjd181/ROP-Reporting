import { Database, Users } from 'lucide-react';
import React from 'react';

const SettingsPage: React.FC<{ onOpen?: (tabId: string) => void }> = ({ onOpen }) => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500">Manage application configuration</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <button
          onClick={() => onOpen?.('database')}
          className="bg-white rounded-2xl p-6 shadow border text-left hover:shadow-lg transition"
        >
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
              <Database className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="font-semibold text-gray-900">Database</div>
              <div className="text-sm text-gray-500">Connections and diagnostics</div>
            </div>
          </div>
        </button>

        <button
          onClick={() => onOpen?.('user-management')}
          className="bg-white rounded-2xl p-6 shadow border text-left hover:shadow-lg transition"
        >
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
              <Users className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="font-semibold text-gray-900">Users</div>
              <div className="text-sm text-gray-500">Roles and access</div>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
};

export default SettingsPage;
