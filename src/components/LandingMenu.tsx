import { BarChart3, FileSearch, FileText, Settings, Sparkles } from 'lucide-react';
import React from 'react';

interface LandingMenuProps {
  onSelect: (tabId: string) => void;
}

const CardButton: React.FC<{ title: string; description: string; icon: React.ReactNode; onClick: () => void }> = ({ title, description, icon, onClick }) => (
  <button
    onClick={onClick}
    className="p-8 bg-white rounded-[2rem] shadow-xl flex flex-col items-start space-y-4 hover:shadow-2xl transition-shadow text-left"
  >
    <div className="bg-gray-100 p-4 rounded-full shadow-inner-md">
      {icon}
    </div>
    <div className="text-2xl font-bold text-gray-800">{title}</div>
    <p className="text-gray-500">{description}</p>
  </button>
);

const LandingMenu: React.FC<LandingMenuProps> = ({ onSelect }) => {
  return (
    <div className="min-h-[60vh] bg-transparent">
      <div className="max-w-7xl w-full mx-auto space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900">What would you like to do?</h1>
          <p className="text-gray-500">Choose one of the options below to get started</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <CardButton
            title="Generate Query"
            description="Build and run a CDR query or create a report."
            icon={<Sparkles className="w-8 h-8 text-gray-800" />}
            onClick={() => onSelect('cdr-reporting')}
          />

          <CardButton
            title="Analytics"
            description="Explore KPIs, trends, and dashboards."
            icon={<BarChart3 className="w-8 h-8 text-gray-800" />}
            onClick={() => onSelect('analytics')}
          />

          <CardButton
            title="Auditing"
            description="Review activity logs and system events."
            icon={<FileSearch className="w-8 h-8 text-gray-800" />}
            onClick={() => onSelect('logs')}
          />

          <CardButton
            title="Settings"
            description="Manage database, users, and app preferences."
            icon={<Settings className="w-8 h-8 text-gray-800" />}
            onClick={() => onSelect('settings')}
          />

          <CardButton
            title="Generate Report"
            description="Create and manage downloadable reports."
            icon={<FileText className="w-8 h-8 text-gray-800" />}
            onClick={() => onSelect('reports')}
          />
        </div>
      </div>
    </div>
  );
};

export default LandingMenu;
