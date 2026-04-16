import axios from 'axios';

/**
 * Axios instance for making authenticated API requests.
 * 
 * Features:
 * - Automatically adds Authorization header with Bearer token from localStorage
 * - Handles 401 errors by clearing token and redirecting to home
 * - Base URL: https://childcarewallet.attoexasolutions.net/api
 * 
 * Usage example:
 * ```typescript
 * import apiClient from '../utils/api';
 * 
 * // GET request
 * const response = await apiClient.get('/admin/children');
 * 
 * // POST request
 * const response = await apiClient.post('/admin/child/add', {
 *   name: 'John Doe',
 *   grade: 'Grade 2',
 *   // ... other fields
 * });
 * 
 * // PUT request
 * const response = await apiClient.put('/admin/child/123', { name: 'Updated Name' });
 * 
 * // DELETE request
 * const response = await apiClient.delete('/admin/child/123');
 * ```
 * 
 * Note: For public endpoints (like login), use direct axios instead:
 * ```typescript
 * import axios from 'axios';
 * const response = await axios.post('https://childcarewallet.attoexasolutions.net/api/admin/login', {...});
 * ```
 */
const apiClient = axios.create({
  baseURL: 'https://childcarewallet.attoexasolutions.net/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to automatically add Authorization header
apiClient.interceptors.request.use(
  (config) => {
    // Get token from localStorage
    const token = localStorage.getItem('token');
    
    // If token exists, add it to the Authorization header
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // IMPORTANT: If FormData is being sent, remove Content-Type header
    // Axios will automatically set it to multipart/form-data with the correct boundary
    // This is required for file uploads - Laravel expects multipart/form-data, NOT application/json
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle common errors
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Handle 401 Unauthorized - token expired or invalid
    if (error.response?.status === 401) {
      // Clear token and redirect to home/login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      // Only redirect if we're not already on the home page
      if (window.location.pathname !== '/') {
        window.location.href = '/';
      }
    }
    
    return Promise.reject(error);
  }
);

export default apiClient;

