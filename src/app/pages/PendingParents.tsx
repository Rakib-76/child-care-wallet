import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../utils/api';
import Swal from 'sweetalert2';

// TypeScript interfaces for API response
interface ApiParent {
  id: number;
  user_name: string;
  email: string;
  phone: string;
  role: string;
  user_status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  profile_image?: string | null;
}

interface ApiParentsResponse {
  success: boolean;
  data: ApiParent[];
  message?: string;
}

interface ParentRequest {
  id: string;
  userId?: string; // Store user_id separately for API calls
  name: string;
  email: string;
  phone: string;
  address?: string;
  requestedDate: string;
  requestedTime: string;
  status: 'pending' | 'approved' | 'rejected';
  role?: string;
  assignedChildren?: string[]; // Only exists after approval
}

export function PendingParents() {
  const navigate = useNavigate();
  const [selectedTab, setSelectedTab] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedParent, setSelectedParent] = useState<ParentRequest | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedChildren, setSelectedChildren] = useState<string[]>([]);
  
  // API state management
  const [parentRequests, setParentRequests] = useState<ParentRequest[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<{ [key: string]: boolean }>({});

  // Children state for assignment
  interface AvailableChild {
    id: string; // child_id from API
    name: string; // child_name from API
    services: string[]; // services from API
  }
  const [availableChildren, setAvailableChildren] = useState<AvailableChild[]>([]);
  const [isLoadingChildren, setIsLoadingChildren] = useState(false);
  const [childrenError, setChildrenError] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Format date from ISO string to readable format
  const formatDate = (isoString: string): { date: string; time: string } => {
    try {
      const date = new Date(isoString);
      const dateStr = date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });
      const timeStr = date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });
      return { date: dateStr, time: timeStr };
    } catch (e) {
      return { date: 'N/A', time: 'N/A' };
    }
  };

  // Transform API response to UI format
  const transformParentData = (apiParent: any): ParentRequest => {
    const { date, time } = formatDate(apiParent.created_at || apiParent.requested_at || new Date().toISOString());
    return {
      id: apiParent.id?.toString() || apiParent.user_id?.toString() || '',
      userId: apiParent.user_id?.toString(), // Store user_id separately for API calls
      name: apiParent.full_name || apiParent.user_name || 'N/A',
      email: apiParent.email || 'N/A',
      phone: apiParent.phone || 'N/A',
      address: 'N/A', // Not provided in API response
      requestedDate: date,
      requestedTime: time,
      status: apiParent.user_status || apiParent.status || 'pending',
      role: apiParent.role || 'N/A'
    };
  };

  // Fetch pending parents from API
  const fetchPendingParents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // API endpoint: POST /api/admin/parents/pending
      // Authorization: Bearer token (automatically added by apiClient)
      const response = await apiClient.post<ApiParentsResponse>('/admin/parents/pending');

      if (response.data.success === true && Array.isArray(response.data.data)) {
        const transformedParents = response.data.data.map(transformParentData);
        // Update only pending parents, preserve approved/rejected parents
        setParentRequests((prev) => {
          const nonPendingParents = prev.filter(p => p.status !== 'pending');
          return [...nonPendingParents, ...transformedParents];
        });
      } else {
        throw new Error('Invalid response format from server.');
      }
    } catch (err: any) {
      console.error('Error fetching pending parents:', err);
      
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else if (err.response?.status === 403) {
        setError('You do not have permission to view pending parents.');
      } else if (err.response?.status >= 500) {
        setError('Server error. Please try again later.');
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Failed to load pending parents. Please try again.');
      }
      
      setParentRequests([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch approved parents from API
  const fetchApprovedParents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // API endpoint: GET /api/admin/parents/approved_list
      // Authorization: Bearer token (automatically added by apiClient)
      const response = await apiClient.get<any>('/admin/parents/approved_list');

      // Defensive response parsing - handle various response formats
      let parentsArray: any[] = [];
      
      // Check multiple possible response structures
      if (Array.isArray(response.data)) {
        // Direct array response
        parentsArray = response.data;
      } else if ((response.data as any)?.parents_table && Array.isArray((response.data as any).parents_table)) {
        // Response with { success: true, parents_table: [...] } - API returns data here
        parentsArray = (response.data as any).parents_table;
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        // Response with { data: [...] }
        parentsArray = response.data.data;
      } else if ((response.data as any)?.parents && Array.isArray((response.data as any).parents)) {
        // Response with { parents: [...] }
        parentsArray = (response.data as any).parents;
      } else if (response.data?.success === true && Array.isArray(response.data.data)) {
        // Response with { success: true, data: [...] }
        parentsArray = response.data.data;
      } else if (response.data?.success && Array.isArray(response.data.data)) {
        // Response with { success: "true" or truthy, data: [...] }
        parentsArray = response.data.data;
      }

      // If we found a valid array, transform and update state
      if (parentsArray.length > 0 || (Array.isArray(parentsArray) && parentsArray.length === 0)) {
        const transformedParents = parentsArray.map((parent: any) => {
          const transformed = transformParentData(parent);
          // Explicitly set status to 'approved' for approved parents
          return { ...transformed, status: 'approved' as const };
        });

        // Fetch children to populate assignedChildren for each parent
        try {
          const childrenResponse = await apiClient.get('/admin/children');
          if (childrenResponse.data.success === true && Array.isArray(childrenResponse.data.data)) {
            // Create a map of parent IDs (both id and user_id) to child IDs
            const parentChildrenMap = new Map<string, string[]>();
            
            childrenResponse.data.data.forEach((child: any) => {
              let parentId: string | undefined;
              
              // Check parents array first
              if (child.parents && Array.isArray(child.parents) && child.parents.length > 0) {
                const parent = child.parents[0];
                parentId = parent.id?.toString() || parent.user_id?.toString() || parent.parent_id?.toString();
              } else if (child.parent_id) {
                // Direct parent_id field
                parentId = child.parent_id.toString();
              }
              
              if (parentId && child.child_id) {
                const childId = child.child_id.toString();
                if (!parentChildrenMap.has(parentId)) {
                  parentChildrenMap.set(parentId, []);
                }
                parentChildrenMap.get(parentId)!.push(childId);
              }
            });
            
            // Update transformed parents with assigned children
            // Match by both parent.id and the original API parent's id/user_id
            transformedParents.forEach((parent, index) => {
              const apiParent = parentsArray[index];
              const parentId = parent.id;
              const parentUserId = apiParent?.user_id?.toString();
              
              // Try to find children by parent.id first
              let assignedChildIds = parentChildrenMap.get(parentId) || [];
              
              // If no children found and parent has user_id, try matching by user_id
              if (assignedChildIds.length === 0 && parentUserId && parentUserId !== parentId) {
                assignedChildIds = parentChildrenMap.get(parentUserId) || [];
              }
              
              if (assignedChildIds.length > 0) {
                parent.assignedChildren = assignedChildIds;
              }
            });
          }
        } catch (childrenErr) {
          // If fetching children fails, continue without assigned children data
          console.warn('Failed to fetch children for approved parents:', childrenErr);
        }

        // Replace all parents with approved status, or merge if they don't exist
        setParentRequests((prev) => {
          const existingMap = new Map(prev.map(p => [p.id, p]));
          // Update existing parents or add new ones
          transformedParents.forEach(approvedParent => {
            existingMap.set(approvedParent.id, approvedParent);
          });
          return Array.from(existingMap.values());
        });
      } else {
        // Log the actual response for debugging
        console.warn('Unexpected response format for approved parents:', response.data);
        // If response is successful but no data, just set empty array (no error)
        if (response.status === 200 || response.status === 201) {
          setParentRequests((prev) => {
            // Keep non-approved parents, just update approved ones to empty
            return prev.filter(p => p.status !== 'approved');
          });
        } else {
          throw new Error('Invalid response format from server.');
        }
      }
    } catch (err: any) {
      console.error('Error fetching approved parents:', err);
      
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else if (err.response?.status === 403) {
        setError('You do not have permission to view approved parents.');
      } else if (err.response?.status >= 500) {
        setError('Server error. Please try again later.');
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Failed to load approved parents. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch pending parents on component mount
  useEffect(() => {
    fetchPendingParents();
  }, [fetchPendingParents]);

  // Fetch rejected parents from API
  const fetchRejectedParents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // API endpoint: GET /api/admin/parents/rejected_list
      // Authorization: Bearer token (automatically added by apiClient)
      const response = await apiClient.get<any>('/admin/parents/rejected_list');

      // Defensive response parsing - handle various response formats
      let parentsArray: any[] = [];
      
      // Check multiple possible response structures
      if (Array.isArray(response.data)) {
        // Direct array response
        parentsArray = response.data;
      } else if ((response.data as any)?.rejected_parents && Array.isArray((response.data as any).rejected_parents)) {
        // Response with { success: true, rejected_parents: [...] } - API returns data here
        parentsArray = (response.data as any).rejected_parents;
      } else if ((response.data as any)?.rejected_table && Array.isArray((response.data as any).rejected_table)) {
        // Response with { success: true, rejected_table: [...] } - Alternative structure
        parentsArray = (response.data as any).rejected_table;
      } else if ((response.data as any)?.parents_table && Array.isArray((response.data as any).parents_table)) {
        // Response with { success: true, parents_table: [...] } - Alternative structure
        parentsArray = (response.data as any).parents_table;
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        // Response with { data: [...] }
        parentsArray = response.data.data;
      } else if ((response.data as any)?.parents && Array.isArray((response.data as any).parents)) {
        // Response with { parents: [...] }
        parentsArray = (response.data as any).parents;
      } else if (response.data?.success === true && Array.isArray(response.data.data)) {
        // Response with { success: true, data: [...] }
        parentsArray = response.data.data;
      } else if (response.data?.success && Array.isArray(response.data.data)) {
        // Response with { success: "true" or truthy, data: [...] }
        parentsArray = response.data.data;
      }

      // If we found a valid array, transform and update state
      if (parentsArray.length > 0 || (Array.isArray(parentsArray) && parentsArray.length === 0)) {
        const transformedParents = parentsArray.map((parent: any) => {
          const transformed = transformParentData(parent);
          // Explicitly set status to 'rejected' for rejected parents
          return { ...transformed, status: 'rejected' as const };
        });
        // Replace all parents with rejected status, or merge if they don't exist
        setParentRequests((prev) => {
          const existingMap = new Map(prev.map(p => [p.id, p]));
          // Update existing parents or add new ones
          transformedParents.forEach(rejectedParent => {
            existingMap.set(rejectedParent.id, rejectedParent);
          });
          return Array.from(existingMap.values());
        });
      } else {
        // Log the actual response for debugging
        console.warn('Unexpected response format for rejected parents:', response.data);
        // If response is successful but no data, just set empty array (no error)
        if (response.status === 200 || response.status === 201) {
          setParentRequests((prev) => {
            // Keep non-rejected parents, just update rejected ones to empty
            return prev.filter(p => p.status !== 'rejected');
          });
        } else {
          throw new Error('Invalid response format from server.');
        }
      }
    } catch (err: any) {
      console.error('Error fetching rejected parents:', err);
      
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else if (err.response?.status === 403) {
        setError('You do not have permission to view rejected parents.');
      } else if (err.response?.status >= 500) {
        setError('Server error. Please try again later.');
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Failed to load rejected parents. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch approved parents when approved tab is selected
  useEffect(() => {
    if (selectedTab === 'approved') {
      fetchApprovedParents();
    }
  }, [selectedTab, fetchApprovedParents]);

  // Fetch rejected parents when rejected tab is selected
  useEffect(() => {
    if (selectedTab === 'rejected') {
      fetchRejectedParents();
    }
  }, [selectedTab, fetchRejectedParents]);

  // Fetch children from API for assignment
  // Frontend filtering: Show ONLY unassigned children (where parent_id is null or parents array is empty)
  const fetchChildren = useCallback(async () => {
    setIsLoadingChildren(true);
    setChildrenError(null);

    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // API endpoint: GET /api/admin/children
      // Authorization: Bearer token (automatically added by apiClient)
      // Note: API returns ALL children (assigned and unassigned)
      const response = await apiClient.get('/admin/children');

      if (response.data.success === true && Array.isArray(response.data.data)) {
        // Filter and transform API children data to UI format
        // CRITICAL: Only include children that are NOT assigned to any parent
        const transformedChildren: AvailableChild[] = response.data.data
          .filter((child: any) => {
            // A child is considered UNASSIGNED if:
            // 1. parent_id is null, undefined, or empty
            // 2. AND parents array is null, undefined, empty, or has no valid parents
            
            // Check parent_id field directly
            const hasParentId = child.parent_id !== null && 
                               child.parent_id !== undefined && 
                               child.parent_id !== '' &&
                               child.parent_id !== 0;
            
            // Check parents array
            const hasParentsArray = child.parents && 
                                   Array.isArray(child.parents) && 
                                   child.parents.length > 0 &&
                                   child.parents.some((p: any) => p && (p.id || p.parent_id || p.user_id));
            
            // Child is UNASSIGNED if both conditions are false
            return !hasParentId && !hasParentsArray;
          })
          .map((child: any) => {
            // Extract services - handle various formats
            // Helper function to extract service name from string or object
            const extractServiceName = (s: unknown): string | null => {
              if (!s) return null;
              
              // If it's already a string, return it trimmed
              if (typeof s === 'string') {
                const trimmed = s.trim();
                return trimmed.length > 0 ? trimmed : null;
              }
              
              // If it's an object, try to extract service_name or name
              if (typeof s === 'object' && s !== null) {
                const serviceObj = s as Record<string, unknown>;
                const serviceName = 
                  (typeof serviceObj.service_name === 'string' && serviceObj.service_name.trim()) ||
                  (typeof serviceObj.name === 'string' && serviceObj.name.trim()) ||
                  (typeof serviceObj.service_id === 'string' && serviceObj.service_id.trim());
                
                return serviceName || null;
              }
              
              return null;
            };

            let services: string[] = [];
            if (Array.isArray(child.services)) {
              services = child.services
                .map(extractServiceName)
                .filter((name): name is string => name !== null);
            } else if (Array.isArray(child.active_services)) {
              services = child.active_services
                .map(extractServiceName)
                .filter((name): name is string => name !== null);
            } else if (typeof child.services === 'string' && child.services.trim()) {
              try {
                const parsed = JSON.parse(child.services);
                if (Array.isArray(parsed)) {
                  services = parsed
                    .map(extractServiceName)
                    .filter((name): name is string => name !== null);
                }
              } catch (e) {
                // If not JSON, treat as comma-separated
                services = child.services.split(',').map((s: string) => s.trim()).filter((s: string) => s);
              }
            }

            return {
              id: child.child_id?.toString() || child.id?.toString() || '',
              name: child.child_name || child.name || 'N/A',
              services: services
            };
          })
          .filter((child: AvailableChild) => child.id); // Filter out invalid children

        setAvailableChildren(transformedChildren);
      } else {
        throw new Error('Invalid response format from server.');
      }
    } catch (err: any) {
      console.error('Error fetching children:', err);
      
      if (err.response?.status === 401) {
        setChildrenError('Authentication failed. Please log in again.');
      } else if (err.response?.status === 403) {
        setChildrenError('You do not have permission to view children.');
      } else if (err.response?.status >= 500) {
        setChildrenError('Server error. Please try again later.');
      } else if (err.response?.data?.message) {
        setChildrenError(err.response.data.message);
      } else if (err.message) {
        setChildrenError(err.message);
      } else {
        setChildrenError('Failed to load children. Please try again.');
      }
      
      setAvailableChildren([]);
    } finally {
      setIsLoadingChildren(false);
    }
  }, []);

  // Fetch children assigned to a specific parent
  const fetchAssignedChildren = useCallback(async (parentId: string): Promise<string[]> => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        return [];
      }

      // Fetch all children and filter by parent_id
      const response = await apiClient.get('/admin/children');
      if (response.data.success === true && Array.isArray(response.data.data)) {
        const assignedChildIds: string[] = [];
        response.data.data.forEach((child: any) => {
          // Check if child has this parent in parents array
          if (child.parents && Array.isArray(child.parents)) {
            const hasParent = child.parents.some((p: any) => 
              p.id?.toString() === parentId || 
              p.parent_id?.toString() === parentId ||
              p.user_id?.toString() === parentId
            );
            if (hasParent && child.child_id) {
              assignedChildIds.push(child.child_id.toString());
            }
          }
          // Also check parent_id field directly if it exists
          if (child.parent_id?.toString() === parentId && child.child_id) {
            if (!assignedChildIds.includes(child.child_id.toString())) {
              assignedChildIds.push(child.child_id.toString());
            }
          }
        });
        return assignedChildIds;
      }
      return [];
    } catch (err) {
      console.error('Error fetching assigned children:', err);
      return [];
    }
  }, []);

  const handleApprove = async (parent: ParentRequest) => {
    setSelectedParent(parent);
    setSelectedChildren([]); // Reset selected children
    setChildrenError(null); // Reset children error
    setShowApproveModal(true);
    
    // Fetch unassigned children when modal opens
    // fetchChildren() now filters to show ONLY unassigned children
    await fetchChildren();
    
    // If parent is already approved, fetch and pre-select assigned children
    // Note: These children won't appear in the checkbox list (they're filtered out)
    // but we keep them selected for display purposes
    if (parent.status === 'approved') {
      const assignedIds = await fetchAssignedChildren(parent.id);
      setSelectedChildren(assignedIds);
    }
  };

  const handleReject = (parent: ParentRequest) => {
    setSelectedParent(parent);
    setShowRejectModal(true);
  };

  // Approve parent account via API with child assignment
  const confirmApprove = async () => {
    if (!selectedParent) {
      console.log('[Parent Approval] No selected parent, returning early');
      return;
    }

    // Prevent approval if no children are selected
    if (selectedChildren.length === 0) {
      console.log('[Parent Approval] No children selected, showing error');
      Swal.fire({
        icon: 'warning',
        title: 'No Children Selected',
        text: 'Please select at least one child to assign to this parent.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#f59e0b'
      });
      return;
    }

    console.log('[Parent Approval] Starting approval process');
    console.log('[Parent Approval] Selected parent:', selectedParent);
    console.log('[Parent Approval] Selected children:', selectedChildren);

    const actionKey = `approve-${selectedParent.id}`;
    setActionLoading(prev => ({ ...prev, [actionKey]: true }));
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // Use user_id if available (API likely uses this), otherwise use id
      // This matches the pattern used in AllParents.tsx
      const parentIdToUse = selectedParent.userId || selectedParent.id;
      const parentId = parseInt(parentIdToUse);
      if (isNaN(parentId) || !parentIdToUse) {
        throw new Error('Invalid parent ID. Please refresh the page and try again.');
      }

      console.log('[Parent Approval] Using parent_id:', parentId, '(from userId:', selectedParent.userId, 'or id:', selectedParent.id, ')');

      // Step 1: Approve parent account
      // API endpoint: POST /api/admin/parent/approve
      // Request body: { parent_id: number }
      console.log('[Parent Approval] Step 1: Calling approve API with parent_id:', parentId);
      const approveResponse = await apiClient.post('/admin/parent/approve', {
        parent_id: parentId
      });

      console.log('[Parent Approval] Approve API response:', approveResponse.data);
      console.log('[Parent Approval] Approve API status:', approveResponse.status);

      // Validate approval response
      const isApproveSuccess = approveResponse.status === 200 || 
                               approveResponse.data.success === true || 
                               Array.isArray(approveResponse.data);
      
      if (!isApproveSuccess) {
        console.error('[Parent Approval] Approve API failed:', approveResponse.data);
        throw new Error(approveResponse.data.message || 'Failed to approve parent.');
      }

      console.log('[Parent Approval] Step 1 completed successfully');

      // CRITICAL: Extract the actual parent_id from the approval response
      // The approval API returns the actual parent_id from the parents table
      // We MUST use this parent_id for assign-parent, not the request ID or user_id
      let actualParentId: number | null = null;
      
      // Try multiple possible response structures
      if (approveResponse.data?.parent_id !== undefined && approveResponse.data?.parent_id !== null) {
        actualParentId = parseInt(approveResponse.data.parent_id);
      } else if (approveResponse.data?.data?.parent_id !== undefined && approveResponse.data?.data?.parent_id !== null) {
        actualParentId = parseInt(approveResponse.data.data.parent_id);
      } else if (approveResponse.data?.id !== undefined && approveResponse.data?.id !== null) {
        // Sometimes the response might just have 'id' which is the parent_id
        actualParentId = parseInt(approveResponse.data.id);
      } else if (approveResponse.data?.data?.id !== undefined && approveResponse.data?.data?.id !== null) {
        actualParentId = parseInt(approveResponse.data.data.id);
      } else if (approveResponse.data?.user_id !== undefined && approveResponse.data?.user_id !== null) {
        // Check for user_id in response
        actualParentId = parseInt(approveResponse.data.user_id);
      } else if (approveResponse.data?.data?.user_id !== undefined && approveResponse.data?.data?.user_id !== null) {
        actualParentId = parseInt(approveResponse.data.data.user_id);
      } else if (Array.isArray(approveResponse.data) && approveResponse.data.length > 0) {
        // If response is an array, check first item
        const firstItem = approveResponse.data[0];
        if (firstItem?.parent_id !== undefined && firstItem?.parent_id !== null) {
          actualParentId = parseInt(firstItem.parent_id);
        } else if (firstItem?.id !== undefined && firstItem?.id !== null) {
          actualParentId = parseInt(firstItem.id);
        } else if (firstItem?.user_id !== undefined && firstItem?.user_id !== null) {
          actualParentId = parseInt(firstItem.user_id);
        }
      } else if (approveResponse.data?.parent && approveResponse.data?.parent?.id !== undefined) {
        // Nested parent object
        actualParentId = parseInt(approveResponse.data.parent.id);
      } else if (approveResponse.data?.parent && approveResponse.data?.parent?.parent_id !== undefined) {
        // Nested parent object with parent_id
        actualParentId = parseInt(approveResponse.data.parent.parent_id);
      } else if (approveResponse.data?.parent && approveResponse.data?.parent?.user_id !== undefined) {
        // Nested parent object with user_id
        actualParentId = parseInt(approveResponse.data.parent.user_id);
      }

      // If we still don't have a parent_id, try to fetch it from the approved parents list
      if (!actualParentId || isNaN(actualParentId)) {
        console.warn('[Parent Approval] parent_id not found in approval response, attempting to fetch from approved parents list');
        console.log('[Parent Approval] Full approval response:', JSON.stringify(approveResponse.data, null, 2));
        
        try {
          // Fetch approved parents and find the one we just approved by user_id or email
          const approvedResponse = await apiClient.get<any>('/admin/parents/approved_list');
          let parentsArray: any[] = [];
          
          // Parse response structure
          if (Array.isArray(approvedResponse.data)) {
            parentsArray = approvedResponse.data;
          } else if ((approvedResponse.data as any)?.parents_table && Array.isArray((approvedResponse.data as any).parents_table)) {
            parentsArray = (approvedResponse.data as any).parents_table;
          } else if (approvedResponse.data?.data && Array.isArray(approvedResponse.data.data)) {
            parentsArray = approvedResponse.data.data;
          } else if ((approvedResponse.data as any)?.parents && Array.isArray((approvedResponse.data as any).parents)) {
            parentsArray = (approvedResponse.data as any).parents;
          } else if (approvedResponse.data?.success === true && Array.isArray(approvedResponse.data.data)) {
            parentsArray = approvedResponse.data.data;
          }
          
          // Find the parent we just approved by matching user_id or email
          const approvedParent = parentsArray.find((p: any) => 
            (p.user_id?.toString() === parentIdToUse) ||
            (p.id?.toString() === parentIdToUse) ||
            (p.email === selectedParent.email)
          );
          
          if (approvedParent) {
            // Try to get parent_id from the approved parent record
            actualParentId = approvedParent.parent_id ? parseInt(approvedParent.parent_id) :
                           approvedParent.id ? parseInt(approvedParent.id) :
                           approvedParent.user_id ? parseInt(approvedParent.user_id) : null;
            
            if (actualParentId && !isNaN(actualParentId)) {
              console.log('[Parent Approval] Found parent_id from approved parents list:', actualParentId);
            }
          }
        } catch (fetchErr) {
          console.error('[Parent Approval] Failed to fetch approved parents:', fetchErr);
        }
      }

      // Final fallback: Use the parent_id we sent (since the API accepted it, it might work)
      if (!actualParentId || isNaN(actualParentId)) {
        console.warn('[Parent Approval] Using parent_id from request as fallback:', parentId);
        actualParentId = parentId;
      }

      // CRITICAL VALIDATION: Do NOT proceed if we still don't have a valid parent_id
      if (!actualParentId || isNaN(actualParentId)) {
        console.error('[Parent Approval] CRITICAL ERROR: Failed to extract parent_id from approval response');
        console.error('[Parent Approval] Full approval response:', JSON.stringify(approveResponse.data, null, 2));
        throw new Error('Parent approval succeeded, but the API did not return a valid parent_id. Cannot assign children. Please contact support or try again.');
      }

      console.log('[Parent Approval] Extracted actual parent_id from approval response:', actualParentId);
      console.log('[Parent Approval] This parent_id will be used for assign-parent API');

      // Step 2: Assign children to the approved parent using the ACTUAL parent_id from approval response
      // API endpoint: POST /api/admin/child/assign-parent
      // Request body: { parent_id: number, child_id: number } for each child
      console.log('[Parent Approval] Step 2: Starting child assignment for', selectedChildren.length, 'children');
      console.log('[Parent Approval] Using actual parent_id:', actualParentId, 'for assign-parent API');
      const assignErrors: string[] = [];
      const assignSuccesses: number[] = [];

      for (const childIdStr of selectedChildren) {
        const childId = parseInt(childIdStr);
        if (isNaN(childId)) {
          console.error('[Child Assignment] Invalid child ID:', childIdStr);
          assignErrors.push(`Invalid child ID: ${childIdStr}`);
          continue;
        }

        try {
          console.log('[Child Assignment] Calling assign-parent API for child_id:', childId, 'with actual parent_id:', actualParentId);
          let assignResponse;
          let assignmentSucceeded = false;
          
          try {
            // First try with parent_id
            assignResponse = await apiClient.post('/admin/child/assign-parent', {
              parent_id: actualParentId, // Use the actual parent_id from approval response
              child_id: childId
            });

            console.log('[Child Assignment] Assign API response for child', childId, ':', assignResponse.data);
            console.log('[Child Assignment] Assign API status for child', childId, ':', assignResponse.status);

            // Validate assignment response
            const isAssignSuccess = assignResponse.status === 200 || 
                                   assignResponse.data.success === true ||
                                   assignResponse.data.message?.toLowerCase().includes('success');
            
            if (isAssignSuccess) {
              console.log('[Child Assignment] Successfully assigned child', childId);
              assignSuccesses.push(childId);
              assignmentSucceeded = true;
            } else {
              const errorMsg = assignResponse.data.message || 'Unknown error';
              // If error suggests invalid parent_id, try with user_id as fallback
              if ((errorMsg.toLowerCase().includes('parent') && errorMsg.toLowerCase().includes('not found')) ||
                  (errorMsg.toLowerCase().includes('invalid') && errorMsg.toLowerCase().includes('parent'))) {
                throw new Error('PARENT_ID_INVALID');
              }
              console.error('[Child Assignment] Failed to assign child', childId, ':', errorMsg);
              assignErrors.push(`Failed to assign child ${childId}: ${errorMsg}`);
            }
          } catch (parentIdErr: any) {
            // If parent_id failed and we have a user_id, try with user_id as fallback
            if (parentIdErr.message === 'PARENT_ID_INVALID' && selectedParent.userId) {
              const userId = parseInt(selectedParent.userId);
              if (!isNaN(userId)) {
                console.log('[Child Assignment] Retrying with user_id:', userId, 'for child_id:', childId);
                try {
                  assignResponse = await apiClient.post('/admin/child/assign-parent', {
                    parent_id: userId, // Try with user_id
                    child_id: childId
                  });

                  const isAssignSuccess = assignResponse.status === 200 || 
                                         assignResponse.data.success === true ||
                                         assignResponse.data.message?.toLowerCase().includes('success');
                  
                  if (isAssignSuccess) {
                    console.log('[Child Assignment] Successfully assigned child', childId, 'using user_id');
                    assignSuccesses.push(childId);
                    assignmentSucceeded = true;
                  } else {
                    const errorMsg = assignResponse.data.message || 'Unknown error';
                    console.error('[Child Assignment] Failed to assign child', childId, 'with user_id:', errorMsg);
                    assignErrors.push(`Failed to assign child ${childId}: ${errorMsg}`);
                  }
                } catch (userIdErr: any) {
                  const errorMsg = userIdErr.response?.data?.message || userIdErr.message || 'Unknown error';
                  console.error('[Child Assignment] Error assigning child', childId, 'with user_id:', errorMsg);
                  assignErrors.push(`Failed to assign child ${childId}: ${errorMsg}`);
                }
              } else {
                const errorMsg = parentIdErr.response?.data?.message || parentIdErr.message || 'Unknown error';
                console.error('[Child Assignment] Error assigning child', childId, ':', errorMsg);
                assignErrors.push(`Failed to assign child ${childId}: ${errorMsg}`);
              }
            } else {
              const errorMsg = parentIdErr.response?.data?.message || parentIdErr.message || 'Unknown error';
              console.error('[Child Assignment] Error assigning child', childId, ':', errorMsg);
              assignErrors.push(`Failed to assign child ${childId}: ${errorMsg}`);
            }
          }
        } catch (assignErr: any) {
          const errorMsg = assignErr.response?.data?.message || assignErr.message || 'Unknown error';
          console.error('[Child Assignment] Error assigning child', childId, ':', errorMsg);
          console.error('[Child Assignment] Full error:', assignErr);
          assignErrors.push(`Failed to assign child ${childId}: ${errorMsg}`);
        }
      }

      console.log('[Parent Approval] Step 2 completed. Successes:', assignSuccesses.length, 'Errors:', assignErrors.length);

      // Determine overall success message
      let message = '';
      if (assignErrors.length === 0) {
        // All assignments successful
        message = `Parent "${selectedParent.name}" has been approved and ${assignSuccesses.length} child${assignSuccesses.length === 1 ? '' : 'ren'} ${assignSuccesses.length === 1 ? 'has' : 'have'} been assigned successfully.`;
      } else if (assignSuccesses.length > 0) {
        // Partial success
        message = `Parent "${selectedParent.name}" has been approved. ${assignSuccesses.length} child${assignSuccesses.length === 1 ? '' : 'ren'} assigned, but ${assignErrors.length} assignment${assignErrors.length === 1 ? ' failed' : 's failed'}.`;
      } else {
        // All assignments failed
        throw new Error(`Parent approved, but failed to assign children: ${assignErrors.join('; ')}`);
      }

      // If parent approval succeeded and at least some children were assigned, show success
      if (assignSuccesses.length > 0) {
        // Show success alert using SweetAlert2
        if (assignErrors.length === 0) {
          // Full success
          Swal.fire({
            icon: 'success',
            title: 'Approved!',
            text: message,
            timer: 4000,
            showConfirmButton: false,
            toast: true,
            position: 'top-end'
          });
        } else {
          // Partial success - show warning
          Swal.fire({
            icon: 'warning',
            title: 'Partially Approved',
            text: message,
            html: `${message}<br/><br/><small style="color: #dc2626;">Errors: ${assignErrors.join('; ')}</small>`,
            confirmButtonText: 'OK',
            confirmButtonColor: '#f59e0b'
          });
        }
        
        setShowApproveModal(false);
        setSelectedParent(null);
        setSelectedChildren([]);
        
        // Update parent status in local state immediately
        setParentRequests((prev) => 
          prev.map(p => 
            p.id === selectedParent.id 
              ? { ...p, status: 'approved' as const, assignedChildren: selectedChildren }
              : p
          )
        );
        
        // Refresh the pending parents list to ensure UI is in sync
        await fetchPendingParents();
        
        // Also refresh approved parents list if approved tab is active
        if (selectedTab === 'approved') {
          await fetchApprovedParents();
        }
      } else {
        // If no children were assigned, treat as error
        throw new Error(`Parent approved, but failed to assign any children: ${assignErrors.join('; ')}`);
      }
    } catch (err: any) {
      console.error('Error approving parent:', err);
      
      // Extract error message
      let errorMessage = 'Failed to approve parent. Please try again.';
      
      if (err.response?.status === 401) {
        errorMessage = 'Authentication failed. Please log in again.';
      } else if (err.response?.status === 403) {
        errorMessage = 'You do not have permission to approve parents.';
      } else if (err.response?.status === 422 && err.response?.data?.errors) {
        const errors = err.response.data.errors;
        const errorMessages = Object.values(errors).flat().join(' ');
        errorMessage = `Validation failed: ${errorMessages}`;
      } else if (err.response?.status >= 500) {
        errorMessage = 'Server error. Please try again later.';
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.message) {
        errorMessage = err.message;
      }

      // Show error alert using SweetAlert2
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: errorMessage,
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
    } finally {
      setActionLoading(prev => ({ ...prev, [actionKey]: false }));
    }
  };

  // Reject parent account via API
  const confirmReject = async () => {
    if (!selectedParent) return;

    const actionKey = `reject-${selectedParent.id}`;
    setActionLoading(prev => ({ ...prev, [actionKey]: true }));
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // API endpoint: POST /api/admin/parent/reject (assuming similar pattern to approve)
      // Request body: { parent_id: number }
      // Note: If the endpoint is different, update accordingly
      const response = await apiClient.post('/admin/parent/reject', {
        parent_id: parseInt(selectedParent.id)
      });

      if (response.data.success === true) {
        // Show success alert using SweetAlert2
        Swal.fire({
          icon: 'success',
          title: 'Rejected!',
          text: `Parent "${selectedParent.name}" has been rejected.`,
          timer: 3000,
          showConfirmButton: false,
          toast: true,
          position: 'top-end'
        });
        
        setShowRejectModal(false);
        setSelectedParent(null);
        
        // Refresh the pending parents list
        await fetchPendingParents();
      } else {
        throw new Error(response.data.message || 'Failed to reject parent.');
      }
    } catch (err: any) {
      console.error('Error rejecting parent:', err);
      
      // Extract error message
      let errorMessage = 'Failed to reject parent. Please try again.';
      
      if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.message) {
        errorMessage = err.message;
      }

      // Show error alert using SweetAlert2
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: errorMessage,
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
    } finally {
      setActionLoading(prev => ({ ...prev, [actionKey]: false }));
    }
  };

  const filteredRequests = parentRequests.filter(parent => {
    const matchesSearch = parent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         parent.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = parent.status === selectedTab;
    return matchesSearch && matchesTab;
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredRequests.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredRequests.slice(indexOfFirstItem, indexOfLastItem);

  // Reset to page 1 when tab or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedTab, searchQuery]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Scroll to top of table when page changes
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pendingCount = parentRequests.filter(p => p.status === 'pending').length;
  const approvedCount = parentRequests.filter(p => p.status === 'approved').length;
  const rejectedCount = parentRequests.filter(p => p.status === 'rejected').length;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative bg-[#f8fafc] dark:bg-[#0f172a]">
        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-[1600px] mx-auto flex flex-col gap-6">
            {/* Page Title */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl text-slate-900 dark:text-white tracking-tight" style={{ fontWeight: 700 }}>
                  Parent Account Approvals
                </h2>
                <p className="text-slate-500 text-sm mt-1">
                  Review and approve parent registration requests
                </p>
              </div>
              
              <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  if (selectedTab === 'pending') {
                    fetchPendingParents();
                  } else if (selectedTab === 'approved') {
                    fetchApprovedParents();
                  } else {
                    fetchPendingParents();
                  }
                }}
                disabled={isLoading}
                className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ fontWeight: 500 }}
              >
                <span className="material-symbols-outlined text-[18px]">refresh</span>
                Refresh
              </button>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                    search
                  </span>
                  <input
                    type="text"
                    placeholder="Search parents..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb] w-64"
                  />
                </div>
              </div>
            </div>

            {/* Success Message */}
            {successMessage && (
              <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-900/30 rounded-lg flex items-start gap-3">
                <span className="material-symbols-outlined text-green-600 dark:text-green-400 text-[20px] flex-shrink-0">check_circle</span>
                <div className="flex-1">
                  <p className="text-sm text-green-600 dark:text-green-400" style={{ fontWeight: 500 }}>
                    {successMessage}
                  </p>
                </div>
                <button
                  onClick={() => setSuccessMessage(null)}
                  className="text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
                <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">error</span>
                <div className="flex-1">
                  <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                    {error}
                  </p>
                  <button
                    onClick={() => {
                      if (selectedTab === 'pending') {
                        fetchPendingParents();
                      } else if (selectedTab === 'approved') {
                        fetchApprovedParents();
                      } else {
                        fetchPendingParents();
                      }
                    }}
                    className="mt-2 text-xs text-red-600 dark:text-red-400 hover:underline"
                  >
                    Try again
                  </button>
                </div>
                <button
                  onClick={() => setError(null)}
                  className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
            )}

            {/* Status Tabs */}
            <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setSelectedTab('pending')}
                className={`px-4 py-3 text-sm relative transition-colors ${
                  selectedTab === 'pending'
                    ? 'text-[#2563eb] dark:text-[#3b82f6]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
                style={{ fontWeight: selectedTab === 'pending' ? 600 : 500 }}
              >
                Pending Requests
                {pendingCount > 0 && (
                  <span className="ml-2 bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 px-2 py-0.5 rounded-full text-xs" style={{ fontWeight: 600 }}>
                    {pendingCount}
                  </span>
                )}
                {selectedTab === 'pending' && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#2563eb]"></div>
                )}
              </button>
              
              <button
                onClick={() => setSelectedTab('approved')}
                className={`px-4 py-3 text-sm relative transition-colors ${
                  selectedTab === 'approved'
                    ? 'text-[#2563eb] dark:text-[#3b82f6]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
                style={{ fontWeight: selectedTab === 'approved' ? 600 : 500 }}
              >
                Approved
                {approvedCount > 0 && (
                  <span className="ml-2 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 px-2 py-0.5 rounded-full text-xs" style={{ fontWeight: 600 }}>
                    {approvedCount}
                  </span>
                )}
                {selectedTab === 'approved' && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#2563eb]"></div>
                )}
              </button>
              
              <button
                onClick={() => setSelectedTab('rejected')}
                className={`px-4 py-3 text-sm relative transition-colors ${
                  selectedTab === 'rejected'
                    ? 'text-[#2563eb] dark:text-[#3b82f6]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
                style={{ fontWeight: selectedTab === 'rejected' ? 600 : 500 }}
              >
                Rejected
                {rejectedCount > 0 && (
                  <span className="ml-2 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-2 py-0.5 rounded-full text-xs" style={{ fontWeight: 600 }}>
                    {rejectedCount}
                  </span>
                )}
                {selectedTab === 'rejected' && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#2563eb]"></div>
                )}
              </button>
            </div>

            {/* Loading State */}
            {isLoading && (
              <div className="flex items-center justify-center py-12">
                <div className="flex flex-col items-center gap-3">
                  <span className="material-symbols-outlined animate-spin text-[32px] text-slate-400">sync</span>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Loading {selectedTab === 'approved' ? 'approved' : selectedTab === 'rejected' ? 'rejected' : 'pending'} parents...</p>
                </div>
              </div>
            )}

            {/* Parent Requests Table */}
            {!isLoading && (
              <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                          Parent Name
                        </th>
                        <th className="px-6 py-4 text-left text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                          Contact Info
                        </th>
                        <th className="px-6 py-4 text-left text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                          Role
                        </th>
                        {selectedTab !== 'pending' && (
                          <th className="px-6 py-4 text-left text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                            Assigned Children
                          </th>
                        )}
                        <th className="px-6 py-4 text-left text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                          Requested
                        </th>
                        {selectedTab === 'pending' && (
                          <th className="px-6 py-4 text-center text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                            Actions
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                      {filteredRequests.length === 0 ? (
                        <tr>
                          <td colSpan={selectedTab === 'pending' ? 6 : 5} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">
                            <div className="flex flex-col items-center gap-2">
                              <span className="material-symbols-outlined text-4xl text-slate-300 dark:text-slate-600">
                                folder_open
                              </span>
                              <p>No {selectedTab} parent requests found</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                      currentItems.map((parent) => (
                        <tr key={parent.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white" style={{ fontWeight: 600 }}>
                                {parent.name.split(' ').map(n => n[0]).join('')}
                              </div>
                              <div>
                                <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                                  {parent.name}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                                <span className="material-symbols-outlined text-[16px]">mail</span>
                                {parent.email}
                              </div>
                              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                                <span className="material-symbols-outlined text-[16px]">phone</span>
                                {parent.phone}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300" style={{ fontWeight: 500 }}>
                              {parent.role || 'N/A'}
                            </span>
                          </td>
                          {selectedTab !== 'pending' && (
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <span className="material-symbols-outlined text-[20px] text-slate-400">
                                  face
                                </span>
                                <span className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                                  {parent.assignedChildren ? parent.assignedChildren.length : 'N/A'} {parent.assignedChildren ? (parent.assignedChildren.length === 1 ? 'Child' : 'Children') : 'Children'}
                                </span>
                              </div>
                            </td>
                          )}
                          <td className="px-6 py-4">
                            <div className="flex flex-col gap-0.5">
                              <p className="text-sm text-slate-900 dark:text-white">
                                {parent.requestedDate}
                              </p>
                              <p className="text-xs text-slate-500">
                                {parent.requestedTime}
                              </p>
                            </div>
                          </td>
                          {selectedTab === 'pending' && (
                            <td className="px-6 py-4">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  onClick={() => handleApprove(parent)}
                                  disabled={actionLoading[`approve-${parent.id}`] || actionLoading[`reject-${parent.id}`]}
                                  className="flex items-center gap-1 px-3 py-1.5 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                  style={{ fontWeight: 500 }}
                                >
                                  {actionLoading[`approve-${parent.id}`] ? (
                                    <>
                                      <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                                      Approving...
                                    </>
                                  ) : (
                                    <>
                                      <span className="material-symbols-outlined text-[18px]">check_circle</span>
                                      Approve
                                    </>
                                  )}
                                </button>
                                <button
                                  onClick={() => handleReject(parent)}
                                  disabled={actionLoading[`approve-${parent.id}`] || actionLoading[`reject-${parent.id}`]}
                                  className="flex items-center gap-1 px-3 py-1.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                  style={{ fontWeight: 500 }}
                                >
                                  {actionLoading[`reject-${parent.id}`] ? (
                                    <>
                                      <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                                      Rejecting...
                                    </>
                                  ) : (
                                    <>
                                      <span className="material-symbols-outlined text-[18px]">cancel</span>
                                      Reject
                                    </>
                                  )}
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              {filteredRequests.length > 0 && (
                <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#1a2632] flex items-center justify-between">
                  <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        Showing <span className="text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>{indexOfFirstItem + 1}</span> to <span className="text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>{Math.min(indexOfLastItem, filteredRequests.length)}</span> of <span className="text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>{filteredRequests.length}</span> {selectedTab} {filteredRequests.length === 1 ? 'parent' : 'parents'}
                      </p>
                    </div>
                    
                    <div>
                      <nav aria-label="Pagination" className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                        <button 
                          onClick={() => handlePageChange(currentPage - 1)}
                          disabled={currentPage === 1}
                          className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed" 
                          style={{ fontWeight: 500 }}
                        >
                          <span className="sr-only">Previous</span>
                          <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                        </button>
                        
                        {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                          let pageNumber;
                          if (totalPages <= 5) {
                            pageNumber = i + 1;
                          } else if (currentPage <= 3) {
                            pageNumber = i + 1;
                          } else if (currentPage >= totalPages - 2) {
                            pageNumber = totalPages - 4 + i;
                          } else {
                            pageNumber = currentPage - 2 + i;
                          }
                          
                          return (
                            <button 
                              key={i}
                              onClick={() => handlePageChange(pageNumber)}
                              className={`relative inline-flex items-center px-4 py-2 border border-slate-300 dark:border-slate-700 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 ${
                                currentPage === pageNumber 
                                  ? 'bg-[#2563eb] text-white border-[#2563eb] hover:bg-[#2563eb] dark:hover:bg-[#2563eb]' 
                                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                              }`}
                              style={{ fontWeight: 500 }}
                            >
                              {pageNumber}
                            </button>
                          );
                        })}
                        
                        <button 
                          onClick={() => handlePageChange(currentPage + 1)}
                          disabled={currentPage === totalPages || totalPages === 0}
                          className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed" 
                          style={{ fontWeight: 500 }}
                        >
                          <span className="sr-only">Next</span>
                          <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                        </button>
                      </nav>
                    </div>
                  </div>
                </div>
              )}
            </div>
            )}
          </div>
        </div>

      {/* Approve Modal */}
      {showApproveModal && selectedParent && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 animate-fade-in-down">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-green-600 dark:text-green-400 text-2xl">
                  check_circle
                </span>
              </div>
              <div>
                <h3 className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                  Approve Parent Account
                </h3>
                <p className="text-sm text-slate-500">
                  Assign children to this parent account
                </p>
              </div>
            </div>
            
            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-lg p-4 mb-6">
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                You are about to approve:
              </p>
              <p className="text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                {selectedParent.name}
              </p>
              <p className="text-sm text-slate-500">
                {selectedParent.email}
              </p>
            </div>

            {/* Assign Children Section */}
            {/* Note: Only unassigned children (parent_id === null) are shown in the checkbox list */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                  Assign Children
                  <span className="text-xs text-slate-500 ml-2 font-normal">(Unassigned only)</span>
                </label>
                <span className="text-xs text-slate-500">
                  {selectedChildren.length} selected
                </span>
              </div>

              {/* Children Error Message */}
              {childrenError && (
                <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
                  <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[18px] flex-shrink-0">error</span>
                  <div className="flex-1">
                    <p className="text-xs text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                      {childrenError}
                    </p>
                    <button
                      onClick={fetchChildren}
                      className="mt-2 text-xs text-red-600 dark:text-red-400 hover:underline"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              )}
              
              {/* Loading State */}
              {isLoadingChildren ? (
                <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-8 flex flex-col items-center justify-center">
                  <span className="material-symbols-outlined text-[32px] text-slate-400 animate-spin mb-2">sync</span>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Loading children...</p>
                </div>
              ) : availableChildren.length === 0 ? (
                <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-8 flex flex-col items-center justify-center">
                  <span className="material-symbols-outlined text-[32px] text-slate-400 mb-2">inventory_2</span>
                  <p className="text-sm text-slate-500 dark:text-slate-400">No unassigned children available</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">All children are already assigned to parents</p>
                </div>
              ) : (
                <div className="border border-slate-200 dark:border-slate-700 rounded-lg max-h-64 overflow-y-auto">
                  {availableChildren.map((child) => (
                    <label
                      key={child.id}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer border-b border-slate-100 dark:border-slate-700 last:border-b-0"
                    >
                      <input
                        type="checkbox"
                        checked={selectedChildren.includes(child.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedChildren([...selectedChildren, child.id]);
                          } else {
                            setSelectedChildren(selectedChildren.filter(id => id !== child.id));
                          }
                        }}
                        className="w-4 h-4 mt-0.5 text-[#137fec] bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 rounded focus:ring-2 focus:ring-[#137fec]/20"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                            {child.name}
                          </p>
                          <p className="text-xs text-slate-500 flex-shrink-0">
                            {child.id}
                          </p>
                        </div>
                        <div className="mt-1.5">
                          <p className="text-xs text-slate-500 mb-1" style={{ fontWeight: 500 }}>
                            Active Services:
                          </p>
                          {child.services.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {child.services.map((service, index) => (
                                <span
                                  key={index}
                                  className="inline-flex items-center px-2 py-0.5 rounded-md text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400"
                                  style={{ fontWeight: 500 }}
                                >
                                  {service}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400 italic">
                              No active services
                            </p>
                          )}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowApproveModal(false);
                  setSelectedParent(null);
                  setSelectedChildren([]);
                }}
                className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors text-sm"
                style={{ fontWeight: 500 }}
              >
                Cancel
              </button>
              <button
                onClick={confirmApprove}
                disabled={actionLoading[`approve-${selectedParent.id}`] || isLoadingChildren || selectedChildren.length === 0}
                className="flex-1 px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                style={{ fontWeight: 600 }}
                title={selectedChildren.length === 0 ? 'Please select at least one child' : ''}
              >
                {actionLoading[`approve-${selectedParent.id}`] ? (
                  <>
                    <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                    Approving...
                  </>
                ) : (
                  'Approve Account'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedParent && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-w-md w-full p-6 animate-fade-in-down">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-2xl">
                  cancel
                </span>
              </div>
              <div>
                <h3 className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                  Reject Parent Account
                </h3>
                <p className="text-sm text-slate-500">
                  Confirm rejection for this parent
                </p>
              </div>
            </div>
            
            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-lg p-4 mb-6">
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                You are about to reject:
              </p>
              <p className="text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                {selectedParent.name}
              </p>
              <p className="text-sm text-slate-500">
                {selectedParent.email}
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setSelectedParent(null);
                }}
                className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors text-sm"
                style={{ fontWeight: 500 }}
              >
                Cancel
              </button>
              <button
                onClick={confirmReject}
                disabled={actionLoading[`reject-${selectedParent.id}`]}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                style={{ fontWeight: 600 }}
              >
                {actionLoading[`reject-${selectedParent.id}`] ? (
                  <>
                    <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                    Rejecting...
                  </>
                ) : (
                  'Reject Account'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}