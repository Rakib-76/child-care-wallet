import apiClient from '../utils/api';

/**
 * TypeScript interfaces for Services API response
 */
export interface ApiSubService {
  id?: string | number;
  name: string;
  rate: string | number;
  service_id?: string | number;
  [key: string]: any; // Allow additional fields
}

export interface ApiService {
  id: string | number;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  rate?: string | number; // Fallback field
  daily_rate?: string | number; // Primary field from API
  enabled?: boolean | string | number; // Can be boolean, "1"/"0", or 1/0
  status?: string | boolean | number; // Can be boolean, "1"/"0", or 1/0
  hasSubServices?: boolean;
  has_sub_services?: boolean; // Alternative field name from API
  sub_service_count?: string | number;
  subServices?: ApiSubService[];
  [key: string]: any; // Allow additional fields from API
}

export interface ApiServicesResponse {
  success?: boolean;
  data?: ApiService[];
  services?: ApiService[];
  message?: string;
  [key: string]: any; // Allow additional response fields
}

/**
 * Fetches the list of services from the API
 * 
 * @returns Promise<ApiService[]> - Array of services
 * @throws Error if the request fails or token is invalid
 * 
 * @example
 * ```typescript
 * try {
 *   const services = await fetchServicesList();
 *   console.log('Services:', services);
 * } catch (error) {
 *   console.error('Failed to fetch services:', error);
 * }
 * ```
 */
export async function fetchServicesList(): Promise<ApiService[]> {
  try {
    // Check if token exists before making request
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Authentication required. Please log in again.');
    }

    // Make POST request to services list endpoint with api_token in body
    // The apiClient automatically adds Authorization header, but API also needs api_token in body
    const response = await apiClient.post<ApiServicesResponse>('/admin/services/list', {
      api_token: token
    });

    // Handle different response formats
    let servicesData: ApiService[] = [];

    if (Array.isArray(response.data)) {
      // Response is directly an array
      servicesData = response.data;
    } else if (response.data?.success === true && Array.isArray(response.data.data)) {
      // Response format: { success: true, data: [...] }
      servicesData = response.data.data;
    } else if (Array.isArray(response.data?.data)) {
      // Response format: { data: [...] }
      servicesData = response.data.data;
    } else if (Array.isArray(response.data?.services)) {
      // Response format: { services: [...] }
      servicesData = response.data.services;
    } else {
      throw new Error('Invalid response format from server.');
    }

    return servicesData;
  } catch (error: any) {
    // Re-throw with more context
    if (error.response?.status === 401) {
      throw new Error('Authentication failed. Please log in again.');
    } else if (error.response?.status === 403) {
      throw new Error('You do not have permission to view services.');
    } else if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.');
    } else if (error.message) {
      throw error;
    } else {
      throw new Error('Failed to fetch services. Please try again.');
    }
  }
}

export interface AddServiceRequest {
  name: string;
  description: string;
  daily_rate: number; // Backend expects "daily_rate" not "rate"
}

export interface AddServiceResponse {
  success?: boolean;
  data?: ApiService;
  service?: ApiService;
  message?: string;
  [key: string]: any; // Allow additional response fields
}

/**
 * Adds a new service via the API
 * 
 * @param requestData - Service data to add (name, description, rate)
 * @returns Promise<ApiService> - The created service
 * @throws Error if the request fails or token is invalid
 * 
 * @example
 * ```typescript
 * try {
 *   const newService = await addService({
 *     name: 'Cafeteria',
 *     description: 'Food service',
 *     rate: 50
 *   });
 *   console.log('Service added:', newService);
 * } catch (error) {
 *   console.error('Failed to add service:', error);
 * }
 * ```
 */
