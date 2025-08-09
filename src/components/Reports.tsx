import { BarChart3, Calendar, Clock, DollarSign, Download, FileText, Filter, Search, User } from 'lucide-react';
import React, { useState } from 'react';
import { useDownloadReport } from '../hooks/useCDRData';
import ReportTemplate from './ReportTemplate';

interface Report {
  id: string;
  name: string;
  type: 'daily' | 'weekly' | 'monthly' | 'custom';
  status: 'completed' | 'processing' | 'failed';
  createdAt: string;
  size: string;
  format: 'PDF' | 'CSV' | 'Excel';
}

const Reports: React.FC = () => {
  const [selectedReportType, setSelectedReportType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showGenerateForm, setShowGenerateForm] = useState(false);
  const [showDetailedReport, setShowDetailedReport] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  
  const downloadReport = useDownloadReport();
  
  // Handle download errors
  React.useEffect(() => {
    if (downloadReport.isError) {
      console.error('Download error:', downloadReport.error);
      // You could add a toast notification here
      alert('Failed to download report. Please try again.');
    }
  }, [downloadReport.isError, downloadReport.error]);

  const reports: Report[] = [
    {
      id: '1',
      name: 'Daily Call Summary - Jan 15, 2024',
      type: 'daily',
      status: 'completed',
      createdAt: '2024-01-15 18:00:00',
      size: '2.4 MB',
      format: 'PDF'
    },
    {
      id: '2',
      name: 'Weekly Revenue Report - Week 2',
      type: 'weekly',
      status: 'completed',
      createdAt: '2024-01-14 17:30:00',
      size: '1.8 MB',
      format: 'Excel'
    },
    {
      id: '3',
      name: 'Monthly Analytics - December 2023',
      type: 'monthly',
      status: 'completed',
      createdAt: '2024-01-01 00:00:00',
      size: '5.2 MB',
      format: 'PDF'
    },
    {
      id: '4',
      name: 'Custom Report - High Volume Numbers',
      type: 'custom',
      status: 'processing',
      createdAt: '2024-01-15 16:45:00',
      size: '--',
      format: 'CSV'
    },
    {
      id: '5',
      name: 'Daily Call Summary - Jan 14, 2024',
      type: 'daily',
      status: 'completed',
      createdAt: '2024-01-14 18:00:00',
      size: '2.1 MB',
      format: 'PDF'
    },
  ];

  const reportTemplates = [
    {
      id: 'daily',
      name: 'Daily Call Summary',
      description: 'Summary of all calls for a specific day',
      icon: Clock,
      color: 'bg-blue-500'
    },
    {
      id: 'weekly',
      name: 'Weekly Revenue Report',
      description: 'Revenue analysis for the week',
      icon: DollarSign,
      color: 'bg-green-500'
    },
    {
      id: 'monthly',
      name: 'Monthly Analytics',
      description: 'Comprehensive monthly analytics',
      icon: BarChart3,
      color: 'bg-purple-500'
    },
    {
      id: 'user-activity',
      name: 'User Activity Report',
      description: 'Detailed user activity and call analysis',
      icon: User,
      color: 'bg-orange-500'
    },
    {
      id: 'custom',
      name: 'Custom Report',
      description: 'Create a custom report with specific criteria',
      icon: FileText,
      color: 'bg-yellow-500'
    }
  ];

  const filteredReports = reports.filter(report => {
    const matchesSearch = report.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedReportType === 'all' || report.type === selectedReportType;
    return matchesSearch && matchesType;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-400 bg-green-900/20';
      case 'processing': return 'text-yellow-400 bg-yellow-900/20';
      case 'failed': return 'text-red-400 bg-red-900/20';
      default: return 'text-gray-400 bg-gray-900/20';
    }
  };

  const getFormatColor = (format: string) => {
    switch (format) {
      case 'PDF': return 'text-red-400 bg-red-900/20';
      case 'CSV': return 'text-green-400 bg-green-900/20';
      case 'Excel': return 'text-blue-400 bg-blue-900/20';
      default: return 'text-gray-400 bg-gray-900/20';
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Reports</h1>
          <p className="text-gray-400">Generate and manage call detail reports</p>
        </div>
        <button 
          onClick={() => setShowGenerateForm(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <FileText className="h-4 w-4" />
          <span>Generate Report</span>
        </button>
      </div>

      {/* Report Templates */}
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <h3 className="text-lg font-semibold text-white mb-4">Report Templates</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {reportTemplates.map((template) => {
            const Icon = template.icon;
            return (
              <button
                key={template.id}
                onClick={() => {
                  if (template.id === 'user-activity') {
                    setShowDetailedReport(true);
                    setSelectedTemplate(template.id);
                  } else {
                    setShowGenerateForm(true);
                    setSelectedTemplate(template.id);
                  }
                }}
                className="p-4 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors text-left"
              >
                <div className="flex items-center space-x-3 mb-3">
                  <div className={`p-2 rounded-lg ${template.color}`}>
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                  <h4 className="font-medium text-white">{template.name}</h4>
                </div>
                <p className="text-sm text-gray-400">{template.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search reports..."
                className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Filter className="h-4 w-4 text-gray-400" />
            <select
              className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={selectedReportType}
              onChange={(e) => setSelectedReportType(e.target.value)}
            >
              <option value="all">All Reports</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="custom">Custom</option>
            </select>
          </div>
        </div>
      </div>

      {/* Reports List */}
      <div className="bg-gray-900 rounded-lg border border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Report Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Format
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Size
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {filteredReports.map((report) => (
                <tr key={report.id} className="hover:bg-gray-800/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-5 w-5 text-blue-400" />
                      <div>
                        <p className="text-sm font-medium text-white">{report.name}</p>
                        <p className="text-xs text-gray-400">ID: {report.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="capitalize text-sm text-gray-300">{report.type}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(report.status)}`}>
                      {report.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getFormatColor(report.format)}`}>
                      {report.format}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-300">{report.size}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-300">{report.createdAt}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      {report.status === 'completed' && (
                        <button 
                          className="text-blue-400 hover:text-blue-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          onClick={() => downloadReport.mutate(report.id)}
                          disabled={downloadReport.isLoading}
                          title={downloadReport.isLoading ? 'Downloading...' : 'Download Report'}
                        >
                          {downloadReport.isLoading ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-400"></div>
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                        </button>
                      )}
                      <button className="text-gray-400 hover:text-white transition-colors">
                        <FileText className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredReports.length === 0 && (
          <div className="text-center py-12">
            <FileText className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-300">No reports found</h3>
            <p className="mt-1 text-sm text-gray-500">Try adjusting your search or filter criteria.</p>
          </div>
        )}
      </div>

      {/* Generate Report Modal */}
      {showGenerateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-900 rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-white">Generate Report</h3>
              <button
                onClick={() => setShowGenerateForm(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                ×
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Report Type
                </label>
                <select 
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={selectedTemplate || ''}
                  onChange={(e) => setSelectedTemplate(e.target.value)}
                >
                  <option value="">Select Report Type</option>
                  <option value="daily">Daily Call Summary</option>
                  <option value="weekly">Weekly Revenue Report</option>
                  <option value="monthly">Monthly Analytics</option>
                  <option value="user-activity">User Activity Report</option>
                  <option value="custom">Custom Report</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Date Range
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="date"
                    className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Format
                </label>
                <select className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="pdf">PDF</option>
                  <option value="csv">CSV</option>
                  <option value="excel">Excel</option>
                </select>
              </div>
            </div>
            
            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => setShowGenerateForm(false)}
                className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button 
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                onClick={() => {
                  if (selectedTemplate === 'user-activity') {
                    setShowGenerateForm(false);
                    setShowDetailedReport(true);
                  } else {
                    // Handle other report types
                    setShowGenerateForm(false);
                  }
                }}
              >
                Generate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Report Modal */}
      {showDetailedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-900 rounded-lg w-full max-w-7xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b border-gray-800">
              <h3 className="text-lg font-semibold text-white">User Activity Report - تقرير نشاط المستخدم</h3>
              <button
                onClick={() => setShowDetailedReport(false)}
                className="text-gray-400 hover:text-white transition-colors text-2xl"
              >
                ×
              </button>
            </div>
            <div className="p-6">
              <ReportTemplate />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
