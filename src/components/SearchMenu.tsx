import { Contact, Network } from 'lucide-react';
import React from 'react';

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

const SearchMenu: React.FC<{ onSelect: (tabId: string) => void }> = ({ onSelect }) => {
  return (
    <div className="space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-extrabold text-gray-900">Search</h2>
        <p className="text-gray-500">Select a search context</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <CardButton
          title="Customer Info"
          description="Find subscriber details and account information."
          icon={<Contact className="w-8 h-8 text-gray-800" />}
          onClick={() => onSelect('customer-info')}
        />
        <CardButton
          title="Mobile Traffic"
          description="Browse CDR records and traffic logs."
          icon={<Network className="w-8 h-8 text-gray-800" />}
          onClick={() => onSelect('cdr-table')}
        />
      </div>
    </div>
  );
};

export default SearchMenu;
