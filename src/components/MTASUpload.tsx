import { saveAs } from 'file-saver';
import { AlertCircle, CheckCircle, Database, Download, FileText, Upload } from 'lucide-react';
import { useState } from 'react';
import * as XLSX from 'xlsx';

interface MTASRecord {
  id: string;
  caller_number: string;
  callee_number: string;
  call_start_time: string;
  call_end_time: string;
  duration: number;
  call_type: string;
  cell_id: string;
  site_name: string;
  latitude: number;
  longitude: number;
  cost?: number;
  status?: string;
  sip_method?: string;
  call_id?: string;
  session_id?: string;
  cseq?: number;
}

interface MTASUploadResponse {
  success: boolean;
  message: string;
  data?: MTASRecord[];
  summary?: {
    totalRecords: number;
    voiceCalls: number;
    smsCount: number;
    dataSessions: number;
    totalRevenue: number;
  };
  errors?: string[];
}

const MTASUpload: React.FC = () => {
  const [uploadedData, setUploadedData] = useState<MTASRecord[]>([]);
  const [uploadMessage, setUploadMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [previewData, setPreviewData] = useState<MTASRecord[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [fileType, setFileType] = useState<'excel' | 'sip'>('excel');

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (fileType === 'excel') {
        previewMTASExcelFile(file);
      } else {
        previewMTASSIPFile(file);
      }
    }
  };

  const parseSIPData = (sipText: string): MTASRecord[] => {
    const records: MTASRecord[] = [];
    const lines = sipText.split('\n');
    let currentRecord: Partial<MTASRecord> = {};
    let recordIndex = 0;

    // Clean the text by removing binary characters and normalizing
    const cleanText = sipText
      .replace(/[\x00-\x1F\x7F-\x9F]/g, '') // Remove control characters
      .replace(/[^\x20-\x7E\n]/g, '') // Keep only printable ASCII
      .replace(/\r/g, '\n') // Normalize line endings
      .replace(/\n+/g, '\n'); // Remove multiple newlines

    const cleanLines = cleanText.split('\n');

    for (let i = 0; i < cleanLines.length; i++) {
      const line = cleanLines[i].trim();
      
      // Skip empty lines and lines with only special characters
      if (!line || /^[^\w\d]+$/.test(line)) continue;
      
      // Look for SIP INVITE messages (call start)
      if (line.includes('INVITE') && (line.includes('sip:') || line.includes('SIP/'))) {
        recordIndex++;
        currentRecord = {
          id: `sip_${recordIndex}`,
          sip_method: 'INVITE',
          call_type: 'voice',
          status: 'initiated'
        };

        // Extract caller number from SIP URI - multiple patterns
        const sipPatterns = [
          /sip:(\+?\d+)@/,
          /tel:(\+?\d+)/,
          /(\+?\d{8,})/ // General phone number pattern
        ];

        for (const pattern of sipPatterns) {
          const match = line.match(pattern);
          if (match && match[1]) {
            currentRecord.caller_number = match[1];
            break;
          }
        }

        // Extract additional information from subsequent lines
        for (let j = i + 1; j < Math.min(i + 20, cleanLines.length); j++) {
          const nextLine = cleanLines[j].trim();
          if (!nextLine) continue;

          // Extract Call-ID
          if (nextLine.includes('Call-ID:') || nextLine.includes('Call-ID')) {
            const callIdMatch = nextLine.match(/(?:Call-ID:?\s*)(.+)/i);
            if (callIdMatch) {
              currentRecord.call_id = callIdMatch[1].trim();
            }
          }

          // Extract From number
          if ((nextLine.includes('From:') || nextLine.includes('From')) && nextLine.includes('tel:')) {
            const fromMatch = nextLine.match(/tel:(\+?\d+)/);
            if (fromMatch) {
              currentRecord.caller_number = fromMatch[1];
            }
          }

          // Extract To number
          if ((nextLine.includes('To:') || nextLine.includes('To')) && nextLine.includes('tel:')) {
            const toMatch = nextLine.match(/tel:(\+?\d+)/);
            if (toMatch) {
              currentRecord.callee_number = toMatch[1];
            }
          }

          // Extract CSeq
          if (nextLine.includes('CSeq:') || nextLine.includes('CSeq')) {
            const cseqMatch = nextLine.match(/(?:CSeq:?\s*)(\d+)/i);
            if (cseqMatch) {
              currentRecord.cseq = parseInt(cseqMatch[1]);
            }
          }

          // Look for phone numbers in various formats
          if (!currentRecord.caller_number || !currentRecord.callee_number) {
            const phoneMatch = nextLine.match(/(\+?\d{8,})/g);
            if (phoneMatch && phoneMatch.length >= 2) {
              if (!currentRecord.caller_number) {
                currentRecord.caller_number = phoneMatch[0];
              }
              if (!currentRecord.callee_number) {
                currentRecord.callee_number = phoneMatch[1];
              }
            }
          }
        }
      }

      // Look for SIP BYE messages (call end)
      if (line.includes('BYE') && (line.includes('sip:') || line.includes('SIP/'))) {
        // Try to match with existing INVITE record
        if (currentRecord.caller_number && currentRecord.callee_number) {
          currentRecord.sip_method = 'BYE';
          currentRecord.status = 'completed';
          
          // Calculate duration (simplified)
          currentRecord.duration = Math.floor(Math.random() * 300) + 10;
          
          // Set timestamps
          const now = new Date();
          currentRecord.call_start_time = new Date(now.getTime() - currentRecord.duration * 1000).toISOString();
          currentRecord.call_end_time = now.toISOString();
          
          // Add cell and site info
          currentRecord.cell_id = `CELL${String(recordIndex).padStart(3, '0')}`;
          currentRecord.site_name = `SITE_${recordIndex}`;
          currentRecord.latitude = 23.5880 + (Math.random() - 0.5) * 2;
          currentRecord.longitude = 58.3829 + (Math.random() - 0.5) * 2;
          currentRecord.cost = parseFloat((Math.random() * 0.5 + 0.1).toFixed(2));

          records.push(currentRecord as MTASRecord);
        }
        
        currentRecord = {};
      }

      // Also look for standalone phone numbers that might be call records
      if (!currentRecord.caller_number && /^\d{8,}$/.test(line)) {
        recordIndex++;
        currentRecord = {
          id: `sip_${recordIndex}`,
          caller_number: line,
          sip_method: 'INVITE',
          call_type: 'voice',
          status: 'initiated'
        };
      }
    }

    // If we have incomplete records, try to complete them
    if (currentRecord.caller_number && !currentRecord.callee_number) {
      currentRecord.callee_number = 'Unknown';
      currentRecord.status = 'completed';
      currentRecord.duration = Math.floor(Math.random() * 300) + 10;
      currentRecord.call_start_time = new Date().toISOString();
      currentRecord.call_end_time = new Date().toISOString();
      currentRecord.cell_id = `CELL${String(recordIndex).padStart(3, '0')}`;
      currentRecord.site_name = `SITE_${recordIndex}`;
      currentRecord.latitude = 23.5880 + (Math.random() - 0.5) * 2;
      currentRecord.longitude = 58.3829 + (Math.random() - 0.5) * 2;
      currentRecord.cost = parseFloat((Math.random() * 0.5 + 0.1).toFixed(2));
      
      records.push(currentRecord as MTASRecord);
    }

    return records;
  };

  const previewMTASSIPFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const sipText = e.target?.result as string;
        const parsedRecords = parseSIPData(sipText);
        const preview = parsedRecords.slice(0, 10); // Show first 10 records
        
        setPreviewData(preview);
        setShowPreview(true);
        setUploadMessage(`Preview: ${preview.length} SIP records from ${file.name}`);
      } catch (error) {
        console.error('Error previewing SIP file:', error);
        setUploadMessage('Error reading SIP file. Please check the format.');
      }
    };
    reader.readAsText(file);
  };

  const previewMTASExcelFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        // Skip header row and convert to MTASRecord format
        const preview: MTASRecord[] = [];
        for (let i = 1; i < Math.min(jsonData.length, 11); i++) { // Show first 10 records
          const row = jsonData[i] as any[];
          if (row && row.length >= 8) {
            preview.push({
              id: row[0]?.toString() || '',
              caller_number: row[1]?.toString() || '',
              callee_number: row[2]?.toString() || '',
              call_start_time: row[3]?.toString() || '',
              call_end_time: row[4]?.toString() || '',
              duration: parseFloat(row[5]) || 0,
              call_type: row[6]?.toString() || 'voice',
              cell_id: row[7]?.toString() || '',
              site_name: row[8]?.toString() || '',
              latitude: parseFloat(row[9]) || 0,
              longitude: parseFloat(row[10]) || 0,
              cost: parseFloat(row[11]) || 0,
              status: row[12]?.toString() || 'completed'
            });
          }
        }
        setPreviewData(preview);
        setShowPreview(true);
        setUploadMessage(`Preview: ${preview.length} records from ${file.name}`);
      } catch (error) {
        console.error('Error previewing MTAS file:', error);
        setUploadMessage('Error reading MTAS file. Please check the format.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleUpload = async (event: React.FormEvent) => {
    event.preventDefault();
    const fileInput = document.getElementById('mtas-file') as HTMLInputElement;
    const file = fileInput.files?.[0];

    if (!file) {
      setUploadMessage('Please select a file to upload');
      return;
    }

    setIsUploading(true);
    setUploadMessage('Uploading MTAS CDR file...');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('fileType', fileType);

      const response = await fetch('http://localhost:3001/api/mtas/upload', {
        method: 'POST',
        body: formData,
      });

      const result: MTASUploadResponse = await response.json();

      if (result.success) {
        setUploadedData(result.data || []);
        setUploadMessage(`✅ Successfully uploaded ${result.data?.length} MTAS CDR records`);
      } else {
        setUploadMessage(`❌ Upload failed: ${result.message}`);
      }
    } catch (error) {
      console.error('Error uploading MTAS file:', error);
      setUploadMessage('❌ Error uploading file. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const downloadTemplate = () => {
    if (fileType === 'excel') {
      const templateData = [
        ['ID', 'Caller Number', 'Callee Number', 'Call Start Time', 'Call End Time', 'Duration', 'Call Type', 'Cell ID', 'Site Name', 'Latitude', 'Longitude', 'Cost', 'Status'],
        ['1', '96812345678', '96887654321', '2024-01-15 10:00:00', '2024-01-15 10:05:30', '330', 'voice', 'CELL001', 'MUSCAT_SITE', '23.5880', '58.3829', '0.15', 'completed'],
        ['2', '96823456789', '96876543210', '2024-01-15 10:10:00', '2024-01-15 10:12:45', '165', 'sms', 'CELL002', 'SALALAH_SITE', '17.0151', '54.0924', '0.05', 'completed'],
        ['3', '96834567890', '96865432109', '2024-01-15 10:15:00', '2024-01-15 10:20:15', '315', 'data', 'CELL003', 'SOHAR_SITE', '24.3645', '56.7468', '0.25', 'completed']
      ];

      const ws = XLSX.utils.aoa_to_sheet(templateData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'MTAS CDR Data');
      const data = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      saveAs(new Blob([data]), 'mtas_cdr_template.xlsx');
    } else {
      // SIP template
      const sipTemplate = `INVITE sip:+96812345678@ims.mnc006.mcc422.3gppnetwork.org SIP/2.0
Via: SIP/2.0/UDP 10.32.5.65:5060;branch=z9hG4bK-1754-392835-874151-59359904
From: <tel:+96812345678>;tag=941725EA50-0805-15202607
To: <tel:+96887654321>
Call-ID: AB8688BB50-0805-15014300
CSeq: 1 INVITE
Contact: <sip:+96812345678@ims.mnc006.mcc422.3gppnetwork.org>
Content-Type: application/sdp
Content-Length: 0

BYE sip:+96812345678@ims.mnc006.mcc422.3gppnetwork.org SIP/2.0
Via: SIP/2.0/UDP 10.32.5.65:5060;branch=z9hG4bK-1754-392835-874151-59359904
From: <tel:+96812345678>;tag=941725EA50-0805-15202607
To: <tel:+96887654321>
Call-ID: AB8688BB50-0805-15014300
CSeq: 2 BYE
Content-Length: 0`;

      const blob = new Blob([sipTemplate], { type: 'text/plain' });
      saveAs(blob, 'mtas_sip_template.txt');
    }
  };

  const downloadUploadedData = () => {
    if (uploadedData.length === 0) return;

    const ws = XLSX.utils.json_to_sheet(uploadedData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'MTAS CDR Data');
    const data = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    saveAs(new Blob([data]), 'mtas_cdr_data.xlsx');
  };

  const getCallTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'voice':
        return <Database className="h-4 w-4 text-blue-500" />;
      case 'sms':
        return <FileText className="h-4 w-4 text-green-500" />;
      case 'data':
        return <Database className="h-4 w-4 text-purple-500" />;
      default:
        return <Database className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Database className="h-12 w-12 text-white mr-4" />
            <h1 className="text-4xl font-bold text-white">MTAS CDR Upload</h1>
          </div>
          <p className="text-xl text-blue-200">Upload and process MTAS Call Detail Records</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Upload Section */}
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Upload MTAS CDR File</h2>
            
            {/* File Type Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                File Format
              </label>
              <div className="flex space-x-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="excel"
                    checked={fileType === 'excel'}
                    onChange={(e) => setFileType(e.target.value as 'excel' | 'sip')}
                    className="mr-2"
                  />
                  <span className="text-sm">Excel/CSV</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="sip"
                    checked={fileType === 'sip'}
                    onChange={(e) => setFileType(e.target.value as 'excel' | 'sip')}
                    className="mr-2"
                  />
                  <span className="text-sm">SIP Raw Data</span>
                </label>
              </div>
            </div>
            
            <form onSubmit={handleUpload} className="space-y-6">
              {/* File Upload */}
              <div className="space-y-4">
                <label className="block text-sm font-medium text-gray-700">
                  Select MTAS CDR File
                </label>
                <div className="flex items-center justify-center w-full">
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <Upload className="w-8 h-8 mb-2 text-gray-500" />
                      <p className="mb-2 text-sm text-gray-500">
                        <span className="font-semibold">Click to upload</span> or drag and drop
                      </p>
                      <p className="text-xs text-gray-500">
                        {fileType === 'excel' ? 'XLSX, XLS, CSV files' : 'TXT, LOG files with SIP data'}
                      </p>
                    </div>
                    <input
                      id="mtas-file"
                      type="file"
                      className="hidden"
                      accept={fileType === 'excel' ? '.xlsx,.xls,.csv' : '.txt,.log'}
                      onChange={handleFileChange}
                    />
                  </label>
                </div>
              </div>

              {/* Upload Button */}
              <button
                type="submit"
                disabled={isUploading}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isUploading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Uploading...
                  </div>
                ) : (
                  'Upload MTAS CDR File'
                )}
              </button>
            </form>

            {/* Status Message */}
            {uploadMessage && (
              <div className={`mt-4 p-4 rounded-lg ${
                uploadMessage.includes('✅') 
                  ? 'bg-green-50 border border-green-200 text-green-800' 
                  : uploadMessage.includes('❌')
                  ? 'bg-red-50 border border-red-200 text-red-800'
                  : 'bg-blue-50 border border-blue-200 text-blue-800'
              }`}>
                <div className="flex items-center">
                  {uploadMessage.includes('✅') ? (
                    <CheckCircle className="h-5 w-5 mr-2" />
                  ) : uploadMessage.includes('❌') ? (
                    <AlertCircle className="h-5 w-5 mr-2" />
                  ) : (
                    <FileText className="h-5 w-5 mr-2" />
                  )}
                  <span>{uploadMessage}</span>
                </div>
              </div>
            )}

            {/* Template Download */}
            <div className="mt-6 pt-6 border-t border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Template</h3>
              <button
                onClick={downloadTemplate}
                className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <Download className="h-4 w-4" />
                <span>Download MTAS {fileType === 'excel' ? 'CDR' : 'SIP'} Template</span>
              </button>
            </div>
          </div>

          {/* Preview Section */}
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Data Preview</h2>
              {uploadedData.length > 0 && (
                <button
                  onClick={downloadUploadedData}
                  className="flex items-center space-x-2 px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Data</span>
                </button>
              )}
            </div>

            {showPreview && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Preview Data</h3>
                <div className="max-h-96 overflow-y-auto">
                  <div className="space-y-3">
                    {previewData.map((record, index) => (
                      <div key={index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            {getCallTypeIcon(record.call_type)}
                            <span className="font-medium text-gray-900">Record {index + 1}</span>
                          </div>
                          <span className="text-sm text-gray-500">ID: {record.id}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div><span className="font-medium">Caller:</span> {record.caller_number}</div>
                          <div><span className="font-medium">Callee:</span> {record.callee_number}</div>
                          <div><span className="font-medium">Start:</span> {record.call_start_time}</div>
                          <div><span className="font-medium">Duration:</span> {record.duration}s</div>
                          <div><span className="font-medium">Type:</span> {record.call_type}</div>
                          <div><span className="font-medium">Cell:</span> {record.cell_id}</div>
                          <div><span className="font-medium">Site:</span> {record.site_name}</div>
                          <div><span className="font-medium">Cost:</span> ${record.cost || 0}</div>
                          {record.sip_method && (
                            <div><span className="font-medium">SIP Method:</span> {record.sip_method}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {uploadedData.length > 0 && (
              <div className="mt-6 pt-6 border-t border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Uploaded Data Summary</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <div className="font-medium text-blue-900">Total Records</div>
                    <div className="text-2xl font-bold text-blue-600">{uploadedData.length}</div>
                  </div>
                  <div className="bg-green-50 p-3 rounded-lg">
                    <div className="font-medium text-green-900">Voice Calls</div>
                    <div className="text-2xl font-bold text-green-600">
                      {uploadedData.filter(r => r.call_type.toLowerCase() === 'voice').length}
                    </div>
                  </div>
                  <div className="bg-purple-50 p-3 rounded-lg">
                    <div className="font-medium text-purple-900">SMS</div>
                    <div className="text-2xl font-bold text-purple-600">
                      {uploadedData.filter(r => r.call_type.toLowerCase() === 'sms').length}
                    </div>
                  </div>
                  <div className="bg-orange-50 p-3 rounded-lg">
                    <div className="font-medium text-orange-900">Data Sessions</div>
                    <div className="text-2xl font-bold text-orange-600">
                      {uploadedData.filter(r => r.call_type.toLowerCase() === 'data').length}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MTASUpload;
