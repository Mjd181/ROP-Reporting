import { BarChart3, Download, FileText, MessageSquare, Phone, User, Users } from 'lucide-react';
import React, { useState } from 'react';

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

const ReportTemplate: React.FC = () => {
  const [searchMSISDN, setSearchMSISDN] = useState('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [reportFormat, setReportFormat] = useState<'PDF' | 'CSV' | 'Excel'>('PDF');
  const [isGenerating, setIsGenerating] = useState(false);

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
          },
          {
            callType: "SMS رسالة نصية",
            dateTimeDuration: "2024-01-15 16:45:00",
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
            fullNameIdNumber: "Ahmed Al Rashdi أحمد الراشدي / 987654321",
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
        { number: "+968 8888 8888", name: "Ahmed Al Rashdi", oidCrn: "987654321", count: 45 },
        { number: "+968 7777 7777", name: "Fatima Al Zadjali", oidCrn: "876543210", count: 38 },
        { number: "+968 6666 6666", name: "Omar Al Balushi", oidCrn: "765432109", count: 32 }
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
        { number: "+968 8888 8888", name: "Ahmed Al Rashdi", oidCrn: "987654321", count: 156 },
        { number: "+968 7777 7777", name: "Fatima Al Zadjali", oidCrn: "876543210", count: 142 },
        { number: "+968 6666 6666", name: "Omar Al Balushi", oidCrn: "765432109", count: 98 }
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
        { number: "+968 9999 9999", name: "Majid Al Habsi", oidCrn: "123456789", idType: "Passport", nationality: "Omani", callCount: 89 },
        { number: "+968 8888 8888", name: "Ahmed Al Rashdi", oidCrn: "987654321", idType: "ID Card", nationality: "Omani", callCount: 67 }
      ]
    }
  });

  const handleGenerateReport = async () => {
    if (!searchMSISDN || !dateRange.start || !dateRange.end) {
      alert('Please fill in all required fields');
      return;
    }

    setIsGenerating(true);
    
    // Simulate report generation
    setTimeout(() => {
      setIsGenerating(false);
      alert(`Report generated successfully in ${reportFormat} format!`);
    }, 2000);
  };

  const handleExportReport = (format: 'PDF' | 'CSV' | 'Excel') => {
    alert(`Exporting report in ${format} format...`);
  };

  return (
    <div className="space-y-6">
      {/* Report Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">CDR Report Template</h1>
            <p className="text-blue-100 mt-2">Comprehensive Call Detail Record Analysis</p>
          </div>
          <div className="flex items-center space-x-3">
            <div className="bg-white/20 rounded-lg px-4 py-2">
              <span className="text-sm font-medium">Format: {reportFormat}</span>
            </div>
            <button
              onClick={() => handleExportReport(reportFormat)}
              className="bg-white text-blue-600 px-4 py-2 rounded-lg hover:bg-blue-50 transition-colors flex items-center space-x-2"
            >
              <Download className="h-4 w-4" />
              <span>Export</span>
            </button>
          </div>
        </div>
      </div>

      {/* Report Configuration */}
      <div className="bg-white rounded-lg p-6 shadow-lg">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Report Configuration</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search MSISDN
            </label>
            <input
              type="text"
              placeholder="Enter phone number"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={searchMSISDN}
              onChange={(e) => setSearchMSISDN(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Start Date
            </label>
            <input
              type="date"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={dateRange.start}
              onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              End Date
            </label>
            <input
              type="date"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={dateRange.end}
              onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
            />
          </div>
        </div>
        <div className="mt-4 flex items-center space-x-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Report Format
            </label>
            <select
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={reportFormat}
              onChange={(e) => setReportFormat(e.target.value as 'PDF' | 'CSV' | 'Excel')}
            >
              <option value="PDF">PDF</option>
              <option value="CSV">CSV</option>
              <option value="Excel">Excel</option>
            </select>
          </div>
          <button
            onClick={handleGenerateReport}
            disabled={isGenerating}
            className="mt-6 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center space-x-2"
          >
            {isGenerating ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Generating...</span>
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" />
                <span>Generate Report</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Account Status */}
      <div className="bg-white rounded-lg p-6 shadow-lg">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 bg-green-100 rounded-lg">
            <User className="h-6 w-6 text-green-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-800">{reportData.account_status.title}</h2>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <span className="text-green-800 font-medium">{reportData.account_status.status}</span>
        </div>
      </div>

      {/* User Log */}
      <div className="bg-white rounded-lg p-6 shadow-lg">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Users className="h-6 w-6 text-blue-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-800">{reportData.user_log.title}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-gray-200">
            <thead>
              <tr className="bg-gray-50">
                {reportData.user_log.columns.map((column, index) => (
                  <th key={index} className="border border-gray-200 px-4 py-2 text-left text-sm font-medium text-gray-700">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reportData.user_log.data.map((row, rowIndex) => (
                <tr key={rowIndex} className="hover:bg-gray-50">
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.fullName}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.idNumber}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.idType}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.nationality}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.gender}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.dateOfBirth}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.startDateTime}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.endDateTime}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.msisdn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Call Details and Locations */}
      <div className="bg-white rounded-lg p-6 shadow-lg">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 bg-purple-100 rounded-lg">
            <Phone className="h-6 w-6 text-purple-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-800">{reportData.call_details_and_locations.title}</h2>
        </div>
        
        {/* Searched MSISDN */}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-700 mb-3">{reportData.call_details_and_locations.searched_msisdn.title}</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-200">
              <thead>
                <tr className="bg-gray-50">
                  {reportData.call_details_and_locations.searched_msisdn.columns.map((column, index) => (
                    <th key={index} className="border border-gray-200 px-4 py-2 text-left text-sm font-medium text-gray-700">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reportData.call_details_and_locations.searched_msisdn.data.map((row, rowIndex) => (
                  <tr key={rowIndex} className="hover:bg-gray-50">
                    <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.callType}</td>
                    <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.dateTimeDuration}</td>
                    <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.area}</td>
                    <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.imei}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Other Party MSISDN */}
        <div>
          <h3 className="text-lg font-medium text-gray-700 mb-3">{reportData.call_details_and_locations.other_party_msisdn.title}</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-200">
              <thead>
                <tr className="bg-gray-50">
                  {reportData.call_details_and_locations.other_party_msisdn.columns.map((column, index) => (
                    <th key={index} className="border border-gray-200 px-4 py-2 text-left text-sm font-medium text-gray-700">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reportData.call_details_and_locations.other_party_msisdn.data.map((row, rowIndex) => (
                  <tr key={rowIndex} className="hover:bg-gray-50">
                    <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.msisdn}</td>
                    <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.fullNameIdNumber}</td>
                    <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.area}</td>
                    <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.imei}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Top 10 Contacts - Calls */}
      <div className="bg-white rounded-lg p-6 shadow-lg">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 bg-orange-100 rounded-lg">
            <Phone className="h-6 w-6 text-orange-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-800">{reportData.top_10_contacts_calls.title}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-gray-200">
            <thead>
              <tr className="bg-gray-50">
                {reportData.top_10_contacts_calls.columns.map((column, index) => (
                  <th key={index} className="border border-gray-200 px-4 py-2 text-left text-sm font-medium text-gray-700">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reportData.top_10_contacts_calls.data.map((row, rowIndex) => (
                <tr key={rowIndex} className="hover:bg-gray-50">
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.number}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.name}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.oidCrn}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top 10 Contacts - SMS */}
      <div className="bg-white rounded-lg p-6 shadow-lg">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 bg-green-100 rounded-lg">
            <MessageSquare className="h-6 w-6 text-green-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-800">{reportData.top_10_contacts_sms.title}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-gray-200">
            <thead>
              <tr className="bg-gray-50">
                {reportData.top_10_contacts_sms.columns.map((column, index) => (
                  <th key={index} className="border border-gray-200 px-4 py-2 text-left text-sm font-medium text-gray-700">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reportData.top_10_contacts_sms.data.map((row, rowIndex) => (
                <tr key={rowIndex} className="hover:bg-gray-50">
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.number}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.name}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.oidCrn}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Details */}
      <div className="bg-white rounded-lg p-6 shadow-lg">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 bg-indigo-100 rounded-lg">
            <BarChart3 className="h-6 w-6 text-indigo-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-800">{reportData.customer_details.title}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-gray-200">
            <thead>
              <tr className="bg-gray-50">
                {reportData.customer_details.columns.map((column, index) => (
                  <th key={index} className="border border-gray-200 px-4 py-2 text-left text-sm font-medium text-gray-700">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reportData.customer_details.data.map((row, rowIndex) => (
                <tr key={rowIndex} className="hover:bg-gray-50">
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.number}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.name}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.oidCrn}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.idType}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.nationality}</td>
                  <td className="border border-gray-200 px-4 py-2 text-sm text-gray-900">{row.callCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ReportTemplate;