export async function addService(requestData: AddServiceRequest): Promise<ApiService> {
  try {
    // Check if token exists before making request
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Authentication required. Please log in again.');
    }

    // Make POST request to add service endpoint
    // The apiClient automatically adds Authorization header with Bearer token
    const response = await apiClient.post<AddServiceResponse>('/admin/services/add', requestData);

    // Handle different response formats (same defensive pattern as fetchServicesList)
    let apiService: ApiService | undefined;

    if (response.data?.success === true && response.data.data) {
      // Response format: { success: true, data: {...} }
      apiService = response.data.data;
    } else if (response.data?.data) {
      // Response format: { data: {...} }
      apiService = response.data.data;
    } else if (response.data?.service) {
      // Response format: { service: {...} }
      apiService = response.data.service;
    } else if (response.data && typeof response.data === 'object' && 'id' in response.data) {
      // Response format: { id: ..., name: ..., ... } (direct service object)
      apiService = response.data as ApiService;
    } else {
      throw new Error('Invalid response format from server.');
    }

    if (!apiService) {
      throw new Error('Invalid response format from server.');
    }

    return apiService;
  } catch (error: any) {
    // Re-throw with more context (same pattern as fetchServicesList)
    if (error.response?.status === 401) {
      throw new Error('Authentication failed. Please log in again.');
    } else if (error.response?.status === 403) {
      throw new Error('You do not have permission to add services.');
    } else if (error.response?.status === 422) {
      // 422 Unprocessable Entity - validation errors
      const errorData = error.response?.data;
      if (errorData?.message) {
        throw new Error(errorData.message);
      } else if (errorData?.errors && typeof errorData.errors === 'object') {
        // Handle Laravel-style validation errors
        const errorMessages = Object.values(errorData.errors).flat();
        throw new Error(errorMessages.join(', ') || 'Validation failed. Please check your input.');
      } else if (errorData?.error) {
        throw new Error(errorData.error);
      } else {
        throw new Error('Validation failed. Please check your input and try again.');
      }
    } else if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.');
    } else if (error.message) {
      throw error;
    } else {
      throw new Error('Failed to add service. Please try again.');
    }
  }
}

export interface ToggleServiceRequest {
  api_token: string;
  service_id: number;
  status: boolean;
}

export interface ToggleServiceResponse {
  success?: boolean;
  message?: string;
  [key: string]: any;
}

/**
 * Toggles the status of a service (enabled/disabled)
 * 
 * @param serviceId - The ID of the service to toggle
 * @param status - The new status (true = enabled/1, false = disabled/0)
 * @returns Promise<void> - Resolves on success
 * @throws Error if the request fails or token is invalid
 */
export async function toggleServiceStatus(serviceId: number, status: boolean): Promise<void> {
  try {
    // Check if token exists before making request
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Authentication required. Please log in again.');
    }

    // Prepare request body exactly as API expects
    const requestBody: ToggleServiceRequest = {
      api_token: token,
      service_id: serviceId,
      status: status,
    };

    // Make POST request to toggle service endpoint
    // The apiClient automatically adds Authorization header with Bearer token
    const response = await apiClient.post<ToggleServiceResponse>('/admin/services/toggle', requestBody);

    // Verify success response
    if (response.data?.success !== true) {
      throw new Error(response.data?.message || 'Failed to toggle service status.');
    }
  } catch (error: any) {
    // Re-throw with more context
    if (error.response?.status === 401) {
      throw new Error('Authentication failed. Please log in again.');
    } else if (error.response?.status === 403) {
      throw new Error('You do not have permission to toggle service status.');
    } else if (error.response?.status === 422) {
      // 422 Unprocessable Entity - validation errors
      const errorData = error.response?.data;
      if (errorData?.message) {
        throw new Error(errorData.message);
      } else if (errorData?.errors && typeof errorData.errors === 'object') {
        const errorMessages = Object.values(errorData.errors).flat();
        throw new Error(errorMessages.join(', ') || 'Validation failed. Please check your input.');
      } else {
        throw new Error('Validation failed. Please check your input and try again.');
      }
    } else if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.');
    } else if (error.message) {
      throw error;
    } else {
      throw new Error('Failed to toggle service status. Please try again.');
    }
  }
}

export interface UpdateServiceRequest {
  service_id: number;
  name: string;
  description: string;
  daily_rate: number;
}

export interface UpdateServiceResponse {
  success?: boolean;
  message?: string;
  data?: ApiService;
  [key: string]: any;
}

/**
 * Updates a service via the API
 * 
 * @param serviceId - The ID of the service to update
 * @param requestData - Service data to update (name, description, daily_rate)
 * @returns Promise<void> - No specific data returned on success, just confirmation
 * @throws Error if the request fails or token is invalid
 * 
 * @example
 * ```typescript
 * try {
 *   await updateService(2, {
 *     name: 'Lunch Service Updated',
 *     description: 'Updated daily lunch plan',
 *     daily_rate: 5.00
 *   });
 *   console.log('Service updated successfully');
 * } catch (error) {
 *   console.error('Failed to update service:', error);
 * }
 * ```
 */
