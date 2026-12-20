import axios from 'axios';
import { useEffect, useState } from 'react';
import { tr } from './i18n.jsx';

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api`
});
api.interceptors.request.use((c) => {
  const t = localStorage.getItem('token'); // only the login token lives in the browser; all business data is in MongoDB
  if (t) c.headers.Authorization = 'Bearer ' + t;
  return c;
});
api.interceptors.response.use((r) => r, (e) => {
  if (e.response?.status === 401 && !location.pathname.startsWith('/login')) { localStorage.removeItem('token'); location.href = '/login'; }
  return Promise.reject(e);
});
export const errMsg = (e) => tr(e.response?.data?.message || e.message);

export function useApi(url, params, onError) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [n, setN] = useState(0);
  const key = JSON.stringify(params || {});
  useEffect(() => {
    let off = false;
    setLoading(true);
    api.get(url, { params }).then((r) => !off && setData(r.data)).catch((e) => !off && onError?.(errMsg(e))).finally(() => !off && setLoading(false));
    return () => { off = true; };
  }, [url, key, n]);
  return { data, loading, reload: () => setN((x) => x + 1) };
}
export default api;
