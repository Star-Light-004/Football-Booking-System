import axios from './axiosClient';
import { BASE_URL } from '../config';

export const getSystemSettings = async () => {
  return await axios.get(`${BASE_URL}/system/settings/`);
};

export const updateSystemSettings = async (settings) => {
  return await axios.put(`${BASE_URL}/system/settings/`, { settings });
};

export const resetSystemSettings = async () => {
  return await axios.post(`${BASE_URL}/system/settings/reset/`);
};

export const getAuditLogs = async (params = {}) => {
  return await axios.get(`${BASE_URL}/system/logs/`, { params });
};

export const cleanupAuditLogs = async (days = 90) => {
  return await axios.post(`${BASE_URL}/system/logs/cleanup/`, { days });
};