export async function updateService(serviceId: number, requestData: Omit<UpdateServiceRequest, 'service_id'>): Promise<void> {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Authentication required. Please log in again.');
    }

    const requestBody: UpdateServiceRequest = {
      service_id: serviceId,
      name: requestData.name.trim(),
      description: requestData.description.trim() || '',
      daily_rate: requestData.daily_rate,
    };

    const response = await apiClient.post<UpdateServiceResponse>('/admin/services/edit', requestBody);

    if (response.data?.success !== true && !response.data?.message?.toLowerCase().includes('success')) {
      throw new Error(response.data?.message || 'Failed to update service.');
    }
  } catch (error: any) {
    if (error.response?.status === 401) {
      throw new Error('Authentication failed. Please log in again.');
    } else if (error.response?.status === 403) {
      throw new Error('You do not have permission to update services.');
    } else if (error.response?.status === 422) {
      const errorData = error.response?.data;
      if (errorData?.message) {
        throw new Error(errorData.message);
      } else if (errorData?.errors && typeof errorData.errors === 'object') {
        const errorMessages = Object.values(errorData.errors).flat();
        throw new Error(errorMessages.join(', ') || 'Validation failed. Please check your input.');
      } else {
        throw new Error('Validation failed. Please check your input and try again.');
      }
    } else if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.');
    } else if (error.message) {
      throw error;
    } else {
      throw new Error('Failed to update service. Please try again.');
    }
  }
}

export interface DeleteServiceRequest {
  service_id: number;
}

export interface DeleteServiceResponse {
  success?: boolean;
  message?: string;
  [key: string]: any;
}

/**
 * Deletes a service via the API
 * 
 * @param serviceId - The ID of the service to delete
 * @returns Promise<void> - No specific data returned on success, just confirmation
 * @throws Error if the request fails or token is invalid
 * 
 * @example
 * ```typescript
 * try {
 *   await deleteService(2);
 *   console.log('Service deleted successfully');
 * } catch (error) {
 *   console.error('Failed to delete service:', error);
 * }
 * ```
 */
export async function deleteService(serviceId: number): Promise<void> {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Authentication required. Please log in again.');
    }

    const requestBody: DeleteServiceRequest = {
      service_id: serviceId,
    };

    const response = await apiClient.post<DeleteServiceResponse>('/admin/services/delete', requestBody);

    if (response.data?.success !== true && !response.data?.message?.toLowerCase().includes('success') && !response.data?.message?.toLowerCase().includes('delete')) {
      throw new Error(response.data?.message || 'Failed to delete service.');
    }
  } catch (error: any) {
    if (error.response?.status === 401) {
      throw new Error('Authentication failed. Please log in again.');
    } else if (error.response?.status === 403) {
      throw new Error('You do not have permission to delete services.');
    } else if (error.response?.status === 404) {
      throw new Error('Service not found.');
    } else if (error.response?.status === 422) {
      const errorData = error.response?.data;
      if (errorData?.message) {
        throw new Error(errorData.message);
      } else if (errorData?.errors && typeof errorData.errors === 'object') {
        const errorMessages = Object.values(errorData.errors).flat();
        throw new Error(errorMessages.join(', ') || 'Validation failed. Please check your input.');
      } else {
        throw new Error('Validation failed. Please check your input and try again.');
      }
    } else if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.');
    } else if (error.message) {
      throw error;
    } else {
      throw new Error('Failed to delete service. Please try again.');
    }
  }
}

export interface SubServicesListResponse {
  success?: boolean;
  data?: ApiSubService[];
  sub_services?: ApiSubService[];
  [key: string]: any;
}

/**
 * Fetches the list of sub-services for a specific service from the API
 * 
 * @param serviceId - The ID of the parent service
 * @returns Promise<ApiSubService[]> - Array of sub-services
 * @throws Error if the request fails or token is invalid
 * 
 * @example
 * ```typescript
 * try {
 *   const subServices = await fetchSubServicesList(10);
 *   console.log('Sub-services:', subServices);
 * } catch (error) {
 *   console.error('Failed to fetch sub-services:', error);
 * }
 * ```
 */
