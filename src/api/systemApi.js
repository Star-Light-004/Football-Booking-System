import axiosClient from './axiosClient';

export const getSystemSettingsApi = async () => {
    const res = await axiosClient.get('/system/settings/');
    return res.data;
};

export const updateSystemSettingsApi = async (data) => {
    const res = await axiosClient.put('/system/settings/update/', data);
    return res.data;
};

export const getAuditLogsApi = async (params = {}) => {
    const res = await axiosClient.get('/system/audit-logs/', { params });
    return res.data;
};
