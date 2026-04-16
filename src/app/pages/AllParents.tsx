import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../utils/api';
import Swal from 'sweetalert2';

interface Parent {
  id: string;
  userId?: string; // Store user_id separately for matching
  name: string;
  email: string;
  phone: string;
  address: string;
  children: Child[];
  status: 'active' | 'inactive';
  joinedDate: string;
}

interface Child {
  id: string;
  name: string;
  class: string;
  age: number;
  parentId?: string; // Track which parent this child is assigned to
}

export function AllParents() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [showAssignChildModal, setShowAssignChildModal] = useState(false);
  const [selectedParent, setSelectedParent] = useState<Parent | null>(null);
  const [childSearchQuery, setChildSearchQuery] = useState('');
  const [selectedChildIds, setSelectedChildIds] = useState<string[]>([]);

  // API state
  const [parents, setParents] = useState<Parent[]>([]);
  const [allChildren, setAllChildren] = useState<Child[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal state for children assignment
  const [isLoadingChildren, setIsLoadingChildren] = useState(false);
  const [childrenError, setChildrenError] = useState<string | null>(null);
  const [isAssigning, setIsAssigning] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Format date helper
  const formatDate = (isoString: string): string => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });
    } catch (e) {
      return 'N/A';
    }
  };

  // Fetch approved parents from API
  const fetchApprovedParents = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // API endpoint: GET /api/admin/parents/approved_list
      const response = await apiClient.get<any>('/admin/parents/approved_list');

      // Defensive response parsing - handle various response formats
      let parentsArray: any[] = [];
      
      // Check multiple possible response structures
      if (Array.isArray(response.data)) {
        parentsArray = response.data;
      } else if ((response.data as any)?.parents_table && Array.isArray((response.data as any).parents_table)) {
        parentsArray = (response.data as any).parents_table;
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        parentsArray = response.data.data;
      } else if ((response.data as any)?.parents && Array.isArray((response.data as any).parents)) {
        parentsArray = (response.data as any).parents;
      } else if (response.data?.success === true && Array.isArray(response.data.data)) {
        parentsArray = response.data.data;
      } else if (response.data?.success && Array.isArray(response.data.data)) {
        parentsArray = response.data.data;
      }

      if (parentsArray.length > 0 || (Array.isArray(parentsArray) && parentsArray.length === 0)) {
        // Transform API data to Parent interface
        const transformedParents: Parent[] = parentsArray.map((apiParent: any) => ({
          id: apiParent.id?.toString() || apiParent.user_id?.toString() || '',
          userId: apiParent.user_id?.toString(), // Store user_id separately for matching
          name: apiParent.full_name || apiParent.user_name || 'N/A',
          email: apiParent.email || 'N/A',
          phone: apiParent.phone || 'N/A',
          address: apiParent.address || 'N/A',
          status: 'active' as const,
          joinedDate: formatDate(apiParent.created_at || apiParent.requested_at || new Date().toISOString()),
          children: [] // Will be populated from children API
        }));

        setParents(transformedParents);
      } else {
        setParents([]);
      }
    } catch (err: any) {
      console.error('Error fetching approved parents:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load parents.');
      setParents([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch all children from API
  const fetchChildren = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        return;
      }

      const response = await apiClient.get('/admin/children');

      if (response.data.success === true && Array.isArray(response.data.data)) {
        // Transform children data
        const transformedChildren: Child[] = response.data.data.map((child: any) => {
          // Find parent_id from parents array or direct parent_id field
          // Priority: parents array > parent_id field
          let parentId: string | undefined;
          if (child.parents && Array.isArray(child.parents) && child.parents.length > 0) {
            const parent = child.parents[0];
            // Try multiple parent ID fields to match with parent.id from approved list
            parentId = parent.id?.toString() || parent.user_id?.toString() || parent.parent_id?.toString();
          } else if (child.parent_id) {
            // Direct parent_id field (set after assignment)
            parentId = child.parent_id.toString();
          }

          return {
            id: child.child_id?.toString() || child.id?.toString() || '',
            name: child.child_name || child.name || 'N/A',
            class: child.grade || child.class || 'N/A',
            age: child.age || 0,
            parentId: parentId
          };
        });

        setAllChildren(transformedChildren);
      }
    } catch (err: any) {
      console.error('Error fetching children:', err);
    }
  }, []);

  // Fetch data on component mount
  useEffect(() => {
    fetchApprovedParents();
    fetchChildren();
  }, [fetchApprovedParents, fetchChildren]);

  // Get children for a specific parent
  const getParentChildren = (parentId: string) => {
    // Find the parent to get both id and userId for matching
    const parent = parents.find(p => p.id === parentId);
    if (!parent) return [];

    // Match children by checking both parent.id and parent.userId
    // This handles cases where the API uses different ID fields
    const parentIdStr = parent.id.toString();
    const parentUserIdStr = parent.userId?.toString();

    return allChildren.filter(child => {
      if (!child.parentId) return false;
      const childParentIdStr = child.parentId.toString();
      // Match against parent.id or parent.userId
      return childParentIdStr === parentIdStr || 
             (parentUserIdStr && childParentIdStr === parentUserIdStr);
    });
  };

  // Fetch unassigned children for the modal (only children with no parent_id)
  const fetchUnassignedChildren = useCallback(async () => {
    setIsLoadingChildren(true);
    setChildrenError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // API endpoint: GET /api/admin/children
      const response = await apiClient.get('/admin/children');

      if (response.data.success === true && Array.isArray(response.data.data)) {
        // Filter to show ONLY unassigned children (no parent_id)
        const unassignedChildren: Child[] = response.data.data
          .filter((child: any) => {
            // A child is UNASSIGNED if:
            // 1. parent_id is null, undefined, empty, or 0
            // 2. AND parents array is null, undefined, empty, or has no valid parents
            
            const hasParentId = child.parent_id !== null && 
                               child.parent_id !== undefined && 
                               child.parent_id !== '' &&
                               child.parent_id !== 0;
            
            const hasParentsArray = child.parents && 
                                   Array.isArray(child.parents) && 
                                   child.parents.length > 0 &&
                                   child.parents.some((p: any) => p && (p.id || p.parent_id || p.user_id));
            
            // Child is UNASSIGNED if both conditions are false
            return !hasParentId && !hasParentsArray;
          })
          .map((child: any) => ({
            id: child.child_id?.toString() || child.id?.toString() || '',
            name: child.child_name || child.name || 'N/A',
            class: child.grade || child.class || 'N/A',
            age: child.age || 0,
            parentId: undefined // Explicitly unassigned
          }))
          .filter((child: Child) => child.id); // Filter out invalid children

        // Update allChildren state with fresh data (for parent view)
        const allChildrenData: Child[] = response.data.data.map((child: any) => {
          let parentId: string | undefined;
          if (child.parents && Array.isArray(child.parents) && child.parents.length > 0) {
            const parent = child.parents[0];
            parentId = parent.id?.toString() || parent.user_id?.toString() || parent.parent_id?.toString();
          } else if (child.parent_id) {
            parentId = child.parent_id.toString();
          }

          return {
            id: child.child_id?.toString() || child.id?.toString() || '',
            name: child.child_name || child.name || 'N/A',
            class: child.grade || child.class || 'N/A',
            age: child.age || 0,
            parentId: parentId
          };
        });

        setAllChildren(allChildrenData);
      } else {
        throw new Error('Invalid response format from server.');
      }
    } catch (err: any) {
      console.error('Error fetching unassigned children:', err);
      setChildrenError(err.response?.data?.message || err.message || 'Failed to load children.');
    } finally {
      setIsLoadingChildren(false);
    }
  }, []);

  // Get unassigned children only (for modal display)
  const getAvailableChildren = () => {
    return allChildren.filter(child => !child.parentId);
  };

  const handleAssignChildren = async (parent: Parent) => {
    setSelectedParent(parent);
    setSelectedChildIds([]); // Reset selected children
    setChildrenError(null);
    setAssignError(null);
    setShowAssignChildModal(true);
    
    // Fetch unassigned children when modal opens
    await fetchUnassignedChildren();
  };

  const toggleChildSelection = (childId: string) => {
    setSelectedChildIds(prev =>
      prev.includes(childId)
        ? prev.filter(id => id !== childId)
        : [...prev, childId]
    );
  };

  const confirmAssignChildren = async () => {
    if (!selectedParent) return;

    // Validate that at least one child is selected
    if (selectedChildIds.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No Children Selected',
        text: 'Please select at least one child to assign.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#f59e0b'
      });
      return;
    }

    setIsAssigning(true);
    setAssignError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // Use parent.id directly (it's already set from apiParent.id || apiParent.user_id)
      // This matches the pattern used in PendingParents.tsx
      const parentId = parseInt(selectedParent.id);
      if (isNaN(parentId) || !selectedParent.id) {
        throw new Error('Invalid parent ID. Please refresh the page and try again.');
      }

      // API endpoint: POST /api/admin/child/assign-parent
      // Request body: { parent_id: number, child_id: number } for each child
      // Note: API expects child_id (singular), so we call it once per child
      const assignErrors: string[] = [];
      const assignSuccesses: number[] = [];

      for (const childIdStr of selectedChildIds) {
        const childId = parseInt(childIdStr);
        if (isNaN(childId)) {
          assignErrors.push(`Invalid child ID: ${childIdStr}`);
          continue;
        }

        try {
          const assignResponse = await apiClient.post('/admin/child/assign-parent', {
            parent_id: parentId,
            child_id: childId
          });

          // Validate assignment response
          const isAssignSuccess = assignResponse.status === 200 || 
                                 assignResponse.status === 201 ||
                                 assignResponse.data?.success === true ||
                                 assignResponse.data?.message?.toLowerCase().includes('success');
          
          if (isAssignSuccess) {
            assignSuccesses.push(childId);
          } else {
            assignErrors.push(`Failed to assign child ${childId}: ${assignResponse.data?.message || 'Unknown error'}`);
          }
        } catch (assignErr: any) {
          const errorMsg = assignErr.response?.data?.message || assignErr.message || 'Unknown error';
          assignErrors.push(`Failed to assign child ${childId}: ${errorMsg}`);
        }
      }

      // Determine overall success
      if (assignErrors.length === 0) {
        // All assignments successful
        // Refresh children list to get updated assignments (this updates allChildren state)
        await fetchChildren();
        // Also refresh unassigned children for modal
        await fetchUnassignedChildren();
        // Refresh parents list to ensure everything is in sync
        await fetchApprovedParents();
        
        // Show success alert using SweetAlert2
        Swal.fire({
          icon: 'success',
          title: 'Assigned!',
          text: `${assignSuccesses.length} child${assignSuccesses.length === 1 ? ' has' : 'ren have'} been assigned successfully.`,
          timer: 3000,
          showConfirmButton: false,
          toast: true,
          position: 'top-end'
        });
        
        // Close modal
        setShowAssignChildModal(false);
        setSelectedParent(null);
        setSelectedChildIds([]);
        setChildSearchQuery('');
      } else if (assignSuccesses.length > 0) {
        // Partial success - some assigned, some failed
        // Still refresh to show updated state
        await fetchChildren();
        await fetchUnassignedChildren();
        await fetchApprovedParents();
        
        // Show warning alert using SweetAlert2
        Swal.fire({
          icon: 'warning',
          title: 'Partially Assigned',
          text: `${assignSuccesses.length} child${assignSuccesses.length === 1 ? ' has' : 'ren have'} been assigned, but ${assignErrors.length} assignment${assignErrors.length === 1 ? ' failed' : 's failed'}.`,
          html: `${assignSuccesses.length} child${assignSuccesses.length === 1 ? ' has' : 'ren have'} been assigned, but ${assignErrors.length} assignment${assignErrors.length === 1 ? ' failed' : 's failed'}.<br/><br/><small style="color: #dc2626;">Errors: ${assignErrors.join('; ')}</small>`,
          confirmButtonText: 'OK',
          confirmButtonColor: '#f59e0b'
        });
      } else {
        // All assignments failed
        throw new Error(`Failed to assign children: ${assignErrors.join('; ')}`);
      }
    } catch (err: any) {
      console.error('Error assigning children:', err);
      
      // Extract error message
      let errorMessage = 'Failed to assign children. Please try again.';
      
      if (err.response?.status === 401) {
        errorMessage = 'Authentication failed. Please log in again.';
      } else if (err.response?.status === 422 && err.response?.data?.errors) {
        const errors = err.response.data.errors;
        const errorMessages = Object.values(errors).flat().join(' ');
        errorMessage = `Validation failed: ${errorMessages}`;
      } else if (err.response?.status === 403) {
        errorMessage = 'You do not have permission to assign children.';
      } else if (err.response?.status >= 500) {
        errorMessage = 'Server error. Please try again later.';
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
      setIsAssigning(false);
    }
  };

  const filteredParents = parents.filter(parent =>
    parent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    parent.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pagination calculations
  const totalPages = Math.ceil(filteredParents.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredParents.slice(indexOfFirstItem, indexOfLastItem);

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Scroll to top of list when page changes
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col h-full overflow-hidden relative bg-[#f8fafc] dark:bg-[#0f172a]">
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-[1600px] mx-auto flex items-center justify-center py-12">
            <div className="flex flex-col items-center gap-3">
              <span className="material-symbols-outlined text-[32px] text-slate-400 animate-spin">sync</span>
              <p className="text-sm text-slate-500 dark:text-slate-400">Loading parents...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="flex-1 flex flex-col h-full overflow-hidden relative bg-[#f8fafc] dark:bg-[#0f172a]">
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-[1600px] mx-auto">
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
              <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">error</span>
              <div className="flex-1">
                <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                  {error}
                </p>
                <button
                  onClick={() => {
                    setError(null);
                    fetchApprovedParents();
                  }}
                  className="mt-2 text-xs text-red-600 dark:text-red-400 hover:underline"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Get unassigned children for modal (filtered by search)
  const filteredAvailableChildren = getAvailableChildren().filter(child =>
    child.name.toLowerCase().includes(childSearchQuery.toLowerCase()) ||
    child.class.toLowerCase().includes(childSearchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative bg-[#f8fafc] dark:bg-[#0f172a]">
        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-[1600px] mx-auto flex flex-col gap-6">
            {/* Page Title */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl text-slate-900 dark:text-white tracking-tight" style={{ fontWeight: 700 }}>
                  All Parents
                </h2>
                <p className="text-slate-500 text-sm mt-1">
                  Manage parent accounts and assign children
                </p>
              </div>
              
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

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <span className="material-symbols-outlined text-blue-600 dark:text-blue-400">
                      group
                    </span>
                  </div>
                  <div>
                    <p className="text-2xl text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                      {parents.length}
                    </p>
                    <p className="text-xs text-slate-500 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                      Total Parents
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <span className="material-symbols-outlined text-green-600 dark:text-green-400">
                      check_circle
                    </span>
                  </div>
                  <div>
                    <p className="text-2xl text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                      {parents.filter(p => p.status === 'active').length}
                    </p>
                    <p className="text-xs text-slate-500 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                      Active
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                    <span className="material-symbols-outlined text-purple-600 dark:text-purple-400">
                      face
                    </span>
                  </div>
                  <div>
                    <p className="text-2xl text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                      {allChildren.filter(c => c.parentId).length}
                    </p>
                    <p className="text-xs text-slate-500 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                      Assigned Children
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Parents List */}
            <div className="space-y-4">
              {currentItems.map((parent) => {
                const parentChildren = getParentChildren(parent.id);
                return (
                  <div key={parent.id} className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                    {/* Parent Info */}
                    <div className="p-6 border-b border-slate-200 dark:border-slate-700">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-lg" style={{ fontWeight: 600 }}>
                            {parent.name.split(' ').map(n => n[0]).join('')}
                          </div>
                          <div>
                            <h3 className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                              {parent.name}
                            </h3>
                            <div className="flex flex-wrap items-center gap-3 mt-1">
                              <div className="flex items-center gap-1 text-sm text-slate-600 dark:text-slate-400">
                                <span className="material-symbols-outlined text-[16px]">mail</span>
                                {parent.email}
                              </div>
                              <div className="flex items-center gap-1 text-sm text-slate-600 dark:text-slate-400">
                                <span className="material-symbols-outlined text-[16px]">phone</span>
                                {parent.phone}
                              </div>
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => handleAssignChildren(parent)}
                          className="flex items-center gap-2 px-4 py-2 bg-[#2563eb] text-white rounded-lg hover:bg-[#1d4ed8] transition-colors text-sm"
                          style={{ fontWeight: 500 }}
                        >
                          <span className="material-symbols-outlined text-[18px]">person_add</span>
                          Assign Children
                        </button>
                      </div>
                    </div>

                    {/* Children List */}
                    <div className="p-6">
                      <h4 className="text-sm text-slate-500 uppercase tracking-wider mb-4" style={{ fontWeight: 600 }}>
                        Assigned Children ({parentChildren.length})
                      </h4>
                      {parentChildren.length === 0 ? (
                        <div className="text-center py-8 text-slate-400">
                          <span className="material-symbols-outlined text-4xl mb-2">
                            person_off
                          </span>
                          <p className="text-sm">No children assigned yet</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {parentChildren.map((child) => (
                            <div key={child.id} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center text-white text-sm" style={{ fontWeight: 600 }}>
                                {child.name.split(' ').map(n => n[0]).join('')}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm text-slate-900 dark:text-white truncate" style={{ fontWeight: 500 }}>
                                  {child.name}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {child.class} • Age {child.age}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Footer */}
            {filteredParents.length > 0 && (
              <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#1a2632] flex items-center justify-between">
                <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Showing <span className="text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>{indexOfFirstItem + 1}</span> to <span className="text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>{Math.min(indexOfLastItem, filteredParents.length)}</span> of <span className="text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>{filteredParents.length}</span> {filteredParents.length === 1 ? 'parent' : 'parents'}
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
        </div>

      {/* Assign Children Modal */}
      {showAssignChildModal && selectedParent && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[80vh] flex flex-col animate-fade-in-down">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <span className="material-symbols-outlined text-blue-600 dark:text-blue-400 text-2xl">
                    person_add
                  </span>
                </div>
                <div>
                  <h3 className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                    Assign Children to Parent
                  </h3>
                  <p className="text-sm text-slate-500">
                    Select children for {selectedParent.name}
                  </p>
                </div>
              </div>
              
              {/* Search Children */}
              <div className="relative mt-4">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                  search
                </span>
                <input
                  type="text"
                  placeholder="Search children by name or class..."
                  value={childSearchQuery}
                  onChange={(e) => setChildSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb]"
                />
              </div>
            </div>

            {/* Error Messages */}
            {childrenError && (
              <div className="mx-6 mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
                <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">error</span>
                <div className="flex-1">
                  <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                    {childrenError}
                  </p>
                  <button
                    onClick={fetchUnassignedChildren}
                    className="mt-2 text-xs text-red-600 dark:text-red-400 hover:underline"
                  >
                    Retry
                  </button>
                </div>
              </div>
            )}

            {assignError && (
              <div className="mx-6 mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
                <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">error</span>
                <div className="flex-1">
                  <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                    {assignError}
                  </p>
                </div>
                <button
                  onClick={() => setAssignError(null)}
                  className="text-red-400 hover:text-red-600 dark:hover:text-red-300"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
            )}

            {/* Children List */}
            <div className="flex-1 overflow-y-auto p-6">
              {isLoadingChildren ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <span className="material-symbols-outlined text-[32px] text-slate-400 animate-spin mb-2">sync</span>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Loading children...</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredAvailableChildren.length === 0 ? (
                    <div className="text-center py-8 text-slate-400">
                      <span className="material-symbols-outlined text-4xl mb-2">
                        inventory_2
                      </span>
                      <p className="text-sm">No unassigned children available</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">All children are already assigned to parents</p>
                    </div>
                  ) : (
                    filteredAvailableChildren.map((child) => (
                    <label
                      key={child.id}
                      className={`flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        selectedChildIds.includes(child.id)
                          ? 'border-[#2563eb] bg-blue-50 dark:bg-blue-900/20'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedChildIds.includes(child.id)}
                        onChange={() => toggleChildSelection(child.id)}
                        className="w-5 h-5 rounded border-slate-300 text-[#2563eb] focus:ring-[#2563eb]"
                      />
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center text-white text-sm" style={{ fontWeight: 600 }}>
                        {child.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                          {child.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {child.class} • Age {child.age}
                        </p>
                      </div>
                      {selectedChildIds.includes(child.id) && (
                        <span className="material-symbols-outlined text-[#2563eb]">
                          check_circle
                        </span>
                      )}
                    </label>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Selected: <span className="font-semibold text-slate-900 dark:text-white">{selectedChildIds.length} children</span>
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowAssignChildModal(false);
                    setSelectedParent(null);
                    setSelectedChildIds([]);
                    setChildSearchQuery('');
                  }}
                  className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors text-sm"
                  style={{ fontWeight: 500 }}
                >
                  Cancel
                </button>
                <button
                  onClick={confirmAssignChildren}
                  disabled={isAssigning || selectedChildIds.length === 0}
                  className="flex-1 px-4 py-2.5 bg-[#2563eb] text-white rounded-lg hover:bg-[#1d4ed8] transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  style={{ fontWeight: 600 }}
                  title={selectedChildIds.length === 0 ? 'Please select at least one child' : ''}
                >
                  {isAssigning ? (
                    <>
                      <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                      Assigning...
                    </>
                  ) : (
                    'Assign Children'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}