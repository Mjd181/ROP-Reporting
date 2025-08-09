import { saveAs } from 'file-saver';
import { AlertCircle, BarChart3, CheckCircle, Download, FileSpreadsheet, MessageSquare, Phone, Upload, Wifi } from 'lucide-react';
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

interface CDRUploadResponse {
  success: boolean;
  message: string;
  data?: CDRRecord[];
  errors?: string[];
  summary?: {
    totalRecords: number;
    voiceCalls: number;
    smsCount: number;
    dataSessions: number;
    totalRevenue: number;
  };
}

const CDRUpload: React.FC = () => {
  const [uploadedData, setUploadedData] = useState<CDRRecord[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [uploadMessage, setUploadMessage] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<CDRRecord[]>([]);
  const [uploadSummary, setUploadSummary] = useState<any>(null);
  const [selectedCDRType, setSelectedCDRType] = useState<'voice' | 'sms' | 'data'>('voice');
  const fileInputRef = useRef<HTMLInputElement>(null);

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

        // Skip header row and convert to CDRRecord format
        const preview: CDRRecord[] = [];
        for (let i = 1; i < Math.min(jsonData.length, 6); i++) { // Preview first 5 rows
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

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('cdrType', selectedCDRType);

    try {
      const response = await fetch('http://localhost:3001/api/cdr/upload', {
        method: 'POST',
        body: formData,
      });

      const result: CDRUploadResponse = await response.json();

      if (result.success) {
        setUploadedData(result.data || []);
        setUploadSummary(result.summary);
        setUploadStatus('success');
        setUploadMessage(result.message);
        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } else {
        setUploadStatus('error');
        setUploadMessage(result.message || 'Upload failed');
      }
    } catch (error) {
      setUploadStatus('error');
      setUploadMessage('Network error. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const downloadTemplate = () => {
    const templateData = [
      ['Timestamp', 'MSISDN', 'IMSI', 'Cell ID', 'Site ID', 'Call Type', 'Duration (seconds)', 'Bytes Transferred', 'SMS Count', 'Cost (OMR)', 'Location', 'Status'],
      ['2024-01-15 10:30:00', '+968 1234 5678', '422020123456789', 'CELL001', 'SITE001', 'voice', '180', '0', '0', '0.15', 'Muscat', 'completed'],
      ['2024-01-15 10:35:00', '+968 9876 5432', '422020987654321', 'CELL002', 'SITE002', 'sms', '0', '0', '1', '0.05', 'Salalah', 'completed'],
      ['2024-01-15 10:40:00', '+968 4567 8901', '422020456789012', 'CELL003', 'SITE003', 'data', '0', '5242880', '0', '0.25', 'Sohar', 'completed'],
      ['2024-01-15 10:45:00', '+968 7890 1234', '422020789012345', 'CELL001', 'SITE001', 'voice', '0', '0', '0', '0.00', 'Muscat', 'missed'],
    ];

    const ws = XLSX.utils.aoa_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'CDR Data');
    
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(data, 'cdr_template.xlsx');
  };

  const downloadCurrentData = () => {
    if (uploadedData.length === 0) return;

    const ws = XLSX.utils.json_to_sheet(uploadedData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'CDR Data');
    
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(data, 'cdr_data.xlsx');
  };

  const getCDRTypeIcon = (type: string) => {
    switch (type) {
      case 'voice':
        return <Phone className="h-4 w-4 text-blue-400" />;
      case 'sms':
        return <MessageSquare className="h-4 w-4 text-green-400" />;
      case 'data':
        return <Wifi className="h-4 w-4 text-purple-400" />;
      default:
        return <BarChart3 className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-900 text-green-300';
      case 'failed':
        return 'bg-red-900 text-red-300';
      case 'missed':
        return 'bg-yellow-900 text-yellow-300';
      default:
        return 'bg-gray-900 text-gray-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">CDR Data Upload</h2>
          <p className="text-gray-400 mt-1">Upload Call Detail Records (Voice, SMS, Data)</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={downloadTemplate}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>Download Template</span>
          </button>
          {uploadedData.length > 0 && (
            <button
              onClick={downloadCurrentData}
              className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>Export Data</span>
            </button>
          )}
        </div>
      </div>

      {/* Upload Section */}
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <h3 className="text-lg font-semibold text-white mb-4">Upload CDR File</h3>
        
        <div className="space-y-4">
          {/* CDR Type Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              CDR Type
            </label>
            <div className="flex space-x-4">
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  value="voice"
                  checked={selectedCDRType === 'voice'}
                  onChange={(e) => setSelectedCDRType(e.target.value as 'voice')}
                  className="text-blue-600"
                />
                <Phone className="h-4 w-4 text-blue-400" />
                <span className="text-white">Voice Calls</span>
              </label>
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  value="sms"
                  checked={selectedCDRType === 'sms'}
                  onChange={(e) => setSelectedCDRType(e.target.value as 'sms')}
                  className="text-green-600"
                />
                <MessageSquare className="h-4 w-4 text-green-400" />
                <span className="text-white">SMS</span>
              </label>
              <label className="flex items-center space-x-2">
                <input
                  type="radio"
                  value="data"
                  checked={selectedCDRType === 'data'}
                  onChange={(e) => setSelectedCDRType(e.target.value as 'data')}
                  className="text-purple-600"
                />
                <Wifi className="h-4 w-4 text-purple-400" />
                <span className="text-white">Data</span>
              </label>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Select CDR File</span>
            </button>
            {selectedFile && (
              <span className="text-gray-300 text-sm">
                Selected: {selectedFile.name}
              </span>
            )}
          </div>

          {selectedFile && (
            <button
              onClick={handleUpload}
              disabled={isUploading}
              className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              <span>{isUploading ? 'Uploading...' : 'Upload File'}</span>
            </button>
          )}

          {/* Upload Status */}
          {uploadStatus !== 'idle' && (
            <div className={`flex items-center space-x-2 p-3 rounded-lg ${
              uploadStatus === 'success' ? 'bg-green-900/50 border border-green-700' : 'bg-red-900/50 border border-red-700'
            }`}>
              {uploadStatus === 'success' ? (
                <CheckCircle className="h-5 w-5 text-green-400" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-400" />
              )}
              <span className={uploadStatus === 'success' ? 'text-green-400' : 'text-red-400'}>
                {uploadMessage}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Upload Summary */}
      {uploadSummary && (
        <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
          <h3 className="text-lg font-semibold text-white mb-4">Upload Summary</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-white">{uploadSummary.totalRecords}</p>
              <p className="text-sm text-gray-400">Total Records</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-400">{uploadSummary.voiceCalls}</p>
              <p className="text-sm text-gray-400">Voice Calls</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-400">{uploadSummary.smsCount}</p>
              <p className="text-sm text-gray-400">SMS</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-purple-400">{uploadSummary.dataSessions}</p>
              <p className="text-sm text-gray-400">Data Sessions</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-yellow-400">{uploadSummary.totalRevenue.toFixed(2)}</p>
              <p className="text-sm text-gray-400">Revenue (OMR)</p>
            </div>
          </div>
        </div>
      )}

      {/* Preview Section */}
      {previewData.length > 0 && (
        <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
          <h3 className="text-lg font-semibold text-white mb-4">File Preview (First 5 rows)</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-800">
              <thead>
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Timestamp</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">MSISDN</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Cell ID</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Type</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Duration</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Cost</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {previewData.map((record, index) => (
                  <tr key={index} className="hover:bg-gray-800/50">
                    <td className="px-3 py-2 text-sm text-gray-300">{record.timestamp}</td>
                    <td className="px-3 py-2 text-sm text-white">{record.msisdn}</td>
                    <td className="px-3 py-2 text-sm text-blue-400">{record.cellId}</td>
                    <td className="px-3 py-2 text-sm">
                      <div className="flex items-center space-x-1">
                        {getCDRTypeIcon(record.callType)}
                        <span className="text-gray-300">{record.callType}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-sm text-gray-300">
                      {record.callType === 'voice' ? `${record.duration}s` : 
                       record.callType === 'sms' ? `${record.smsCount || 0} SMS` :
                       `${(record.bytesTransferred || 0) / 1024 / 1024} MB`}
                    </td>
                    <td className="px-3 py-2 text-sm text-gray-300">{record.cost.toFixed(2)} OMR</td>
                    <td className="px-3 py-2 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(record.status)}`}>
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Uploaded Data Section */}
      {uploadedData.length > 0 && (
        <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Uploaded CDR Data</h3>
            <div className="text-sm text-gray-400">
              Total Records: {uploadedData.length}
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-800">
              <thead>
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Timestamp</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">MSISDN</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Cell ID</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Type</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Usage</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Cost</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {uploadedData.slice(0, 10).map((record, index) => (
                  <tr key={index} className="hover:bg-gray-800/50">
                    <td className="px-3 py-2 text-sm text-gray-300">{record.timestamp}</td>
                    <td className="px-3 py-2 text-sm text-white">{record.msisdn}</td>
                    <td className="px-3 py-2 text-sm text-blue-400">{record.cellId}</td>
                    <td className="px-3 py-2 text-sm">
                      <div className="flex items-center space-x-1">
                        {getCDRTypeIcon(record.callType)}
                        <span className="text-gray-300">{record.callType}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-sm text-gray-300">
                      {record.callType === 'voice' ? `${record.duration}s` : 
                       record.callType === 'sms' ? `${record.smsCount || 0} SMS` :
                       `${(record.bytesTransferred || 0) / 1024 / 1024} MB`}
                    </td>
                    <td className="px-3 py-2 text-sm text-gray-300">{record.cost.toFixed(2)} OMR</td>
                    <td className="px-3 py-2 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(record.status)}`}>
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {uploadedData.length > 10 && (
              <div className="text-center mt-4 text-sm text-gray-400">
                Showing first 10 records of {uploadedData.length} total records
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CDRUpload;

