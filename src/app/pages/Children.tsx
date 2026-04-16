import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChildrenTable } from '../components/children/ChildrenTable';
import { AddChildModal } from '../components/children/AddChildModal';
import apiClient from '../utils/api';

// TypeScript interfaces for API response
// Using 'any' for flexibility since API might return different field names
interface ApiChild {
  child_id: string;
  child_name: string;
  age: string;
  date_of_birth: string;
  status: string;
  important_note: string;
  parents?: any[] | null;
  grade?: string;
  guardian_name?: string;
  guardian_phone?: string;
  guardian_email?: string;
  guardianName?: string; // camelCase variant
  guardianPhone?: string; // camelCase variant
  guardianEmail?: string; // camelCase variant
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  profile_image?: string;
  student_id?: string;
  services?: string[] | string | null;
  active_services?: string[] | string | null;
  days_remaining?: number;
  days_status?: string;
  [key: string]: any; // Allow additional fields
}

interface ApiChildrenResponse {
  success: boolean;
  total: number;
  data: ApiChild[];
  message?: string;
}

interface TransformedChild {
  id: string;
  child_id: string;
  student_id?: string;
  name: string;
  initials: string;
  color: string;
  parent: string;
  phone: string | null;
  services: string[];
  daysRemaining: number;
  daysStatus: string;
  status: string;
  age: string;
  grade?: string;
  date_of_birth?: string;
  important_note?: string;
  profileImage?: string | null;
}

