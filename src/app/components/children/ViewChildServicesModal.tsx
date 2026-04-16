import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../../utils/api';
import Swal from 'sweetalert2';

interface ViewChildServicesModalProps {
  isOpen: boolean;
  onClose: () => void;
  child: {
    id: string;
    name: string;
    child_id?: string;
  } | null;
  onRefresh?: () => void;
}

interface ChildProfile {
  id: string;
  student_id: string | null;
  name: string;
  grade: string | null;
  age: string;
  date_of_birth: string;
  profile_image: string | null;
  status: string;
  guardian_name: string;
  guardian_phone: string;
  guardian_email: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  important_note: string;
}

interface Parent {
  user_id: string;
  user_name: string;
  phone: string;
  email: string;
  role: string;
}

interface Service {
  service_id: string;
  service_name: string;
  sub_service_id?: string | number | null;
  sub_service_name?: string | null;
}

interface ReceiptsSummary {
  total_receipts: string;
  total_paid: number | string | null | undefined;
}

interface ChildProfileResponse {
  success: boolean;
  data: {
    child: ChildProfile;
    parents: Parent[];
    services: Service[];
    receipts: ReceiptsSummary;
  };
}

export function ViewChildServicesModal({ isOpen, onClose, child, onRefresh }: ViewChildServicesModalProps) {
  const [childProfile, setChildProfile] = useState<ChildProfile | null>(null);
  const [parents, setParents] = useState<Parent[]>([]);
  const [assignedServices, setAssignedServices] = useState<Service[]>([]);
  const [receiptsSummary, setReceiptsSummary] = useState<ReceiptsSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch child profile when modal opens
  const fetchChildProfile = useCallback(async () => {
    if (!isOpen || !child) return;
    
    setIsLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // Get child_id from child object
      const childId = parseInt(child.child_id || child.id.replace('#ST-', '') || child.id);
      if (isNaN(childId)) {
        throw new Error('Invalid child ID. Please refresh the page and try again.');
      }

      // API endpoint: GET /child/profile/{childId}
      const response = await apiClient.get<ChildProfileResponse>(`/child/profile/${childId}`);

      // Validate response
      if (response.data?.success === true && response.data?.data) {
        const { child: profileData, parents: parentsData, services: servicesData, receipts: receiptsData } = response.data.data;
        
        // Debug: Log the services data structure
        console.log('Services data from API:', servicesData);
        
        // Transform services to ensure consistent structure
        const transformedServices: Service[] = (servicesData || []).map((s: any) => ({
          service_id: String(s.service_id || s.id || s.serviceId || ''),
          service_name: s.service_name || s.name || s.serviceName || 'N/A',
          sub_service_id: s.sub_service_id !== undefined ? s.sub_service_id : (s.subServiceId !== undefined ? s.subServiceId : null),
          sub_service_name: s.sub_service_name || s.subServiceName || null
        }));
        
        console.log('Transformed services:', transformedServices);
        
        setChildProfile(profileData);
        setParents(parentsData || []);
        setAssignedServices(transformedServices);
        setReceiptsSummary(receiptsData || null);
      } else {
        throw new Error('Invalid response format from server.');
      }
    } catch (err: any) {
      console.error('Error fetching child profile:', err);
      
      // If 404, child not found
      if (err.response?.status === 404) {
        setError('Child profile not found.');
      } else {
        setError(err.message || 'Failed to load child profile.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [isOpen, child]);

  useEffect(() => {
    fetchChildProfile();
  }, [fetchChildProfile]);

  // Reset when modal closes
  useEffect(() => {
    if (!isOpen) {
      setChildProfile(null);
      setParents([]);
      setAssignedServices([]);
      setReceiptsSummary(null);
      setError(null);
    }
  }, [isOpen]);

  // Handle delete service
  const handleDelete = async (service: Service) => {
    // Show confirmation dialog
    const serviceDisplayName = service.sub_service_name || service.service_name;
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Remove Service?',
      text: `Are you sure you want to remove "${serviceDisplayName}" from ${childProfile?.name || child?.name}?`,
      showCancelButton: true,
      confirmButtonText: 'Yes, Remove',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280'
    });

    if (!result.isConfirmed) return;

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      const childId = parseInt(child?.child_id || child?.id.replace('#ST-', '') || child?.id || '0');
      if (isNaN(childId)) {
        throw new Error('Invalid child ID.');
      }

      // Debug: Log the service object
      console.log('Service object to delete:', service);
      console.log('Child ID:', childId);

      // API endpoint: POST /admin/child/delete-service
      // Request body: { child_id: number, service_id: number, sub_service_id?: number }
      // Extract service_id - handle multiple possible field names (service_id, id, serviceId)
      let serviceId: number | null = null;
      if (service.service_id !== undefined && service.service_id !== null) {
        serviceId = typeof service.service_id === 'string' 
          ? parseInt(service.service_id) 
          : Number(service.service_id);
      } else if ((service as any).id !== undefined && (service as any).id !== null) {
        serviceId = typeof (service as any).id === 'string' 
          ? parseInt((service as any).id) 
          : Number((service as any).id);
      }
      
      if (!serviceId || isNaN(serviceId)) {
        throw new Error('Invalid service ID. Service data: ' + JSON.stringify(service));
      }

      const requestBody: {
        child_id: number;
        service_id: number;
        sub_service_id?: number | null;
      } = {
        child_id: childId,
        service_id: serviceId
      };

      // Extract sub_service_id - handle multiple possible field names
      let subServiceId: number | null = null;
      if (service.sub_service_id !== null && service.sub_service_id !== undefined && service.sub_service_id !== '') {
        subServiceId = typeof service.sub_service_id === 'string' 
          ? parseInt(service.sub_service_id) 
          : Number(service.sub_service_id);
      } else if ((service as any).subServiceId !== null && (service as any).subServiceId !== undefined && (service as any).subServiceId !== '') {
        subServiceId = typeof (service as any).subServiceId === 'string' 
          ? parseInt((service as any).subServiceId) 
          : Number((service as any).subServiceId);
      }

      // Add sub_service_id only if it exists and is valid
      if (subServiceId !== null && !isNaN(subServiceId) && subServiceId > 0) {
        requestBody.sub_service_id = subServiceId;
      }
      // If sub_service_id is null or undefined, don't include it in the request body

      // Debug: Log the request body
      console.log('Delete service request body:', requestBody);

      const response = await apiClient.post('/admin/child/delete-service', requestBody);
      
      // Debug: Log the response
      console.log('Delete service response:', response.data);

      // Validate response
      const isSuccess = 
        response.data?.success === true ||
        response.data?.message?.toLowerCase().includes('success') ||
        response.status === 200 || 
        response.status === 201;

      if (isSuccess) {
        // Show success alert
        Swal.fire({
          icon: 'success',
          title: 'Service Removed!',
          text: `"${serviceDisplayName}" has been removed successfully.`,
          timer: 3000,
          showConfirmButton: false,
          toast: true,
          position: 'top-end'
        });

        // Refresh the profile
        await fetchChildProfile();
        
        // Trigger parent refresh
        if (onRefresh) {
          onRefresh();
        }
      } else {
        throw new Error(response.data?.message || 'Failed to remove service.');
      }
    } catch (err: any) {
      console.error('Error removing service:', err);
      
      let errorMessage = 'Failed to remove service. Please try again.';
      
      if (err.response?.status === 401) {
        errorMessage = 'Authentication failed. Please log in again.';
      } else if (err.response?.status === 403) {
        errorMessage = 'You do not have permission to remove services.';
      } else if (err.response?.status === 404) {
        errorMessage = 'Service not found.';
      } else if (err.response?.status >= 500) {
        errorMessage = 'Server error. Please try again later.';
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.message) {
        errorMessage = err.message;
      }

      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: errorMessage,
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
    }
  };

  if (!isOpen || !child) return null;

  // Format date helper
  const formatDate = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });
    } catch (e) {
      return dateString;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1e293b] rounded-xl shadow-2xl max-w-5xl w-full max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
              Child Profile
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {childProfile?.name || child.name} - Complete Information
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
              <p className="text-sm text-slate-500 dark:text-slate-400">Loading child profile...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
              <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">error</span>
              <div className="flex-1">
                <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                  {error}
                </p>
                <button
                  onClick={fetchChildProfile}
                  className="mt-2 text-xs text-red-600 dark:text-red-400 hover:underline"
                >
                  Retry
                </button>
              </div>
            </div>
          ) : childProfile ? (
            <div className="space-y-6">
              {/* Child Information Section */}
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-6">
                <h4 className="text-sm text-slate-900 dark:text-white mb-4 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                  Child Information
                </h4>
                <div className="flex flex-col md:flex-row gap-30 items-start md:items-center">
                  {/* Profile Image - Left Side */}
                  {childProfile.profile_image ? (
                    <div className="flex-shrink-0">
                      <img 
                        src={childProfile.profile_image} 
                        alt={childProfile.name}
                        className="h-32 w-32 rounded-full object-cover border-4 border-white dark:border-slate-700 ring-2 ring-slate-200 dark:ring-slate-600 shadow-lg"
                        onError={(e) => {
                          // Hide image on error
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                        }}
                      />
                    </div>
                  ) : (
                    <div className="flex-shrink-0">
                      <div className="h-32 w-32 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-3xl border-4 border-white dark:border-slate-700 ring-2 ring-slate-200 dark:ring-slate-600 shadow-lg" style={{ fontWeight: 700 }}>
                        {childProfile.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2)}
                      </div>
                    </div>
                  )}
                  
                  {/* Child Details - Right Side */}
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Name</p>
                      <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                        {childProfile.name}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">ID</p>
                      <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                        {childProfile.student_id || `#ST-${childProfile.id}`}
                      </p>
                    </div>
                    {childProfile.grade && (
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Grade</p>
                        <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                          {childProfile.grade}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Age</p>
                      <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                        {childProfile.age} {childProfile.age === '1' ? 'Year' : 'Years'} Old
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Date of Birth</p>
                      <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                        {formatDate(childProfile.date_of_birth)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Status</p>
                      <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs ${
                        childProfile.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/10 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20'
                          : 'bg-slate-100 text-slate-600 ring-1 ring-slate-300/50 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700'
                      }`} style={{ fontWeight: 500 }}>
                        <span className={`w-1.5 h-1.5 rounded-full ${childProfile.status === 'active' ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                        {childProfile.status || 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Guardian Information */}
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-6">
                <h4 className="text-sm text-slate-900 dark:text-white mb-4 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                  Guardian Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Name</p>
                    <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                      {childProfile.guardian_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Phone</p>
                    <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                      {childProfile.guardian_phone}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Email</p>
                    <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                      {childProfile.guardian_email}
                    </p>
                  </div>
                </div>
              </div>

              {/* Parents Information */}
              {parents.length > 0 && (
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-6">
                  <h4 className="text-sm text-slate-900 dark:text-white mb-4 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                    Parents ({parents.length})
                  </h4>
                  <div className="space-y-3">
                    {parents.map((parent, index) => (
                      <div key={parent.user_id || index} className="flex items-start gap-3 p-3 bg-white dark:bg-slate-700/50 rounded-lg">
                        <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400" style={{ fontWeight: 600 }}>
                          {parent.user_name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                              {parent.user_name}
                            </p>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400" style={{ fontWeight: 500 }}>
                              {parent.role}
                            </span>
                          </div>
                          <div className="flex flex-col gap-1 text-xs text-slate-500 dark:text-slate-400">
                            <div className="flex items-center gap-1">
                              <span className="material-symbols-outlined text-[14px]">call</span>
                              {parent.phone}
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="material-symbols-outlined text-[14px]">mail</span>
                              {parent.email}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Emergency Contact */}
              <div className="bg-red-50 dark:bg-red-900/10 rounded-lg p-6 border border-red-100 dark:border-red-900/30">
                <h4 className="text-sm text-red-800 dark:text-red-300 mb-4 uppercase tracking-wider flex items-center gap-2" style={{ fontWeight: 600 }}>
                  <span className="material-symbols-outlined text-[18px]">emergency</span>
                  Emergency Contact
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-red-700 dark:text-red-400 mb-1">Name</p>
                    <p className="text-sm text-red-900 dark:text-red-200" style={{ fontWeight: 500 }}>
                      {childProfile.emergency_contact_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-red-700 dark:text-red-400 mb-1">Phone</p>
                    <p className="text-sm text-red-900 dark:text-red-200" style={{ fontWeight: 500 }}>
                      {childProfile.emergency_contact_phone}
                    </p>
                  </div>
                </div>
              </div>

              {/* Important Note */}
              {childProfile.important_note && (
                <div className="bg-blue-50 dark:bg-blue-900/10 rounded-lg p-6 border border-blue-100 dark:border-blue-900/30">
                  <h4 className="text-sm text-blue-800 dark:text-blue-300 mb-2 flex items-center gap-2" style={{ fontWeight: 600 }}>
                    <span className="material-symbols-outlined text-[18px]">info</span>
                    Important Note
                  </h4>
                  <p className="text-sm text-blue-700 dark:text-blue-400 leading-relaxed">
                    {childProfile.important_note}
                  </p>
                </div>
              )}

              {/* Receipts Summary */}
              {receiptsSummary && (
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-6">
                  <h4 className="text-sm text-slate-900 dark:text-white mb-4 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                    Receipts Summary
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Total Receipts</p>
                      <p className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                        {receiptsSummary.total_receipts}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Total Paid</p>
                      <p className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                        ${(typeof receiptsSummary.total_paid === 'number' 
                          ? receiptsSummary.total_paid 
                          : parseFloat(String(receiptsSummary.total_paid || '0')) || 0
                        ).toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Assigned Services */}
              <div>
                <h4 className="text-sm text-slate-900 dark:text-white mb-4 uppercase tracking-wider" style={{ fontWeight: 600 }}>
                  Assigned Services ({assignedServices.length})
                </h4>
                {assignedServices.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                    <span className="material-symbols-outlined text-4xl mb-2">inventory_2</span>
                    <p className="text-sm">No services assigned to this child</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700" style={{ fontWeight: 600 }}>
                        <tr>
                          <th className="px-4 py-3">Service Name</th>
                          <th className="px-4 py-3">Service ID</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {assignedServices.map((service, index) => (
                          <tr key={service.service_id || index} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-2">
                                <span className="material-symbols-outlined text-[18px] text-slate-400">category</span>
                                <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                                  {service.sub_service_name || service.service_name}
                                </p>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <span className="text-sm text-slate-600 dark:text-slate-400 font-mono">
                                {service.service_id}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/10 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20" style={{ fontWeight: 500 }}>
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                Active
                              </span>
                            </td>
                            <td className="px-4 py-4 text-right">
                              <button
                                onClick={() => handleDelete(service)}
                                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                title="Remove service"
                              >
                                <span className="material-symbols-outlined text-[20px]">delete</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/20">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {childProfile && (
              <>
                Services: <span className="font-semibold text-slate-900 dark:text-white">{assignedServices.length}</span>
                {receiptsSummary && (
                  <> • Receipts: <span className="font-semibold text-slate-900 dark:text-white">{receiptsSummary.total_receipts}</span></>
                )}
              </>
            )}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
            style={{ fontWeight: 500 }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
