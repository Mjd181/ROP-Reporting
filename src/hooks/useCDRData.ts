import { useMutation, useQuery, useQueryClient } from 'react-query';
import { analyticsAPI, cdrAPI, reportsAPI } from '../services/api';

// CDR Records Hooks
export const useCDRRecords = (params: {
  page?: number;
  limit?: number;
  search?: string;
  callType?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}) => {
  return useQuery(
    ['cdr-records', params],
    () => cdrAPI.getRecords(params),
    {
      keepPreviousData: true,
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );
};

export const useCDRRecord = (id: string) => {
  return useQuery(
    ['cdr-record', id],
    () => cdrAPI.getRecordById(id),
    {
      enabled: !!id,
    }
  );
};

export const useCreateCDRRecord = () => {
  const queryClient = useQueryClient();
  
  return useMutation(
    (record: any) => cdrAPI.createRecord(record),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('cdr-records');
      },
    }
  );
};

export const useUpdateCDRRecord = () => {
  const queryClient = useQueryClient();
  
  return useMutation(
    ({ id, record }: { id: string; record: any }) => cdrAPI.updateRecord(id, record),
    {
      onSuccess: (_data: any, variables: { id: string; record: any }) => {
        queryClient.invalidateQueries('cdr-records');
        queryClient.invalidateQueries(['cdr-record', variables.id]);
      },
    }
  );
};

export const useDeleteCDRRecord = () => {
  const queryClient = useQueryClient();
  
  return useMutation(
    (id: string) => cdrAPI.deleteRecord(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('cdr-records');
      },
    }
  );
};

export const useExportCDRRecords = () => {
  return useMutation(
    (params: { format: 'csv' | 'excel' | 'pdf'; filters?: any }) => 
      cdrAPI.exportRecords(params),
    {
      onSuccess: (data: any, variables: { format: 'csv' | 'excel' | 'pdf'; filters?: any }) => {
        // Create download link
        const url = window.URL.createObjectURL(new Blob([data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `cdr-records.${variables.format}`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      },
    }
  );
};

// Analytics Hooks
export const useDashboardMetrics = (dateRange?: { start: string; end: string }) => {
  return useQuery(
    ['dashboard-metrics', dateRange],
    () => analyticsAPI.getDashboardMetrics(dateRange),
    {
      staleTime: 2 * 60 * 1000, // 2 minutes
    }
  );
};

export const useCallVolumeTrends = (period: '7d' | '30d' | '90d') => {
  return useQuery(
    ['call-volume-trends', period],
    () => analyticsAPI.getCallVolumeTrends(period),
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );
};

export const useCallTypeDistribution = () => {
  return useQuery(
    ['call-type-distribution'],
    () => analyticsAPI.getCallTypeDistribution(),
    {
      staleTime: 10 * 60 * 1000, // 10 minutes
    }
  );
};

export const useTopNumbers = (limit: number = 10) => {
  return useQuery(
    ['top-numbers', limit],
    () => analyticsAPI.getTopNumbers(limit),
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );
};

export const useRevenueAnalytics = (period: '7d' | '30d' | '90d') => {
  return useQuery(
    ['revenue-analytics', period],
    () => analyticsAPI.getRevenueAnalytics(period),
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );
};

// Reports Hooks
export const useReports = (params?: {
  type?: string;
  status?: string;
  search?: string;
}) => {
  return useQuery(
    ['reports', params],
    () => reportsAPI.getReports(params),
    {
      staleTime: 2 * 60 * 1000, // 2 minutes
    }
  );
};

export const useGenerateReport = () => {
  const queryClient = useQueryClient();
  
  return useMutation(
    (reportConfig: {
      type: string;
      dateRange: { start: string; end: string };
      format: 'pdf' | 'csv' | 'excel';
      filters?: any;
    }) => reportsAPI.generateReport(reportConfig),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('reports');
      },
    }
  );
};

export const useDownloadReport = () => {
  return useMutation(
    (reportId: string) => {
      console.log('Downloading report:', reportId);
      return reportsAPI.downloadReport(reportId);
    },
    {
      onSuccess: (data: any, reportId: string) => {
        console.log('Download successful for report:', reportId, 'Data:', data);
        // Create download link
        const url = window.URL.createObjectURL(new Blob([data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `report-${reportId}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      },
      onError: (error: any, reportId: string) => {
        console.error('Download failed for report:', reportId, 'Error:', error);
      },
    }
  );
};

export const useDeleteReport = () => {
  const queryClient = useQueryClient();
  
  return useMutation(
    (reportId: string) => reportsAPI.deleteReport(reportId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('reports');
      },
    }
  );
};
