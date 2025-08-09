export interface ReportSchema {
  account_status: {
    title: string;
    status: string;
  };
  user_log: {
    title: string;
    columns: string[];
  };
  call_details_and_locations: {
    title: string;
    searched_msisdn: {
      title: string;
      columns: string[];
    };
    other_party_msisdn: {
      title: string;
      columns: string[];
    };
  };
  top_10_contacts_calls: {
    title: string;
    columns: string[];
  };
  top_10_contacts_sms: {
    title: string;
    columns: string[];
  };
  customer_details: {
    title: string;
    columns: string[];
  };
}

export const defaultReportSchema: ReportSchema = {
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
      ]
    },
    other_party_msisdn: {
      title: "For Other Party MSISDN رقم الطرف الثاني",
      columns: [
        "MSISDN رقم الهاتف",
        "Full Name / ID Number اسم المستخدم / رقم الوثيقة",
        "Area الموقع",
        "IMEI الرقم التسلسلي"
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
    ]
  },
  top_10_contacts_sms: {
    title: "Top 10 Contacts - SMS",
    columns: [
      "Number رقم الهاتف",
      "Name اسم المستخدم",
      "OID_CRN رقم الوثيقة",
      "Count العدد"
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
    ]
  }
};
