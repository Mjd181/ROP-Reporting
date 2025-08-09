import { saveAs } from 'file-saver';
import { AlertCircle, CheckCircle, Download, FileSpreadsheet, MapPin, Signal, Upload } from 'lucide-react';
import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';

interface SiteCellData {
  cellName: string;
  mmeName: string;
  siteId: string;
  cellType: string;
  cellFrequencyBand: string;
  antennaName: string;
  antennaLocationType: string;
  antennaType: string;
  antennaMountType: string;
  antennaLongitude: number;
  antennaLatitude: number;
  antennaHeight: number;
  antennaAzimuth: number;
  antennaERP: number;
  antennaMechanicalDowntilt: number;
  antennaElectricalDowntilt: number;
  antennaRotation: number;
  antennaHBW: number;
  antennaVBW: number;
  antennaModel: string;
  antennaClass: string;
  wilaya: string;
  governorate: string;
  eNBId: string;
  cellId: string;
  tac: string;
  ecgi: string;
  mcc: string;
  mnc: string;
}

interface ExcelUploadResponse {
  success: boolean;
  message: string;
  data?: SiteCellData[];
  errors?: string[];
}

const SiteCellManager: React.FC = () => {
  const [uploadedData, setUploadedData] = useState<SiteCellData[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [uploadMessage, setUploadMessage] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<SiteCellData[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      previewExcelFile(file);
    }
  };

  const previewExcelFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        // Skip header row and convert to SiteCellData format
        const preview: SiteCellData[] = [];
        for (let i = 1; i < Math.min(jsonData.length, 6); i++) { // Preview first 5 rows
          const row = jsonData[i] as any[];
          if (row && row.length >= 28) {
            preview.push({
              cellName: row[0] || '',
              mmeName: row[1] || '',
              siteId: row[2] || '',
              cellType: row[3] || '',
              cellFrequencyBand: row[4] || '',
              antennaName: row[5] || '',
              antennaLocationType: row[6] || '',
              antennaType: row[7] || '',
              antennaMountType: row[8] || '',
              antennaLongitude: parseFloat(row[9]) || 0,
              antennaLatitude: parseFloat(row[10]) || 0,
              antennaHeight: parseFloat(row[11]) || 0,
              antennaAzimuth: parseFloat(row[12]) || 0,
              antennaERP: parseFloat(row[13]) || 0,
              antennaMechanicalDowntilt: parseFloat(row[14]) || 0,
              antennaElectricalDowntilt: parseFloat(row[15]) || 0,
              antennaRotation: parseFloat(row[16]) || 0,
              antennaHBW: parseFloat(row[17]) || 0,
              antennaVBW: parseFloat(row[18]) || 0,
              antennaModel: row[19] || '',
              antennaClass: row[20] || '',
              wilaya: row[21] || '',
              governorate: row[22] || '',
              eNBId: row[23] || '',
              cellId: row[24] || '',
              tac: row[25] || '',
              ecgi: row[26] || '',
              mcc: row[27] || '',
              mnc: row[28] || ''
            });
          }
        }
        setPreviewData(preview);
      } catch (error) {
        console.error('Error previewing Excel file:', error);
        setUploadMessage('Error reading Excel file. Please check the format.');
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

    try {
      const response = await fetch('http://localhost:3001/api/sites/upload', {
        method: 'POST',
        body: formData,
      });

      const result: ExcelUploadResponse = await response.json();

      if (result.success) {
        setUploadedData(result.data || []);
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
      ['Cell Name', 'MME Name', 'Site ID', 'Cell Type', 'Cell Frequency Band', 'Antenna Name', 'Antenna Location Type', 'Antenna Type', 'Antenna Mount Type', 'Antenna Longitude', 'Antenna Latitude', 'Antenna Height', 'Antenna Azimuth', 'Antenna ERP', 'Antenna Mechanical Downtilt', 'Antenna Electrical Downtilt', 'Antenna Rotation', 'Antenna HBW', 'Antenna VBW', 'Antenna Model', 'Antenna Class', 'Wilaya', 'Governorate', 'eNBId', 'cellId', 'TAC', 'ECGI', 'MCC', 'MNC'],
      ['CELL001', 'MME_OMAN_01', 'SITE001', '4G', 'B1', 'ANT001', 'ROOFTOP', 'OMNI', 'POLE', '58.3829', '23.5880', '30', '90', '46', '2', '3', '0', '65', '8', 'KATHREIN_742215', 'CLASS_A', 'MUSCAT', 'MUSCAT', 'ENB001', 'CELL001', 'TAC001', 'ECGI001', '422', '02'],
      ['CELL002', 'MME_OMAN_02', 'SITE002', '4G', 'B3', 'ANT002', 'ROOFTOP', 'SECTOR', 'WALL', '54.0924', '17.0151', '25', '120', '43', '1', '2', '0', '65', '8', 'KATHREIN_742215', 'CLASS_A', 'DHOFAR', 'SALALAH', 'ENB002', 'CELL002', 'TAC002', 'ECGI002', '422', '02'],
      ['CELL003', 'MME_OMAN_03', 'SITE003', '3G', 'B1', 'ANT003', 'GROUND', 'SECTOR', 'TOWER', '56.7468', '24.3645', '40', '240', '45', '3', '4', '0', '65', '8', 'KATHREIN_742215', 'CLASS_B', 'BATINAH', 'SOHAR', 'ENB003', 'CELL003', 'TAC003', 'ECGI003', '422', '02'],
      ['CELL004', 'MME_OMAN_04', 'SITE004', '4G', 'B8', 'ANT004', 'ROOFTOP', 'SECTOR', 'POLE', '57.5333', '22.9333', '35', '300', '44', '2', '3', '0', '65', '8', 'KATHREIN_742215', 'CLASS_A', 'DAKHILIYAH', 'NIZWA', 'ENB004', 'CELL004', 'TAC004', 'ECGI004', '422', '02'],
    ];

    const ws = XLSX.utils.aoa_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Site Cell Data');
    
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(data, 'site_cell_template.xlsx');
  };

  const downloadCurrentData = () => {
    if (uploadedData.length === 0) return;

    const ws = XLSX.utils.json_to_sheet(uploadedData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Site Cell Data');
    
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(data, 'site_cell_data.xlsx');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Site & Cell Information Manager</h1>
          <p className="text-gray-400 mt-1">Upload Excel files with complete network site and cell data (28 columns)</p>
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
        <h2 className="text-lg font-semibold text-white mb-4">Upload Excel File</h2>
        
        <div className="space-y-4">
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
              <span>Select Excel File</span>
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

      {/* Preview Section */}
      {previewData.length > 0 && (
        <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
          <h2 className="text-lg font-semibold text-white mb-4">File Preview (First 5 rows)</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-800">
              <thead>
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Cell Name</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Site ID</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Cell Type</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Location</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">TAC</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">eNBId</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">cellId</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {previewData.map((row, index) => (
                  <tr key={index} className="hover:bg-gray-800/50">
                    <td className="px-3 py-2 text-sm text-white">{row.cellName}</td>
                    <td className="px-3 py-2 text-sm text-blue-400">{row.siteId}</td>
                    <td className="px-3 py-2 text-sm text-gray-300">{row.cellType}</td>
                    <td className="px-3 py-2 text-sm text-gray-300">
                      {row.antennaLatitude.toFixed(4)}, {row.antennaLongitude.toFixed(4)}
                    </td>
                    <td className="px-3 py-2 text-sm text-green-400">{row.tac}</td>
                    <td className="px-3 py-2 text-sm text-gray-300">{row.eNBId}</td>
                    <td className="px-3 py-2 text-sm text-gray-300">{row.cellId}</td>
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
            <h2 className="text-lg font-semibold text-white">Uploaded Site & Cell Data</h2>
            <div className="text-sm text-gray-400">
              Total Records: {uploadedData.length}
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-800">
              <thead>
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Cell Name</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Site ID</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Cell Type</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Frequency</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Location</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">TAC</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">eNBId</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">cellId</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Governorate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {uploadedData.map((site, index) => (
                  <tr key={index} className="hover:bg-gray-800/50">
                    <td className="px-3 py-2">
                      <div className="flex items-center space-x-2">
                        <Signal className="h-4 w-4 text-blue-400" />
                        <span className="text-sm text-white">{site.cellName}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-sm text-blue-400">{site.siteId}</td>
                    <td className="px-3 py-2 text-sm text-gray-300">{site.cellType}</td>
                    <td className="px-3 py-2 text-sm text-gray-300">{site.cellFrequencyBand}</td>
                    <td className="px-3 py-2 text-sm text-gray-300">
                      <div className="flex items-center space-x-1">
                        <MapPin className="h-3 w-3 text-gray-400" />
                        <span>{site.antennaLatitude.toFixed(4)}, {site.antennaLongitude.toFixed(4)}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-sm text-green-400">{site.tac}</td>
                    <td className="px-3 py-2 text-sm text-gray-300">{site.eNBId}</td>
                    <td className="px-3 py-2 text-sm text-gray-300">{site.cellId}</td>
                    <td className="px-3 py-2 text-sm text-gray-300">{site.governorate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default SiteCellManager;
