import axiosClient from './axiosClient';

export const getSystemSettingsApi = async () => {
    const res = await axiosClient.get('/system/settings/');
    return res.data;
};

export const updateSystemSettingsApi = async (settings) => {
    const res = await axiosClient.put('/system/settings/', { settings });
    return res.data;
};

export const resetSystemSettingsApi = async () => {
    const res = await axiosClient.post('/system/settings/reset/');
    return res.data;
};

export const getAuditLogsApi = async (params = {}) => {
    const res = await axiosClient.get('/system/logs/', { params });
    return res.data;
};

export const cleanupAuditLogsApi = async (days = 90) => {
    const res = await axiosClient.post('/system/logs/cleanup/', { days });
    return res.data;
};
