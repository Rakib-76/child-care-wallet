import React, { useState, useEffect, useCallback } from 'react';
import { fetchServicesList, fetchSubServicesList } from '../../services/servicesApi';
import type { ApiService, ApiSubService } from '../../services/servicesApi';
import apiClient from '../../utils/api';
import Swal from 'sweetalert2';

interface AssignServicesModalProps {
  isOpen: boolean;
  onClose: () => void;
  child: {
    id: string;
    name: string;
    child_id?: string;
  } | null;
  onAssignSuccess?: () => void;
}

interface ServiceWithSubServices extends ApiService {
  subServices?: ApiSubService[];
  isLoadingSubServices?: boolean;
}

export function AssignServicesModal({ isOpen, onClose, child, onAssignSuccess }: AssignServicesModalProps) {
  const [services, setServices] = useState<ServiceWithSubServices[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);
  const [selectedSubServiceIds, setSelectedSubServiceIds] = useState<number[]>([]);
  const [expandedServices, setExpandedServices] = useState<Set<number>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch sub-services for a specific service
  const fetchSubServicesForService = useCallback(async (serviceId: number) => {
    const serviceIdNum = typeof serviceId === 'string' ? parseInt(serviceId) : serviceId;
    
    setServices(prev => prev.map(service => {
      const id = typeof service.id === 'string' ? parseInt(service.id) : service.id;
      if (id === serviceIdNum) {
        return { ...service, isLoadingSubServices: true };
      }
      return service;
    }));

    try {
      const subServices = await fetchSubServicesList(serviceIdNum);
      setServices(prev => prev.map(service => {
        const id = typeof service.id === 'string' ? parseInt(service.id) : service.id;
        if (id === serviceIdNum) {
          return { ...service, subServices, isLoadingSubServices: false };
        }
        return service;
      }));
    } catch (err: any) {
      console.error(`Error fetching sub-services for service ${serviceId}:`, err);
      setServices(prev => prev.map(service => {
        const id = typeof service.id === 'string' ? parseInt(service.id) : service.id;
        if (id === serviceIdNum) {
          return { ...service, subServices: [], isLoadingSubServices: false };
        }
        return service;
      }));
    }
  }, []);

  // Fetch services when modal opens
  const fetchServices = useCallback(async () => {
    if (!isOpen) return;
    
    setIsLoading(true);
    setError(null);

    try {
      const servicesList = await fetchServicesList();
      const servicesWithSubServices: ServiceWithSubServices[] = servicesList.map(service => ({
        ...service,
        subServices: [],
        isLoadingSubServices: false
      }));
      setServices(servicesWithSubServices);
    } catch (err: any) {
      console.error('Error fetching services:', err);
      setError(err.message || 'Failed to load services.');
    } finally {
      setIsLoading(false);
    }
  }, [isOpen]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  // Reset selected services when modal closes or child changes
  useEffect(() => {
    if (!isOpen) {
      setSelectedServiceIds([]);
      setSelectedSubServiceIds([]);
      setExpandedServices(new Set());
      setError(null);
    }
  }, [isOpen, child]);

  // Toggle service expansion and fetch sub-services if needed
  const toggleServiceExpansion = (serviceId: number) => {
    setExpandedServices(prev => {
      const newSet = new Set(prev);
      if (newSet.has(serviceId)) {
        newSet.delete(serviceId);
      } else {
        newSet.add(serviceId);
        // Fetch sub-services if not already loaded
        const service = services.find(s => {
          const id = typeof s.id === 'string' ? parseInt(s.id) : s.id;
          return id === serviceId;
        });
        if (service && (!service.subServices || service.subServices.length === 0) && !service.isLoadingSubServices) {
          fetchSubServicesForService(serviceId);
        }
      }
      return newSet;
    });
  };

  const toggleServiceSelection = (serviceId: number) => {
    setSelectedServiceIds(prev =>
      prev.includes(serviceId)
        ? prev.filter(id => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const toggleSubServiceSelection = (subServiceId: number) => {
    setSelectedSubServiceIds(prev =>
      prev.includes(subServiceId)
        ? prev.filter(id => id !== subServiceId)
        : [...prev, subServiceId]
    );
  };

  const handleAssign = async () => {
    if (!child) return;

    // Validate that at least one service or sub-service is selected
    if (selectedServiceIds.length === 0 && selectedSubServiceIds.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No Services Selected',
        text: 'Please select at least one service or sub-service to assign.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#f59e0b'
      });
      return;
    }

    setIsAssigning(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // Get child_id from child object (could be child_id or id)
      const childId = parseInt(child.child_id || child.id.replace('#ST-', '') || child.id);
      if (isNaN(childId)) {
        throw new Error('Invalid child ID. Please refresh the page and try again.');
      }

      // API endpoint: POST /admin/child/add-service
      // Request body: { child_id: number, service_id: number }
      // Note: API assigns one service at a time, so we need to loop through selected services
      const assignErrors: string[] = [];
      const assignSuccesses: number[] = [];

      // Assign main services
      for (const serviceId of selectedServiceIds) {
        try {
          const response = await apiClient.post('/admin/child/add-service', {
            child_id: childId,
            service_id: serviceId
          });

          // Validate response
          const isSuccess = 
            response.data?.success === true ||
            response.data?.message?.toLowerCase().includes('success') ||
            response.status === 200 || 
            response.status === 201;

          if (isSuccess) {
            assignSuccesses.push(serviceId);
          } else {
            assignErrors.push(`Failed to assign service ${serviceId}: ${response.data?.message || 'Unknown error'}`);
          }
        } catch (assignErr: any) {
          const errorMsg = assignErr.response?.data?.message || assignErr.message || 'Unknown error';
          assignErrors.push(`Failed to assign service ${serviceId}: ${errorMsg}`);
        }
      }

      // Assign sub-services - need to send both parent service_id and sub_service_id
      for (const subServiceId of selectedSubServiceIds) {
        try {
          // Find the parent service for this sub-service
          let parentServiceId: number | null = null;
          for (const service of services) {
            if (service.subServices && service.subServices.length > 0) {
              const foundSubService = service.subServices.find(sub => {
                const subId = typeof sub.id === 'string' ? parseInt(sub.id) : sub.id;
                return subId === subServiceId;
              });
              if (foundSubService) {
                parentServiceId = typeof service.id === 'string' ? parseInt(service.id) : service.id;
                break;
              }
            }
          }

          if (!parentServiceId) {
            assignErrors.push(`Failed to assign sub-service ${subServiceId}: Parent service not found`);
            continue;
          }

          // Send both service_id (parent) and sub_service_id
          const response = await apiClient.post('/admin/child/add-service', {
            child_id: childId,
            service_id: parentServiceId,
            sub_service_id: subServiceId
          });

          const isSuccess = 
            response.data?.success === true ||
            response.data?.message?.toLowerCase().includes('success') ||
            response.status === 200 || 
            response.status === 201;

          if (isSuccess) {
            assignSuccesses.push(subServiceId);
          } else {
            assignErrors.push(`Failed to assign sub-service ${subServiceId}: ${response.data?.message || 'Unknown error'}`);
          }
        } catch (assignErr: any) {
          const errorMsg = assignErr.response?.data?.message || assignErr.message || 'Unknown error';
          assignErrors.push(`Failed to assign sub-service ${subServiceId}: ${errorMsg}`);
        }
      }

      // Determine overall success
      const totalSelected = selectedServiceIds.length + selectedSubServiceIds.length;
      
      if (assignErrors.length === 0) {
        // All assignments successful
        Swal.fire({
          icon: 'success',
          title: 'Services Assigned!',
          text: `${totalSelected} service${totalSelected === 1 ? ' has' : 's have'} been assigned successfully.`,
          timer: 3000,
          showConfirmButton: false,
          toast: true,
          position: 'top-end'
        });

        // Trigger refresh callback
        if (onAssignSuccess) {
          onAssignSuccess();
        }

        // Close modal
        onClose();
      } else if (assignSuccesses.length > 0) {
        // Partial success
        Swal.fire({
          icon: 'warning',
          title: 'Partially Assigned',
          text: `${assignSuccesses.length} service${assignSuccesses.length === 1 ? ' has' : 's have'} been assigned, but ${assignErrors.length} assignment${assignErrors.length === 1 ? ' failed' : 's failed'}.`,
          html: `${assignSuccesses.length} service${assignSuccesses.length === 1 ? ' has' : 's have'} been assigned, but ${assignErrors.length} assignment${assignErrors.length === 1 ? ' failed' : 's failed'}.<br/><br/><small style="color: #dc2626;">Errors: ${assignErrors.join('; ')}</small>`,
          confirmButtonText: 'OK',
          confirmButtonColor: '#f59e0b'
        });

        // Still trigger refresh to show updated state
        if (onAssignSuccess) {
          onAssignSuccess();
        }
      } else {
        // All assignments failed
        throw new Error(`Failed to assign services: ${assignErrors.join('; ')}`);
      }
    } catch (err: any) {
      console.error('Error assigning services:', err);
      
      // Extract error message
      let errorMessage = 'Failed to assign services. Please try again.';
      
      if (err.response?.status === 401) {
        errorMessage = 'Authentication failed. Please log in again.';
      } else if (err.response?.status === 403) {
        errorMessage = 'You do not have permission to assign services.';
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
      setIsAssigning(false);
    }
  };

  if (!isOpen || !child) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1e293b] rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
              Assign Services
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Select services to assign to {child.name}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <span className="material-symbols-outlined text-[32px] text-slate-400 animate-spin mb-2">sync</span>
              <p className="text-sm text-slate-500 dark:text-slate-400">Loading services...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
              <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">error</span>
              <div className="flex-1">
                <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                  {error}
                </p>
                <button
                  onClick={fetchServices}
                  className="mt-2 text-xs text-red-600 dark:text-red-400 hover:underline"
                >
                  Retry
                </button>
              </div>
            </div>
          ) : services.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <span className="material-symbols-outlined text-4xl mb-2">inventory_2</span>
              <p className="text-sm">No services available</p>
            </div>
          ) : (
            <div className="space-y-3">
              {services.map((service) => {
                const serviceId = typeof service.id === 'string' ? parseInt(service.id) : service.id;
                const isSelected = selectedServiceIds.includes(serviceId);
                const isExpanded = expandedServices.has(serviceId);
                const hasSubServices = service.hasSubServices || service.has_sub_services || (service.subServices && service.subServices.length > 0);
                
                return (
                  <div key={service.id} className="space-y-2">
                    {/* Main Service */}
                    <div className="flex items-start gap-3">
                      {/* No checkbox on left - checkbox only appears on right if NO sub-services */}
                      <div className={`flex-1 p-4 rounded-lg border-2 transition-all ${
                        isSelected && !hasSubServices
                          ? 'border-[#137fec] bg-blue-50 dark:bg-blue-900/20'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                                {service.name}
                              </p>
                              {hasSubServices && (
                                <button
                                  type="button"
                                  onClick={() => toggleServiceExpansion(serviceId)}
                                  className="text-xs text-[#137fec] hover:underline flex items-center gap-1"
                                >
                                  <span className="material-symbols-outlined text-[16px]">
                                    {isExpanded ? 'expand_less' : 'expand_more'}
                                  </span>
                                  {service.subServices && service.subServices.length > 0 
                                    ? `${service.subServices.length} sub-service${service.subServices.length === 1 ? '' : 's'}`
                                    : 'View sub-services'}
                                </button>
                              )}
                            </div>
                            {service.description && (
                              <p className="text-xs text-slate-500 line-clamp-2">
                                {service.description}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {service.daily_rate && (
                              <p className="text-xs text-slate-500 flex-shrink-0">
                                ${typeof service.daily_rate === 'number' ? service.daily_rate.toFixed(2) : service.daily_rate}
                              </p>
                            )}
                            {/* Checkbox on RIGHT side ONLY if NO sub-services */}
                            {!hasSubServices && (
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleServiceSelection(serviceId)}
                                className="w-5 h-5 rounded border-slate-300 text-[#137fec] focus:ring-[#137fec] cursor-pointer"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Sub-Services - Only show if service has sub-services */}
                    {hasSubServices && (
                      <div className={`ml-8 space-y-2 pl-4 border-l-2 border-slate-200 dark:border-slate-700 ${!isExpanded ? 'hidden' : ''}`}>
                        {service.isLoadingSubServices ? (
                          <div className="flex items-center gap-2 py-2 text-xs text-slate-500">
                            <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
                            Loading sub-services...
                          </div>
                        ) : service.subServices && service.subServices.length > 0 ? (
                          service.subServices.map((subService) => {
                            const subServiceId = typeof subService.id === 'string' ? parseInt(subService.id) : subService.id;
                            const isSubSelected = selectedSubServiceIds.includes(subServiceId);
                            
                            return (
                              <div
                                key={subService.id}
                                className={`flex items-center p-3 rounded-lg border-2 transition-all ${
                                  isSubSelected
                                    ? 'border-[#137fec] bg-blue-50 dark:bg-blue-900/20'
                                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                                }`}
                              >
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                                      {subService.name}
                                    </p>
                                    <div className="flex items-center gap-2">
                                      {subService.rate && (
                                        <p className="text-xs text-slate-500 flex-shrink-0">
                                          ${typeof subService.rate === 'number' ? subService.rate.toFixed(2) : subService.rate}
                                        </p>
                                      )}
                                      {/* Checkbox on RIGHT side for sub-services */}
                                      <input
                                        type="checkbox"
                                        checked={isSubSelected}
                                        onChange={() => toggleSubServiceSelection(subServiceId)}
                                        className="w-4 h-4 rounded border-slate-300 text-[#137fec] focus:ring-[#137fec] cursor-pointer"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="text-xs text-slate-400 py-2 italic">
                            No sub-services available
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/20">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Selected: <span className="font-semibold text-slate-900 dark:text-white">
              {selectedServiceIds.length + selectedSubServiceIds.length} item{selectedServiceIds.length + selectedSubServiceIds.length === 1 ? '' : 's'}
              {selectedServiceIds.length > 0 && ` (${selectedServiceIds.length} service${selectedServiceIds.length === 1 ? '' : 's'})`}
              {selectedSubServiceIds.length > 0 && ` (${selectedSubServiceIds.length} sub-service${selectedSubServiceIds.length === 1 ? '' : 's'})`}
            </span>
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
              style={{ fontWeight: 500 }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAssign}
              disabled={isAssigning || (selectedServiceIds.length === 0 && selectedSubServiceIds.length === 0)}
              className="px-4 py-2.5 text-sm text-white bg-[#137fec] rounded-lg hover:bg-[#0f6bd0] transition-all shadow-md shadow-[#137fec]/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              style={{ fontWeight: 500 }}
            >
              {isAssigning ? (
                <>
                  <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                  Assigning...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">assignment</span>
                  Assign
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
