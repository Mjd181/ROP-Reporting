import React, { useState } from 'react';
import api from '../services/api';

const Field: React.FC<{ 
  label: string; 
  placeholder?: string; 
  type?: string;
  value: string;
  onChange: (value: string) => void;
}> = ({ label, placeholder, type, value, onChange }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
    <input 
      type={type || 'text'} 
      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

const CustomerInfo: React.FC = () => {
  const [searchData, setSearchData] = useState({
    customerName: '',
    nationality: '',
    idType: '',
    customerId: '',
    account: '',
    email: '',
    msisdn: '',
    iccid: '',
    imsi: '',
    imei: ''
  });
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async () => {
    // Check if at least one field has a value
    const hasValue = Object.values(searchData).some(value => value.trim() !== '');
    if (!hasValue) {
      setError('Please enter at least one search criteria');
      return;
    }

    setIsSearching(true);
    setError(null);
    
    try {
      // Use MSISDN search if available, otherwise show a message
      if (searchData.msisdn.trim()) {
        const response = await api.get('/api/search/msisdn', {
          params: { msisdn: searchData.msisdn.trim() }
        });
        setSearchResults(response.data.results || []);
      } else {
        // For other fields, show a message that this is a demo
        setSearchResults([{
          message: 'Search functionality for this field is available in the full version',
          field: Object.keys(searchData).find(key => searchData[key as keyof typeof searchData].trim()) || 'unknown'
        }]);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Search failed. Please try again.');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const updateField = (field: string, value: string) => {
    setSearchData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Customer Info</h1>
        <p className="text-gray-500">Search subscriber details</p>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow border">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field 
            label="Customer Name" 
            placeholder="e.g. Majid Al Habsi" 
            value={searchData.customerName}
            onChange={(value) => updateField('customerName', value)}
          />
          <Field 
            label="Customer Nationality" 
            placeholder="e.g. Omani" 
            value={searchData.nationality}
            onChange={(value) => updateField('nationality', value)}
          />
          <Field 
            label="Customer ID Type" 
            placeholder="e.g. Passport" 
            value={searchData.idType}
            onChange={(value) => updateField('idType', value)}
          />
          <Field 
            label="Customer ID" 
            placeholder="e.g. 12345678" 
            value={searchData.customerId}
            onChange={(value) => updateField('customerId', value)}
          />
          <Field 
            label="Customer Account" 
            placeholder="e.g. ACC-0001" 
            value={searchData.account}
            onChange={(value) => updateField('account', value)}
          />
          <Field 
            label="Email" 
            type="email" 
            placeholder="e.g. name@example.com" 
            value={searchData.email}
            onChange={(value) => updateField('email', value)}
          />
          <Field 
            label="MSISDN" 
            placeholder="e.g. +968 ..." 
            value={searchData.msisdn}
            onChange={(value) => updateField('msisdn', value)}
          />
          <Field 
            label="ICCID" 
            placeholder="e.g. 8989..." 
            value={searchData.iccid}
            onChange={(value) => updateField('iccid', value)}
          />
          <Field 
            label="IMSI" 
            placeholder="e.g. 42202..." 
            value={searchData.imsi}
            onChange={(value) => updateField('imsi', value)}
          />
          <Field 
            label="IMEI" 
            placeholder="e.g. 3569..." 
            value={searchData.imei}
            onChange={(value) => updateField('imei', value)}
          />
        </div>
        
        {error && (
          <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            {error}
          </div>
        )}
        
        <div className="mt-4 flex gap-4">
          <button 
            onClick={handleSearch}
            disabled={isSearching}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSearching ? 'Searching...' : 'Search'}
          </button>
          <button 
            onClick={() => {
              setSearchData({
                customerName: '',
                nationality: '',
                idType: '',
                customerId: '',
                account: '',
                email: '',
                msisdn: '',
                iccid: '',
                imsi: '',
                imei: ''
              });
              setSearchResults([]);
              setError(null);
            }}
            className="px-6 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Search Results */}
      {searchResults.length > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow border">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Search Results</h2>
          <div className="space-y-4">
            {searchResults.map((result, index) => (
              <div key={index} className="p-4 border border-gray-200 rounded-lg">
                {result.message ? (
                  <p className="text-gray-600">{result.message}</p>
                ) : (
                  <pre className="text-sm text-gray-700 overflow-x-auto">
                    {JSON.stringify(result, null, 2)}
                  </pre>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerInfo;
