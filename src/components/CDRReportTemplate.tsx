import { Download, FileText, Upload, X } from 'lucide-react';
import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';

interface CDRRecord {
  timestamp: string;
  msisdn: string;
  imsi: string;
  cellId: string;
  siteId: string;
  callType: 'voice' | 'sms' | 'data';
  duration: number;
  bytesTransferred?: number;
  smsCount?: number;
  cost: number;
  location: string;
  status: 'completed' | 'failed' | 'missed';
}

interface ReportData {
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

const CDRReportTemplate: React.FC = () => {
  const [searchMSISDN, setSearchMSISDN] = useState('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [reportFormat, setReportFormat] = useState<'PDF' | 'CSV' | 'Excel'>('PDF');
  const [isGenerating, setIsGenerating] = useState(false);
  const [uploadedData, setUploadedData] = useState<CDRRecord[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [uploadMessage, setUploadMessage] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<CDRRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'upload' | 'generate'>('upload');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Mock data structure based on the template
  const [reportData] = useState<ReportData>({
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
          startDateTime: "2023-01-01 08:00:00",
          endDateTime: "2024-01-15 23:59:59",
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
            callType: "Voice Call مكالمة صوتية",
            dateTimeDuration: "2024-01-15 14:30:00 / 5:23",
            area: "Muscat مسقط",
            imei: "123456789012345"
          }
        ]
      },
      other_party_msisdn: {
        title: "Other Party MSISDN رقم الطرف الآخر",
        columns: [
          "Call Type نوع الإتصال",
          "Date Time / Duration التاريخ / الوقت مدة المكالمة",
          "Area الموقع",
          "IMEI الرقم التسلسلي"
        ],
        data: []
      }
    },
    top_10_contacts_calls: {
      title: "Top 10 Contacts - Calls أعلى 10 جهات اتصال - مكالمات",
      columns: [
        "MSISDN رقم الهاتف",
        "Contact Name اسم الجهة",
        "Call Count عدد المكالمات",
        "Total Duration إجمالي المدة",
        "Last Call آخر مكالمة"
      ],
      data: []
    },
    top_10_contacts_sms: {
      title: "Top 10 Contacts - SMS أعلى 10 جهات اتصال - رسائل",
      columns: [
        "MSISDN رقم الهاتف",
        "Contact Name اسم الجهة",
        "SMS Count عدد الرسائل",
        "Last SMS آخر رسالة"
      ],
      data: []
    },
    customer_details: {
      title: "Customer Details - تفاصيل العميل",
      columns: [
        "Field الحقل",
        "Value القيمة"
      ],
      data: [
        { field: "Customer ID معرف العميل", value: "CUST001" },
        { field: "Registration Date تاريخ التسجيل", value: "2023-01-01" },
        { field: "Account Type نوع الحساب", value: "Postpaid مدفوع مسبقاً" },
        { field: "Credit Limit الحد الائتماني", value: "1000 OMR" }
      ]
    }
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      previewCDRFile(file);
    }
  };

  const previewCDRFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        const preview: CDRRecord[] = [];
        for (let i = 1; i < Math.min(jsonData.length, 6); i++) {
          const row = jsonData[i] as any[];
          if (row && row.length >= 8) {
            preview.push({
              timestamp: row[0] || '',
              msisdn: row[1] || '',
              imsi: row[2] || '',
              cellId: row[3] || '',
              siteId: row[4] || '',
              callType: row[5] || 'voice',
              duration: parseFloat(row[6]) || 0,
              bytesTransferred: parseFloat(row[7]) || 0,
              smsCount: parseFloat(row[8]) || 0,
              cost: parseFloat(row[9]) || 0,
              location: row[10] || '',
              status: row[11] || 'completed'
            });
          }
        }
        setPreviewData(preview);
      } catch (error) {
        console.error('Error previewing CDR file:', error);
        setUploadMessage('Error reading CDR file. Please check the format.');
        setUploadStatus('error');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setUploadStatus('idle');

    try {
      const data = new Uint8Array(await selectedFile.arrayBuffer());
      const workbook = XLSX.read(data, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      const records: CDRRecord[] = [];
      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i] as any[];
        if (row && row.length >= 8) {
          records.push({
            timestamp: row[0] || '',
            msisdn: row[1] || '',
            imsi: row[2] || '',
            cellId: row[3] || '',
            siteId: row[4] || '',
            callType: row[5] || 'voice',
            duration: parseFloat(row[6]) || 0,
            bytesTransferred: parseFloat(row[7]) || 0,
            smsCount: parseFloat(row[8]) || 0,
            cost: parseFloat(row[9]) || 0,
            location: row[10] || '',
            status: row[11] || 'completed'
          });
        }
      }

      setUploadedData(records);
      setUploadStatus('success');
      setUploadMessage(`Successfully uploaded ${records.length} CDR records`);
      setActiveTab('generate');
    } catch (error) {
      console.error('Error uploading CDR file:', error);
      setUploadStatus('error');
      setUploadMessage('Error processing CDR file. Please check the format.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!searchMSISDN.trim()) {
      alert('Please enter a MSISDN to search');
      return;
    }

    setIsGenerating(true);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Here you would typically make an API call to generate the report
      // For now, we'll just show success
      alert('Report generated successfully!');
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Error generating report. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportReport = (format: 'PDF' | 'CSV' | 'Excel') => {
    // Simulate export functionality
    const dataStr = JSON.stringify(reportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `cdr-report-${searchMSISDN}-${new Date().toISOString().split('T')[0]}.${format.toLowerCase()}`;
    link.click();
  };

  const downloadTemplate = () => {
    const templateData = [
      ['Timestamp', 'MSISDN', 'IMSI', 'Cell ID', 'Site ID', 'Call Type', 'Duration', 'Bytes Transferred', 'SMS Count', 'Cost', 'Location', 'Status'],
      ['2024-01-15 14:30:00', '+96899999999', '424020123456789', 'CELL001', 'SITE001', 'voice', '300', '0', '0', '0.50', 'Muscat', 'completed'],
      ['2024-01-15 15:45:00', '+96899999999', '424020123456789', 'CELL002', 'SITE002', 'sms', '0', '0', '1', '0.10', 'Salalah', 'completed']
    ];

    const ws = XLSX.utils.aoa_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'CDR Template');
    
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(data);
    link.download = 'cdr-template.xlsx';
    link.click();
  };

  const clearUpload = () => {
    setSelectedFile(null);
    setPreviewData([]);
    setUploadedData([]);
    setUploadStatus('idle');
    setUploadMessage('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">CDR Report Template</h1>
          <p className="text-gray-600">Upload CDR data and generate comprehensive reports in multiple formats</p>
        </div>

        {/* Tab Navigation */}
        <div className="mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('upload')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'upload'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Upload className="inline-block w-4 h-4 mr-2" />
                Upload CDR Data
              </button>
              <button
                onClick={() => setActiveTab('generate')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'generate'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <FileText className="inline-block w-4 h-4 mr-2" />
                Generate Report
              </button>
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
                    CDR File (Excel/CSV)
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileSelect}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>
                
                <div className="flex items-end space-x-3">
                  <button
                    onClick={downloadTemplate}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download Template
                  </button>
                  
                  {selectedFile && (
                    <button
                      onClick={clearUpload}
                      className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 flex items-center"
                    >
                      <X className="w-4 h-4 mr-2" />
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {selectedFile && (
                <div className="mt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">
                      Selected file: {selectedFile.name}
                    </span>
                    <button
                      onClick={handleUpload}
                      disabled={isUploading}
                      className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center"
                    >
                      {isUploading ? 'Uploading...' : 'Upload & Process'}
                    </button>
                  </div>
                </div>
              )}

              {uploadStatus !== 'idle' && (
                <div className={`mt-4 p-4 rounded-md ${
                  uploadStatus === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
                }`}>
                  {uploadMessage}
                </div>
              )}

              {previewData.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-3">Preview (First 5 rows)</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamp</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">MSISDN</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Call Type</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {previewData.map((record, index) => (
                          <tr key={index}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{record.timestamp}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{record.msisdn}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{record.callType}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{record.duration}s</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{record.location}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Generate Report Tab */}
        {activeTab === 'generate' && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Generate CDR Report</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Search MSISDN
                  </label>
                  <input
                    type="text"
                    value={searchMSISDN}
                    onChange={(e) => setSearchMSISDN(e.target.value)}
                    placeholder="Enter phone number"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={dateRange.start}
                    onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={dateRange.end}
                    onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-4 mb-6">
                <button
                  onClick={handleGenerateReport}
                  disabled={isGenerating || !searchMSISDN.trim()}
                  className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center"
                >
                  {isGenerating ? 'Generating...' : 'Generate Report'}
                </button>

                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-700">Export Format:</span>
                  <select
                    value={reportFormat}
                    onChange={(e) => setReportFormat(e.target.value as 'PDF' | 'CSV' | 'Excel')}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="PDF">PDF</option>
                    <option value="CSV">CSV</option>
                    <option value="Excel">Excel</option>
                  </select>
                  <button
                    onClick={() => handleExportReport(reportFormat)}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Export
                  </button>
                </div>
              </div>

              {uploadedData.length > 0 && (
                <div className="mb-6 p-4 bg-blue-50 rounded-md">
                  <p className="text-blue-800">
                    <strong>{uploadedData.length}</strong> CDR records loaded and ready for report generation.
                  </p>
                </div>
              )}
            </div>

            {/* Report Preview */}
            <div className="space-y-6">
              {/* Account Status */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 mb-3">{reportData.account_status.title}</h3>
                <div className="bg-green-100 text-green-800 px-3 py-2 rounded-md inline-block">
                  {reportData.account_status.status}
                </div>
              </div>

              {/* User Log */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 mb-3">{reportData.user_log.title}</h3>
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
                            <tr key={index}>
                              {Object.values(row).map((value, cellIndex) => (
                                <td key={cellIndex} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                  {String(value)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                  </table>
                </div>
              </div>

              {/* Call Details and Locations */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 mb-3">{reportData.call_details_and_locations.title}</h3>
                
                <div className="space-y-4">
                  <div>
                    <h4 className="text-md font-medium text-gray-800 mb-2">{reportData.call_details_and_locations.searched_msisdn.title}</h4>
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
                            <tr key={index}>
                              {Object.values(row).map((value, cellIndex) => (
                                <td key={cellIndex} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                  {String(value)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>

              {/* Customer Details */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 mb-3">{reportData.customer_details.title}</h3>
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
                        <tr key={index}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.field}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{row.value}</td>
                        </tr>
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

export default CDRReportTemplate;
