import { Download, FileText, Search, Upload, X } from 'lucide-react';
import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';

interface CDRReportData {
  account_status: {
    title: string;
    status: string;
  };
  user_log: {
    title: string;
    columns: string[];
    data: any[];
  };
  call_details_and_locations: {
    title: string;
    searched_msisdn: {
      title: string;
      columns: string[];
      data: any[];
    };
    other_party_msisdn: {
      title: string;
      columns: string[];
      data: any[];
    };
  };
  top_10_contacts_calls: {
    title: string;
    columns: string[];
    data: any[];
  };
  top_10_contacts_sms: {
    title: string;
    columns: string[];
    data: any[];
  };
  customer_details: {
    title: string;
    columns: string[];
    data: any[];
  };
}

const CDRReporting: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'upload' | 'extract' | 'generate'>('upload');
  const [searchMSISDN, setSearchMSISDN] = useState('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [reportFormat, setReportFormat] = useState<'PDF' | 'CSV' | 'Excel'>('PDF');
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [uploadMessage, setUploadMessage] = useState('');
  const [reportData, setReportData] = useState<CDRReportData | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Mock data structure based on the template
  const mockReportData: CDRReportData = {
    account_status: {
      title: "Account Status - حالة الحساب",
      status: "OK - مفعل"
    },
    user_log: {
      title: "User log for phone number",
      columns: [
        "Full Name إسم المستخدم",
        "ID Number رقم الوثيقة",
        "Type of ID نوع الوثيقة",
        "Nationality الجنسية",
        "Gender الجنس",
        "Date of Birth تاريخ الميلاد",
        "Start Date Time أول استخدام",
        "End Date Time آخر استخدام",
        "MSISDN رقم الهاتف"
      ],
      data: [
        {
          fullName: "Majid Al Habsi ماجد الحبسي",
          idNumber: "123456789",
          idType: "Passport جواز سفر",
          nationality: "Omani عماني",
          gender: "Male ذكر",
          dateOfBirth: "1985-03-15",
          startDateTime: "2024-01-01 08:00:00",
          endDateTime: "2024-12-31 23:59:59",
          msisdn: "+968 9999 9999"
        }
      ]
    },
    call_details_and_locations: {
      title: "Call Details and Locations - كشف الإتصالات والمواقع",
      searched_msisdn: {
        title: "For Above / Search MSISDN بيانات رقم البحث",
        columns: [
          "Call Type نوع الإتصال",
          "Date Time / Duration التاريخ / الوقت مدة المكالمة",
          "Area الموقع",
          "IMEI الرقم التسلسلي"
        ],
        data: [
          {
            callType: "Voice مكالمة صوتية",
            dateTimeDuration: "2024-12-15 14:30:00 / 5:23",
            area: "Muscat مسقط",
            imei: "123456789012345"
          },
          {
            callType: "SMS رسالة نصية",
            dateTimeDuration: "2024-12-15 16:45:00",
            area: "Muscat مسقط",
            imei: "123456789012345"
          }
        ]
      },
      other_party_msisdn: {
        title: "For Other Party MSISDN رقم الطرف الثاني",
        columns: [
          "MSISDN رقم الهاتف",
          "Full Name / ID Number اسم المستخدم / رقم الوثيقة",
          "Area الموقع",
          "IMEI الرقم التسلسلي"
        ],
        data: [
          {
            msisdn: "+968 8888 8888",
            fullNameIdNumber: "Ahmed Al Said أحمد السعيد / 987654321",
            area: "Salalah صلالة",
            imei: "987654321098765"
          }
        ]
      }
    },
    top_10_contacts_calls: {
      title: "Top 10 Contacts - Calls",
      columns: [
        "Number رقم الهاتف",
        "Name اسم المستخدم",
        "OID_CRN رقم الوثيقة",
        "Count العدد"
      ],
      data: [
        { number: "+968 8888 8888", name: "Ahmed Al Said أحمد السعيد", oidCrn: "987654321", count: 45 },
        { number: "+968 7777 7777", name: "Fatima Al Zadjali فاطمة الزدجالي", oidCrn: "876543210", count: 32 }
      ]
    },
    top_10_contacts_sms: {
      title: "Top 10 Contacts - SMS",
      columns: [
        "Number رقم الهاتف",
        "Name اسم المستخدم",
        "OID_CRN رقم الوثيقة",
        "Count العدد"
      ],
      data: [
        { number: "+968 8888 8888", name: "Ahmed Al Said أحمد السعيد", oidCrn: "987654321", count: 128 },
        { number: "+968 7777 7777", name: "Fatima Al Zadjali فاطمة الزدجالي", oidCrn: "876543210", count: 95 }
      ]
    },
    customer_details: {
      title: "Customer Details",
      columns: [
        "Number رقم الهاتف",
        "Name اسم المستخدم",
        "OID_CRN رقم الوثيقة",
        "Type Of ID نوع الوثيقة",
        "Nationality الجنسية",
        "Call Cnt العدد"
      ],
      data: [
        { number: "+968 9999 9999", name: "Majid Al Habsi ماجد الحبسي", oidCrn: "123456789", typeOfId: "Passport جواز سفر", nationality: "Omani عماني", callCnt: 156 }
      ]
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      setUploadStatus('idle');
      setUploadMessage('');
    }
  };

  const handleUpload = async () => {
    if (!uploadedFile) {
      setUploadMessage('Please select a file first');
      return;
    }

    setIsProcessing(true);
    setUploadStatus('idle');

    try {
      // Simulate file processing
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Parse the file (assuming it's Excel/CSV)
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet);
          
          setUploadStatus('success');
          setUploadMessage(`Successfully uploaded ${uploadedFile.name} with ${jsonData.length} records`);
          
          // Set mock report data for demonstration
          setReportData(mockReportData);
        } catch (error) {
          setUploadStatus('error');
          setUploadMessage('Error processing file. Please ensure it\'s a valid Excel/CSV file.');
        }
      };
      reader.readAsArrayBuffer(uploadedFile);
    } catch (error) {
      setUploadStatus('error');
      setUploadMessage('Upload failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExtractReport = async () => {
    if (!searchMSISDN.trim()) {
      setUploadMessage('Please enter a MSISDN to search');
      return;
    }

    setIsProcessing(true);
    try {
      // Simulate API call for report extraction
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Set mock data for demonstration
      setReportData(mockReportData);
      setUploadStatus('success');
      setUploadMessage(`Successfully extracted report for MSISDN: ${searchMSISDN}`);
    } catch (error) {
      setUploadStatus('error');
      setUploadMessage('Failed to extract report. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!reportData) {
      setUploadMessage('No data available to generate report');
      return;
    }

    setIsGenerating(true);
    try {
      // Simulate report generation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Export based on selected format
      if (reportFormat === 'Excel') {
        exportToExcel();
      } else if (reportFormat === 'CSV') {
        exportToCSV();
      } else {
        exportToPDF();
      }
      
      setUploadMessage('Report generated successfully!');
    } catch (error) {
      setUploadMessage('Failed to generate report. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const exportToExcel = () => {
    const workbook = XLSX.utils.book_new();
    
    // Create sheets for each section
    Object.entries(reportData!).forEach(([key, section]) => {
      if (section.data && section.data.length > 0) {
        const worksheet = XLSX.utils.json_to_sheet(section.data);
        XLSX.utils.book_append_sheet(workbook, worksheet, key);
      }
    });
    
    XLSX.writeFile(workbook, `CDR_Report_${searchMSISDN || 'All'}_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const exportToCSV = () => {
    if (reportData?.user_log.data && reportData.user_log.data.length > 0) {
      const csvContent = reportData.user_log.data.map(row => 
        Object.values(row).join(',')
      ).join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `CDR_Report_${searchMSISDN || 'All'}_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    }
  };

  const exportToPDF = () => {
    // For PDF generation, you would typically use a library like jsPDF
    // This is a placeholder for demonstration
    alert('PDF export functionality would be implemented here');
  };

  const clearUpload = () => {
    setUploadedFile(null);
    setUploadStatus('idle');
    setUploadMessage('');
    setReportData(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const downloadTemplate = () => {
    // Create a sample template based on the report structure
    const templateData = [
      {
        'Full Name إسم المستخدم': 'Sample Name',
        'ID Number رقم الوثيقة': '123456789',
        'Type of ID نوع الوثيقة': 'Passport',
        'Nationality الجنسية': 'Omani',
        'Gender الجنس': 'Male',
        'Date of Birth تاريخ الميلاد': '1985-03-15',
        'Start Date Time أول استخدام': '2024-01-01 08:00:00',
        'End Date Time آخر استخدام': '2024-12-31 23:59:59',
        'MSISDN رقم الهاتف': '+968 9999 9999'
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'CDR Template');
    XLSX.writeFile(workbook, 'CDR_Report_Template.xlsx');
  };

  const renderRowCells = (row: any) =>
    Object.values(row).map((value, cellIndex) => (
      <td key={cellIndex} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
        {String(value ?? '')}
      </td>
    ));

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">CDR Reporting System</h1>
          <p className="text-gray-600">Upload, extract, and generate comprehensive CDR reports</p>
        </div>

        {/* Tab Navigation */}
        <div className="mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              {[
                { id: 'upload', name: 'Upload CDR', icon: Upload },
                { id: 'extract', name: 'Extract Report', icon: Search },
                { id: 'generate', name: 'Generate Report', icon: FileText }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  <span>{tab.name}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Upload Tab */}
        {activeTab === 'upload' && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Upload CDR Data</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select File
                  </label>
                  <div className="flex items-center space-x-4">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      onChange={handleFileSelect}
                      className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                    {uploadedFile && (
                      <button
                        onClick={clearUpload}
                        className="p-2 text-red-600 hover:text-red-800"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                  {uploadedFile && (
                    <p className="mt-2 text-sm text-gray-600">
                      Selected: {uploadedFile.name}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date Range (Optional)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={dateRange.start}
                      onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                    <input
                      type="date"
                      value={dateRange.end}
                      onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                onClick={downloadTemplate}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <Download className="w-4 h-4 mr-2" />
                Download Template
              </button>
              <button
                onClick={handleUpload}
                disabled={!uploadedFile || isProcessing}
                className="inline-flex items-center px-6 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? 'Processing...' : 'Upload & Process'}
              </button>
            </div>

            {uploadMessage && (
              <div className={`mt-4 p-4 rounded-md ${
                uploadStatus === 'success' ? 'bg-green-50 text-green-800' :
                uploadStatus === 'error' ? 'bg-red-50 text-red-800' :
                'bg-blue-50 text-blue-800'
              }`}>
                {uploadMessage}
              </div>
            )}
          </div>
        )}

        {/* Extract Tab */}
        {activeTab === 'extract' && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Extract CDR Report</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    MSISDN (Phone Number)
                  </label>
                  <input
                    type="text"
                    value={searchMSISDN}
                    onChange={(e) => setSearchMSISDN(e.target.value)}
                    placeholder="Enter phone number (e.g., +968 9999 9999)"
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date Range (Optional)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={dateRange.start}
                      onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                    <input
                      type="date"
                      value={dateRange.end}
                      onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={handleExtractReport}
                disabled={!searchMSISDN.trim() || isProcessing}
                className="inline-flex items-center px-6 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? 'Extracting...' : 'Extract Report'}
              </button>
            </div>

            {uploadMessage && (
              <div className={`mt-4 p-4 rounded-md ${
                uploadStatus === 'success' ? 'bg-green-50 text-green-800' :
                uploadStatus === 'error' ? 'bg-red-50 text-red-800' :
                'bg-blue-50 text-blue-800'
              }`}>
                {uploadMessage}
              </div>
            )}
          </div>
        )}

        {/* Generate Report Tab */}
        {activeTab === 'generate' && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Generate Report</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Report Format
                  </label>
                  <select
                    value={reportFormat}
                    onChange={(e) => setReportFormat(e.target.value as any)}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="PDF">PDF</option>
                    <option value="Excel">Excel</option>
                    <option value="CSV">CSV</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    MSISDN Filter (Optional)
                  </label>
                  <input
                    type="text"
                    value={searchMSISDN}
                    onChange={(e) => setSearchMSISDN(e.target.value)}
                    placeholder="Filter by phone number"
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={handleGenerateReport}
                disabled={!reportData || isGenerating}
                className="inline-flex items-center px-6 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isGenerating ? 'Generating...' : 'Generate Report'}
              </button>
            </div>

            {uploadMessage && (
              <div className={`mt-4 p-4 rounded-md ${
                uploadStatus === 'success' ? 'bg-green-50 text-green-800' :
                uploadStatus === 'error' ? 'bg-red-50 text-red-800' :
                'bg-blue-50 text-blue-800'
              }`}>
                {uploadMessage}
              </div>
            )}
          </div>
        )}

        {/* Report Preview */}
        {reportData && (
          <div className="mt-8 bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Report Preview</h3>
            </div>
            <div className="p-6">
              {/* Account Status */}
              <div className="mb-6">
                <h4 className="text-md font-semibold text-gray-800 mb-3">{reportData.account_status.title}</h4>
                <div className="bg-green-50 border border-green-200 rounded-md p-3">
                  <span className="text-green-800 font-medium">{reportData.account_status.status}</span>
                </div>
              </div>

              {/* User Log */}
              <div className="mb-6">
                <h4 className="text-md font-semibold text-gray-800 mb-3">{reportData.user_log.title}</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        {reportData.user_log.columns.map((column, index) => (
                          <th key={index} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {reportData.user_log.data.map((row, index) => (
                        <tr key={index}>{renderRowCells(row)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Call Details and Locations */}
              <div className="mb-6">
                <h4 className="text-md font-semibold text-gray-800 mb-3">{reportData.call_details_and_locations.title}</h4>
                
                {/* Searched MSISDN */}
                <div className="mb-4">
                  <h5 className="text-sm font-medium text-gray-700 mb-2">{reportData.call_details_and_locations.searched_msisdn.title}</h5>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          {reportData.call_details_and_locations.searched_msisdn.columns.map((column, index) => (
                            <th key={index} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              {column}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {reportData.call_details_and_locations.searched_msisdn.data.map((row, index) => (
                          <tr key={index}>{renderRowCells(row)}</tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Other Party MSISDN */}
                <div>
                  <h5 className="text-sm font-medium text-gray-700 mb-2">{reportData.call_details_and_locations.other_party_msisdn.title}</h5>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          {reportData.call_details_and_locations.other_party_msisdn.columns.map((column, index) => (
                            <th key={index} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              {column}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {reportData.call_details_and_locations.other_party_msisdn.data.map((row, index) => (
                          <tr key={index}>{renderRowCells(row)}</tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Top 10 Contacts - Calls */}
              <div className="mb-6">
                <h4 className="text-md font-semibold text-gray-800 mb-3">{reportData.top_10_contacts_calls.title}</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        {reportData.top_10_contacts_calls.columns.map((column, index) => (
                          <th key={index} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {reportData.top_10_contacts_calls.data.map((row, index) => (
                        <tr key={index}>{renderRowCells(row)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Top 10 Contacts - SMS */}
              <div className="mb-6">
                <h4 className="text-md font-semibold text-gray-800 mb-3">{reportData.top_10_contacts_sms.title}</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        {reportData.top_10_contacts_sms.columns.map((column, index) => (
                          <th key={index} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {reportData.top_10_contacts_sms.data.map((row, index) => (
                        <tr key={index}>{renderRowCells(row)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Customer Details */}
              <div>
                <h4 className="text-md font-semibold text-gray-800 mb-3">{reportData.customer_details.title}</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        {reportData.customer_details.columns.map((column, index) => (
                          <th key={index} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {reportData.customer_details.data.map((row, index) => (
                        <tr key={index}>{renderRowCells(row)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CDRReporting;