export function Children() {
  const navigate = useNavigate();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [childrenList, setChildrenList] = useState<TransformedChild[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch children from API
  const fetchChildren = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Check if token exists (apiClient will automatically add it to headers)
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // Fetch children from API
      // API endpoint: GET /api/admin/children
      // Authorization: Bearer token (automatically added by apiClient)
      // 
      // IMPORTANT: The current API endpoint does not return guardian_name or guardian_phone.
      // To display guardian information, the backend API needs to be updated to include these fields.
      // 
      // Options:
      // 1. Update the backend to include guardian fields in the /admin/children response
      // 2. Use a different endpoint that returns full child details
      // 3. Make individual API calls for each child (not recommended for performance)
      //
      // For now, we'll try to fetch with a query parameter to include all fields
      let response;
      try {
        // Try fetching with include parameter (if supported by backend)
        response = await apiClient.get<ApiChildrenResponse>('/admin/children?include=guardian');
      } catch (err) {
        // If that fails, try without parameter
        response = await apiClient.get<ApiChildrenResponse>('/admin/children');
      }

      // Debug: Log the actual API response to see what fields are available
      console.log('API Response:', response.data);
      if (response.data.data && response.data.data.length > 0) {
        console.log('First child data:', response.data.data[0]);
        console.log('Available fields:', Object.keys(response.data.data[0]));
      }

      // Validate response structure
      if (response.data.success === true && Array.isArray(response.data.data)) {
        // Transform API data to match the expected format for ChildrenTable
        const transformedChildren: TransformedChild[] = response.data.data.map((child: any) => {
          // Generate initials from child_name
          const getInitials = (name: string): string => {
            if (!name || name.trim().length === 0) return 'NA';
            const parts = name.trim().split(' ');
            if (parts.length === 1) {
              return parts[0].substring(0, 2).toUpperCase();
            }
            return parts
              .map(part => part[0])
              .join('')
              .toUpperCase()
              .substring(0, 2);
          };

          // Get parent name from parents array or guardian_name
          // Check multiple possible field names and handle empty strings
          const getParentName = (): string => {
            // First check if parents array has data
            if (child.parents && Array.isArray(child.parents) && child.parents.length > 0) {
              const firstParent = child.parents[0];
              if (firstParent?.name && firstParent.name.trim()) {
                return firstParent.name.trim();
              }
              if (firstParent?.user_name && firstParent.user_name.trim()) {
                return firstParent.user_name.trim();
              }
            }
            
            // Fallback to guardian_name (check multiple possible field names)
            if (child.guardian_name && child.guardian_name.trim()) {
              return child.guardian_name.trim();
            }
            if (child.guardianName && child.guardianName.trim()) {
              return child.guardianName.trim();
            }
            
            return 'N/A';
          };

          // Get parent phone from parents array or guardian_phone
          // Check multiple possible field names and handle empty strings/null
          const getParentPhone = (): string | null => {
            // First check if parents array has data
            if (child.parents && Array.isArray(child.parents) && child.parents.length > 0) {
              const firstParent = child.parents[0];
              if (firstParent?.phone && firstParent.phone.trim()) {
                return firstParent.phone.trim();
              }
              if (firstParent?.guardian_phone && firstParent.guardian_phone.trim()) {
                return firstParent.guardian_phone.trim();
              }
            }
            
            // Fallback to guardian_phone (check multiple possible field names)
            if (child.guardian_phone && child.guardian_phone.trim()) {
              return child.guardian_phone.trim();
            }
            if (child.guardianPhone && child.guardianPhone.trim()) {
              return child.guardianPhone.trim();
            }
            
            return null;
          };

          // Get services - check multiple possible field names
          // Handles both string arrays and object arrays (e.g., { service_name: "Full Day" })
          const getServices = (): string[] => {
            // Helper function to extract service name from string or object
            const extractServiceName = (s: unknown): string | null => {
              if (!s) return null;
              
              // If it's already a string, return it trimmed
              if (typeof s === 'string') {
                const trimmed = s.trim();
                return trimmed.length > 0 ? trimmed : null;
              }
              
              // If it's an object, try to extract sub_service_name first, then service_name
              if (typeof s === 'object' && s !== null) {
                const serviceObj = s as Record<string, unknown>;
                
                // Priority: sub_service_name > service_name > name > service_id
                const subServiceName = 
                  (typeof serviceObj.sub_service_name === 'string' && serviceObj.sub_service_name.trim()) ||
                  (typeof serviceObj.subServiceName === 'string' && serviceObj.subServiceName.trim());
                
                if (subServiceName) {
                  return subServiceName;
                }
                
                const serviceName = 
                  (typeof serviceObj.service_name === 'string' && serviceObj.service_name.trim()) ||
                  (typeof serviceObj.name === 'string' && serviceObj.name.trim()) ||
                  (typeof serviceObj.service_id === 'string' && serviceObj.service_id.trim());
                
                return serviceName || null;
              }
              
              return null;
            };

            // Check for services array
            if (Array.isArray(child.services) && child.services.length > 0) {
              return child.services
                .map(extractServiceName)
                .filter((name): name is string => name !== null);
            }
            
            // Check for active_services
            if (Array.isArray(child.active_services) && child.active_services.length > 0) {
              return child.active_services
                .map(extractServiceName)
                .filter((name): name is string => name !== null);
            }
            
            // Check if services is a string that needs to be parsed
            if (typeof child.services === 'string' && child.services.trim()) {
              try {
                const parsed = JSON.parse(child.services);
                if (Array.isArray(parsed)) {
                  return parsed
                    .map(extractServiceName)
                    .filter((name): name is string => name !== null);
                }
              } catch (e) {
                // If not JSON, treat as comma-separated
                return child.services
                  .split(',')
                  .map((s: string) => s.trim())
                  .filter((s: string) => s.length > 0);
              }
            }
            
            return [];
          };

          // Generate a color based on child_id for consistent coloring
          const colors = ['indigo', 'purple', 'pink', 'orange', 'blue', 'green', 'red', 'yellow'];
          const childIdNum = parseInt(child.child_id) || 0;
          const colorIndex = childIdNum % colors.length;
          const color = colors[colorIndex] || 'indigo';

          return {
            id: child.student_id || `#ST-${child.child_id}`,
            child_id: child.child_id,
            student_id: child.student_id,
            name: child.child_name || child.name || '',
            initials: getInitials(child.child_name || child.name || ''),
            color: color,
            parent: getParentName(),
            phone: getParentPhone(),
            services: getServices(),
            daysRemaining: child.days_remaining || child.daysRemaining || 0,
            daysStatus: child.days_status || child.daysStatus || 'none',
            status: child.status || 'active',
            age: child.age || '',
            grade: child.grade,
            date_of_birth: child.date_of_birth || child.dateOfBirth,
            important_note: child.important_note || child.importantNote,
            profileImage: child.profile_image || child.profileImage || null
          };
        });

        setChildrenList(transformedChildren);
      } else {
        // Invalid response structure
        throw new Error('Invalid response format from server.');
      }
    } catch (err: any) {
      console.error('Error fetching children:', err);
      
      // Handle different error scenarios
      if (err.response?.status === 401) {
        // 401 errors are automatically handled by apiClient interceptor
        // But we can still set a user-friendly message
        setError('Authentication failed. Please log in again.');
      } else if (err.response?.status === 403) {
        setError('You do not have permission to view children.');
      } else if (err.response?.status >= 500) {
        setError('Server error. Please try again later.');
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Failed to load children. Please try again.');
      }
      
      // Set empty array on error to prevent UI issues
      setChildrenList([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch children on component mount
  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  const handleChildClick = (child: TransformedChild) => {
    navigate(`/children/${child.id}`, { state: { child } });
  };

  // Refresh children list after adding a new child
  const handleChildAdded = useCallback(() => {
    // Refresh the children list from API
    fetchChildren();
  }, [fetchChildren]);

  return (
    <>
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-[1600px] mx-auto flex flex-col gap-6">
            {/* Page Title */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl tracking-tight text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                  All Children
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Manage student records, active services, and enrollment status.
                </p>
              </div>
              
              <div className="flex gap-3">
                <button className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 dark:bg-[#1e293b] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 transition-all shadow-sm" style={{ fontWeight: 500 }}>
                  <span className="material-symbols-outlined text-[18px]">download</span>
                  Export
                </button>
                
                <button className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-[#137fec] rounded-lg hover:bg-[#0f6bd0] transition-all shadow-md shadow-[#137fec]/20 active:translate-y-0.5" style={{ fontWeight: 500 }} onClick={() => setIsAddModalOpen(true)}>
                  <span className="material-symbols-outlined text-[18px]">add</span>
                  Add Child
                </button>
              </div>
            </div>
            
            {/* Loading State */}
            {isLoading && (
              <div className="flex items-center justify-center py-12">
                <div className="flex flex-col items-center gap-3">
                  <span className="material-symbols-outlined animate-spin text-[32px] text-slate-400">sync</span>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Loading children...</p>
                </div>
              </div>
            )}

            {/* Error State */}
            {error && !isLoading && (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
                <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">error</span>
                <div className="flex-1">
                  <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                    {error}
                  </p>
                  <button
                    onClick={fetchChildren}
                    className="mt-2 text-xs text-red-600 dark:text-red-400 hover:underline"
                  >
                    Try again
                  </button>
                </div>
              </div>
            )}

            {/* Main Content Card */}
            {!isLoading && !error && (
              <ChildrenTable 
                onChildClick={handleChildClick} 
                children={childrenList}
                onRefresh={fetchChildren}
              />
            )}
            
            {/* Footer */}
            <div className="text-center text-xs text-slate-400 pb-4">
              My Childcare Wallet Admin Panel © 2024. All rights reserved.
            </div>
          </div>
        </div>
      
      {/* Add Child Modal */}
      <AddChildModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleChildAdded}
      />
    </>
  );
}