export async function fetchSubServicesList(serviceId: number): Promise<ApiSubService[]> {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Authentication required. Please log in again.');
    }

    // Make GET request with query parameter
    const response = await apiClient.get<SubServicesListResponse>(`/admin/sub-services/list?service_id=${serviceId}`);

    // Handle different response formats
    let subServicesData: ApiSubService[] = [];

    if (Array.isArray(response.data)) {
      // Response is directly an array
      subServicesData = response.data;
    } else if (response.data?.success === true && Array.isArray(response.data.data)) {
      // Response format: { success: true, data: [...] }
      subServicesData = response.data.data;
    } else if (Array.isArray(response.data?.data)) {
      // Response format: { data: [...] }
      subServicesData = response.data.data;
    } else if (Array.isArray(response.data?.sub_services)) {
      // Response format: { sub_services: [...] }
      subServicesData = response.data.sub_services;
    } else {
      // If no sub-services found, return empty array (not an error)
      subServicesData = [];
    }

    return subServicesData;
  } catch (error: any) {
    if (error.response?.status === 401) {
      throw new Error('Authentication failed. Please log in again.');
    } else if (error.response?.status === 403) {
      throw new Error('You do not have permission to view sub-services.');
    } else if (error.response?.status === 404) {
      // Service not found - return empty array instead of throwing
      return [];
    } else if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.');
    } else if (error.message) {
      throw error;
    } else {
      throw new Error('Failed to fetch sub-services. Please try again.');
    }
  }
}

export interface AddSubServiceRequest {
  service_id: number;
  name: string;
  description: string;
  daily_rate: number;
}

export interface AddSubServiceResponse {
  success?: boolean;
  message?: string;
  data?: ApiSubService;
  sub_service?: ApiSubService;
  [key: string]: any;
}

/**
 * Adds a new sub-service to a service via the API
 * 
 * @param serviceId - The ID of the parent service
 * @param requestData - Sub-service data to add (name, description, daily_rate)
 * @returns Promise<ApiSubService> - The created sub-service
 * @throws Error if the request fails or token is invalid
 * 
 * @example
 * ```typescript
 * try {
 *   const newSubService = await addSubService(2, {
 *     name: 'Morning Bus',
 *     description: 'Morning school transport',
 *     daily_rate: 2.00
 *   });
 *   console.log('Sub-service added:', newSubService);
 * } catch (error) {
 *   console.error('Failed to add sub-service:', error);
 * }
 * ```
 */
export async function addSubService(serviceId: number, requestData: Omit<AddSubServiceRequest, 'service_id'>): Promise<ApiSubService> {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Authentication required. Please log in again.');
    }

    const requestBody: AddSubServiceRequest = {
      service_id: serviceId,
      name: requestData.name.trim(),
      description: requestData.description.trim() || '',
      daily_rate: requestData.daily_rate,
    };

    const response = await apiClient.post<AddSubServiceResponse>('/admin/sub-services/add', requestBody);

    // Handle different response formats
    let apiSubService: ApiSubService | undefined;

    if (response.data?.success === true && response.data.data) {
      // Response format: { success: true, data: {...} }
      apiSubService = response.data.data;
    } else if (response.data?.data) {
      // Response format: { data: {...} }
      apiSubService = response.data.data;
    } else if (response.data?.sub_service) {
      // Response format: { sub_service: {...} }
      apiSubService = response.data.sub_service;
    } else if (response.data && typeof response.data === 'object' && 'id' in response.data) {
      // Response format: { id: ..., name: ..., ... } (direct sub-service object)
      apiSubService = response.data as ApiSubService;
    } else {
      // If no data returned but success message, create a basic sub-service object
      // This handles cases where API only returns success message
      apiSubService = {
        id: Date.now(),
        name: requestBody.name,
        rate: requestBody.daily_rate,
        service_id: serviceId,
      };
    }

    if (!apiSubService) {
      throw new Error('Invalid response format from server.');
    }

    return apiSubService;
  } catch (error: any) {
    if (error.response?.status === 401) {
      throw new Error('Authentication failed. Please log in again.');
    } else if (error.response?.status === 403) {
      throw new Error('You do not have permission to add sub-services.');
    } else if (error.response?.status === 422) {
      const errorData = error.response?.data;
      if (errorData?.message) {
        throw new Error(errorData.message);
      } else if (errorData?.errors && typeof errorData.errors === 'object') {
        const errorMessages = Object.values(errorData.errors).flat();
        throw new Error(errorMessages.join(', ') || 'Validation failed. Please check your input.');
      } else {
        throw new Error('Validation failed. Please check your input and try again.');
      }
    } else if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.');
    } else if (error.message) {
      throw error;
    } else {
      throw new Error('Failed to add sub-service. Please try again.');
    }
  }
}

