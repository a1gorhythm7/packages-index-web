import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000/api',
});

export const getEntities = async (type?: string, query?: string) => {
  const params = new URLSearchParams();
  if (type) params.append('type', type);
  if (query) params.append('q', query);
  const res = await api.get(`/entities?${params.toString()}`);
  return res.data;
};

export const getPackages = async (category?: string, pkg?: string, query?: string) => {
  const params = new URLSearchParams();
  if (category) params.append('category', category);
  if (pkg) params.append('package', pkg);
  if (query) params.append('q', query);
  const res = await api.get(`/packages?${params.toString()}`);
  return res.data;
};

export const getHierarchy = async () => {
  const res = await api.get('/hierarchy');
  return res.data;
};

export const getEntityDetail = async (type: string, id: string) => {
  const res = await api.get(`/entities/${type}/${id}`);
  return res.data;
};

export const getPackageDetail = async (category: string, pkg: string, version: string) => {
  const res = await api.get(`/packages/${category}/${pkg}/${version}`);
  return res.data;
};
