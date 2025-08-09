export const DATABASE_CONFIG = {
  host: '10.14.25.100',
  port: 30002, // Custom port for DataMart
  database: 'DataMart',
  user: process.env.REACT_APP_DB_USER || 'majid_alhabsi2',
  password: process.env.REACT_APP_DB_PASSWORD || '4mf1iwhcplQLEGkRTBOv',
  options: {
    encrypt: true,
    trustServerCertificate: true,
    enableArithAbort: true,
  }
};

export const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

// CDR Table structure (adjust based on your actual DataMart schema)
export const CDR_TABLE_SCHEMA = {
  tableName: 'CDR_Records', // Adjust to your actual table name
  columns: {
    id: 'ID',
    callerNumber: 'CallerNumber',
    receiverNumber: 'ReceiverNumber',
    callDuration: 'CallDuration',
    callType: 'CallType',
    timestamp: 'CallTimestamp',
    location: 'Location',
    cost: 'CallCost',
    status: 'CallStatus',
    userId: 'UserID',
    deviceId: 'DeviceID'
  }
};