export interface DeleteSubServiceRequest {
  sub_service_id: number;
}

export interface DeleteSubServiceResponse {
  success?: boolean;
  message?: string;
  [key: string]: any;
}

/**
 * Deletes a sub-service via the API
 * 
 * @param subServiceId - The ID of the sub-service to delete
 * @returns Promise<void> - No specific data returned on success
 * @throws Error if the request fails or token is invalid
 * 
 * @example
 * ```typescript
 * try {
 *   await deleteSubService(5);
 *   console.log('Sub-service deleted successfully');
 * } catch (error) {
 *   console.error('Failed to delete sub-service:', error);
 * }
 * ```
 */
export async function deleteSubService(subServiceId: number): Promise<void> {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Authentication required. Please log in again.');
    }

    const requestBody: DeleteSubServiceRequest = {
      sub_service_id: subServiceId,
    };

    const response = await apiClient.post<DeleteSubServiceResponse>('/admin/sub-services/delete', requestBody);

    if (response.data?.success !== true && !response.data?.message?.toLowerCase().includes('success')) {
      throw new Error(response.data?.message || 'Failed to delete sub-service.');
    }
  } catch (error: any) {
    if (error.response?.status === 401) {
      throw new Error('Authentication failed. Please log in again.');
    } else if (error.response?.status === 403) {
      throw new Error('You do not have permission to delete sub-services.');
    } else if (error.response?.status === 404) {
      throw new Error('Sub-service not found.');
    } else if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.');
    } else if (error.message) {
      throw error;
    } else {
      throw new Error('Failed to delete sub-service. Please try again.');
    }
  }
}

export interface UpdateSubServiceRequest {
  sub_service_id: number;
  name: string;
  description: string;
  daily_rate: number;
  status: boolean;
}

export interface UpdateSubServiceResponse {
  success?: boolean;
  message?: string;
  [key: string]: any;
}

/**
 * Updates a sub-service via the API
 * 
 * @param requestData - Sub-service data to update (sub_service_id, name, description, daily_rate, status)
 * @returns Promise<void> - No specific data returned on success
 * @throws Error if the request fails or token is invalid
 * 
 * @example
 * ```typescript
 * try {
 *   await updateSubService({
 *     sub_service_id: 1,
 *     name: 'Morning Bus Updated',
 *     description: 'Updated description',
 *     daily_rate: 2.50,
 *     status: true
 *   });
 *   console.log('Sub-service updated successfully');
 * } catch (error) {
 *   console.error('Failed to update sub-service:', error);
 * }
 * ```
 */
export async function updateSubService(requestData: UpdateSubServiceRequest): Promise<void> {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('Authentication required. Please log in again.');
    }

    const response = await apiClient.post<UpdateSubServiceResponse>('/admin/sub-services/update', requestData);

    if (response.data?.success !== true && !response.data?.message?.toLowerCase().includes('success') && !response.data?.message?.toLowerCase().includes('update')) {
      throw new Error(response.data?.message || 'Failed to update sub-service.');
    }
  } catch (error: any) {
    if (error.response?.status === 401) {
      throw new Error('Authentication failed. Please log in again.');
    } else if (error.response?.status === 403) {
      throw new Error('You do not have permission to update sub-services.');
    } else if (error.response?.status === 404) {
      throw new Error('Sub-service not found.');
    } else if (error.response?.status === 422) {
      const errorData = error.response?.data;
      if (errorData?.message) {
        throw new Error(errorData.message);
      } else if (errorData?.errors && typeof errorData.errors === 'object') {
        const errorMessages = Object.values(errorData.errors).flat();
        throw new Error(errorMessages.join(', ') || 'Validation failed. Please check your input.');
      } else {
        throw new Error('Validation failed. Please check your input and try again.');
      }
    } else if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.');
    } else if (error.message) {
      throw error;
    } else {
      throw new Error('Failed to update sub-service. Please try again.');
    }
  }
}
