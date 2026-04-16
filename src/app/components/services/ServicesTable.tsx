import { useState, useEffect } from "react";
import { addService as addServiceApi, fetchServicesList, toggleServiceStatus, updateService as updateServiceApi, deleteService as deleteServiceApi, addSubService as addSubServiceApi, fetchSubServicesList, deleteSubService as deleteSubServiceApi, updateSubService as updateSubServiceApi } from "../../services/servicesApi";
import type { ApiService, ApiSubService } from "../../services/servicesApi";
import Swal from 'sweetalert2';

interface SubService {
  id: string;
  name: string;
  rate: string;
}

interface Service {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  rate: string;
  enabled: boolean;
  hasSubServices: boolean;
  subServices?: SubService[];
}

export function ServicesTable() {
  const [services, setServices] = useState<Service[]>([]);
  const [isLoadingServices, setIsLoadingServices] = useState(true);
  const [servicesError, setServicesError] = useState<string | null>(null);

  const [isAddServiceOpen, setIsAddServiceOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [managingSubServices, setManagingSubServices] =
    useState<Service | null>(null);

  // New service form
  const [newServiceForm, setNewServiceForm] = useState({
    name: "",
    description: "",
    rate: "",
  });
  const [isAddingService, setIsAddingService] = useState(false);
  const [addServiceError, setAddServiceError] = useState<string | null>(null);

  // Edit service state
  const [isUpdatingService, setIsUpdatingService] = useState(false);
  const [updateServiceError, setUpdateServiceError] = useState<string | null>(null);

  // Add sub-service state
  const [isAddingSubService, setIsAddingSubService] = useState(false);
  const [addSubServiceError, setAddSubServiceError] = useState<string | null>(null);
  const [isLoadingSubServices, setIsLoadingSubServices] = useState(false);
  const [subServicesError, setSubServicesError] = useState<string | null>(null);
  const [isDeletingSubService, setIsDeletingSubService] = useState<string | null>(null); // Track which sub-service is being deleted
  const [isUpdatingSubService, setIsUpdatingSubService] = useState<string | null>(null); // Track which sub-service is being updated

  /**
   * Get relevant icon based on service name/type
   */
  const getServiceIcon = (serviceName: string): string => {
    const name = serviceName.toLowerCase();
    
    // Food/Meal related services
    if (name.includes('lunch') || name.includes('meal') || name.includes('food') || name.includes('breakfast') || name.includes('dinner') || name.includes('snack')) {
      return 'restaurant';
    }
    
    // Transportation services
    if (name.includes('bus') || name.includes('transport') || name.includes('pickup') || name.includes('dropoff')) {
      return 'directions_bus';
    }
    
    // Aftercare/After school care
    if (name.includes('aftercare') || name.includes('after') || name.includes('care')) {
      return 'child_care';
    }
    
    // Enrichment/Educational services
    if (name.includes('enrichment') || name.includes('art') || name.includes('music') || name.includes('dance') || name.includes('sport')) {
      return 'palette';
    }
    
    // Sports/Physical activities
    if (name.includes('sport') || name.includes('gym') || name.includes('fitness')) {
      return 'sports_soccer';
    }
    
    // Learning/Educational
    if (name.includes('learning') || name.includes('tutoring') || name.includes('class')) {
      return 'menu_book';
    }
    
    // Default fallback
    return 'category';
  };

  /**
   * Transform API service to UI service format
   */
  const transformApiServiceToService = (apiService: ApiService): Service => {
    const colors = ['orange', 'yellow', 'indigo', 'pink', 'green', 'blue', 'purple', 'red'];
    
    const serviceIdNum = typeof apiService.id === 'string' 
      ? parseInt(apiService.id) || 0 
      : apiService.id || 0;
    const colorIndex = serviceIdNum % colors.length;
    
    // Get relevant icon based on service name
    const relevantIcon = apiService.icon || getServiceIcon(apiService.name);

    // Transform sub-services if they exist
    const subServices: SubService[] | undefined = apiService.subServices?.map((sub) => ({
      id: String(sub.id || Date.now()),
      name: sub.name,
      rate: String(sub.rate || '0.00'),
    }));

    // Check enabled status from multiple possible fields
    // API may return status as: enabled (boolean/1/0), status (1/0), or in other formats
    // When adding new service, database defaults to status 1 (enabled), so we check both fields
    const enabledValue = apiService.enabled !== undefined 
      ? apiService.enabled 
      : (apiService as any).status !== undefined 
        ? (apiService as any).status 
        : undefined;
    
    // Convert to boolean: true if value is true, 1, or '1', false otherwise
    // If no value provided, default to true (since new services default to status 1 in DB)
    const isEnabled = enabledValue !== undefined
      ? (enabledValue === true || enabledValue === 1 || enabledValue === '1' || String(enabledValue) === '1')
      : true; // Default to enabled (true) for new services when status not provided

    // Get rate from API response - check daily_rate first (API field), then rate (fallback)
    const apiRate = (apiService as any).daily_rate !== undefined 
      ? (apiService as any).daily_rate 
      : apiService.rate !== undefined 
        ? apiService.rate 
        : undefined;
    
    const serviceRate = apiRate !== undefined && apiRate !== null
      ? String(apiRate)
      : '0.00';

    return {
      id: String(apiService.id),
      name: apiService.name,
      description: apiService.description || '',
      icon: relevantIcon,
      color: apiService.color || colors[colorIndex],
      rate: serviceRate,
      enabled: isEnabled,
      hasSubServices: Boolean(apiService.hasSubServices || (apiService as any).has_sub_services || (subServices && subServices.length > 0)),
      subServices,
    };
  };

  // Fetch services from API on component mount
  useEffect(() => {
    const loadServices = async () => {
      setIsLoadingServices(true);
      setServicesError(null);

      try {
        const apiServices = await fetchServicesList();
        const transformedServices = apiServices.map(transformApiServiceToService);
        
        // Get disabled services from localStorage (persisted across page reloads)
        const storedDisabledServices = localStorage.getItem('disabled_services');
        let disabledServicesMap = new Map<string, Service>();
        
        if (storedDisabledServices) {
          try {
            const parsed = JSON.parse(storedDisabledServices);
            if (Array.isArray(parsed)) {
              parsed.forEach((service: Service) => {
                disabledServicesMap.set(service.id, service);
              });
            }
          } catch (e) {
            console.warn('Failed to parse stored disabled services:', e);
          }
        }
        
        // Merge API services with stored disabled services
        setServices((prevServices) => {
          // Create a map starting with ALL API services (including disabled ones if API returns them)
          const servicesMap = new Map(transformedServices.map(s => [s.id, s]));
          
          // Add any disabled services from localStorage that aren't in API response
          // This handles cases where API filters out disabled services
          disabledServicesMap.forEach((disabledService, id) => {
            if (!servicesMap.has(id)) {
              // Service not in API response - add from localStorage if it's disabled
              if (!disabledService.enabled) {
                servicesMap.set(id, disabledService);
              }
            } else {
              // Service exists in API - use API data (API is source of truth for current status)
              const apiService = servicesMap.get(id);
              if (apiService) {
                servicesMap.set(id, apiService);
              }
            }
          });
          
          // Also merge with any existing services in state (for non-initial loads)
          prevServices.forEach(prevService => {
            if (!servicesMap.has(prevService.id) && !prevService.enabled) {
              // Preserve disabled services from state that aren't in API or localStorage
              servicesMap.set(prevService.id, prevService);
            }
          });
          
          const mergedServices = Array.from(servicesMap.values());
          
          // Update localStorage with current disabled services (for future reloads)
          const currentDisabledServices = mergedServices.filter(s => !s.enabled);
          try {
            localStorage.setItem('disabled_services', JSON.stringify(currentDisabledServices));
          } catch (e) {
            console.warn('Failed to save disabled services to localStorage:', e);
          }
          
          return mergedServices;
        });

        // Fetch sub-services for all services that have them
        const servicesWithSubServices = transformedServices.filter(
          (service) => service.hasSubServices
        );

        // Fetch sub-services for each service that has them
        const subServicesPromises = servicesWithSubServices.map(async (service) => {
          try {
            const serviceIdNum = parseInt(service.id) || 0;
            if (!serviceIdNum) return null;

            const apiSubServices = await fetchSubServicesList(serviceIdNum);

            // Transform API sub-services to UI format
            const transformedSubServices: SubService[] = apiSubServices.map((apiSub) => ({
              id: String(apiSub.id || Date.now()),
              name: apiSub.name,
              rate: String((apiSub as any).daily_rate !== undefined 
                ? (apiSub as any).daily_rate 
                : apiSub.rate !== undefined 
                  ? apiSub.rate 
                  : '0.00'),
            }));

            return {
              serviceId: service.id,
              subServices: transformedSubServices,
            };
          } catch (error) {
            console.error(`Error loading sub-services for service ${service.id}:`, error);
            return null;
          }
        });

        // Wait for all sub-services to be fetched
        const subServicesResults = await Promise.all(subServicesPromises);

        // Update services with fetched sub-services
        setServices((prevServices) =>
          prevServices.map((service) => {
            const subServicesResult = subServicesResults.find(
              (result) => result && result.serviceId === service.id
            );
            if (subServicesResult && subServicesResult.subServices.length > 0) {
              // Calculate total from sub-services and update the service rate
              const totalFromSubServices = subServicesResult.subServices.reduce(
                (total, sub) => total + (parseFloat(sub.rate) || 0),
                0
              );
              return {
                ...service,
                subServices: subServicesResult.subServices,
                hasSubServices: true,
                rate: totalFromSubServices.toFixed(2), // Update rate to sum of sub-services
              };
            }
            return service;
          })
        );
      } catch (error: any) {
        setServicesError(error.message || 'Failed to load services. Please try again.');
        console.error('Error loading services:', error);
      } finally {
        setIsLoadingServices(false);
      }
    };

    loadServices();
  }, []);

  // Fetch sub-services when modal opens
  useEffect(() => {
    const loadSubServices = async () => {
      if (!managingSubServices) return;

      setIsLoadingSubServices(true);
      setSubServicesError(null);

      try {
        const serviceIdNum = parseInt(managingSubServices.id) || 0;
        if (!serviceIdNum) {
          throw new Error('Invalid service ID.');
        }

        const apiSubServices = await fetchSubServicesList(serviceIdNum);

        // Transform API sub-services to UI format
        const transformedSubServices: SubService[] = apiSubServices.map((apiSub) => ({
          id: String(apiSub.id || Date.now()),
          name: apiSub.name,
          rate: String((apiSub as any).daily_rate !== undefined 
            ? (apiSub as any).daily_rate 
            : apiSub.rate !== undefined 
              ? apiSub.rate 
              : '0.00'),
        }));

        // Update managingSubServices with fetched sub-services
        setManagingSubServices((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            subServices: transformedSubServices,
            hasSubServices: transformedSubServices.length > 0,
          };
        });

        // Also update the main services array
        setServices((prevServices) =>
          prevServices.map((s) =>
            s.id === managingSubServices.id
              ? {
                  ...s,
                  subServices: transformedSubServices,
                  hasSubServices: transformedSubServices.length > 0,
                }
              : s
          )
        );
      } catch (error: any) {
        setSubServicesError(error.message || 'Failed to load sub-services. Please try again.');
        console.error('Error loading sub-services:', error);
      } finally {
        setIsLoadingSubServices(false);
      }
    };

    loadSubServices();
  }, [managingSubServices?.id]); // Only fetch when service ID changes

  const getColorClasses = (color: string) => {
    const colors: Record<string, string> = {
      orange:
        "bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400",
      yellow:
        "bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400",
      indigo:
        "bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400",
      pink: "bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-400",
      green:
        "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
      blue: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
      purple:
        "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
      red: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
    };
    return colors[color] || colors.orange;
  };

  const toggleService = async (id: string) => {
    // Find the service to get current status
    const service = services.find((s) => s.id === id);
    if (!service) return;

    // Calculate new status (toggle: if currently ON, send false; if OFF, send true)
    const currentStatus = service.enabled;
    const newStatus = !currentStatus; // Toggle the status
    const serviceIdNum = parseInt(id) || 0;

    // Optimistic update - update UI immediately
    setServices((prevServices) => {
      const updated = prevServices.map((s) => (s.id === id ? { ...s, enabled: newStatus } : s));
      
      // Update localStorage to persist disabled services across page reloads
      const disabledServices = updated.filter(s => !s.enabled);
      try {
        localStorage.setItem('disabled_services', JSON.stringify(disabledServices));
      } catch (e) {
        console.warn('Failed to save disabled services to localStorage:', e);
      }
      
      return updated;
    });

    try {
      // Call API to toggle service status
      // Request: { api_token, service_id, status: boolean }
      // status: true = enabled (1 in DB), false = disabled (0 in DB)
      await toggleServiceStatus(serviceIdNum, newStatus);
      
      // API call successful, UI already updated optimistically
    } catch (error: any) {
      // Revert optimistic update on error
      setServices((prevServices) => {
        const reverted = prevServices.map((s) => (s.id === id ? { ...s, enabled: currentStatus } : s));
        
        // Update localStorage with reverted state
        const disabledServices = reverted.filter(s => !s.enabled);
        try {
          localStorage.setItem('disabled_services', JSON.stringify(disabledServices));
        } catch (e) {
          console.warn('Failed to save disabled services to localStorage:', e);
        }
        
        return reverted;
      });
      
      // Show error message
      console.error('Error toggling service status:', error);
      alert(error.message || 'Failed to toggle service status. Please try again.');
    }
  };

  const updateServiceRate = (id: string, rate: string) => {
    setServices(services.map((s) => (s.id === id ? { ...s, rate } : s)));
  };


  const handleAddService = async () => {
    // Clear previous errors
    setAddServiceError(null);

    // Validate required fields
    if (!newServiceForm.name.trim()) {
      setAddServiceError('Service name is required.');
      return;
    }

    // Validate rate is a valid number
    const rateNumber = parseFloat(newServiceForm.rate);
    if (isNaN(rateNumber) || rateNumber < 0) {
      setAddServiceError('Rate must be a valid number greater than or equal to 0.');
      return;
    }

    setIsAddingService(true);

    try {
      // Prepare request body exactly as API expects
      // Backend expects "daily_rate" field name, not "rate"
      const requestBody = {
        name: newServiceForm.name.trim(),
        description: newServiceForm.description.trim() || '',
        daily_rate: rateNumber,
      };

      // Log request for debugging
      console.log('Sending request:', requestBody);
      
      // Call the API to add service
      const apiService = await addServiceApi(requestBody);

      // Transform API response to UI format
      const newService = transformApiServiceToService(apiService);
      
      // Add to services list, replacing existing service with same ID to prevent duplicate keys
      // This ensures React keys remain unique even if API returns duplicate IDs
      setServices((prevServices) => {
        const existingIndex = prevServices.findIndex(s => s.id === newService.id);
        let updated: Service[];
        if (existingIndex >= 0) {
          // Replace existing service with same ID
          updated = [...prevServices];
          updated[existingIndex] = newService;
        } else {
          // Append new service if ID doesn't exist
          updated = [...prevServices, newService];
        }
        
        // Update localStorage with disabled services
        const disabledServices = updated.filter(s => !s.enabled);
        try {
          localStorage.setItem('disabled_services', JSON.stringify(disabledServices));
        } catch (e) {
          console.warn('Failed to save disabled services to localStorage:', e);
        }
        
        return updated;
      });
      
      // Reset form and close only on success
      setNewServiceForm({ name: "", description: "", rate: "" });
      setIsAddServiceOpen(false);
      
      // Show success alert using SweetAlert2
      Swal.fire({
        icon: 'success',
        title: 'Success!',
        text: 'Service added successfully',
        timer: 3000,
        showConfirmButton: false,
        toast: true,
        position: 'top-end'
      });
    } catch (error: any) {
      // Extract error message from API response
      let errorMessage = 'Failed to add service. Please try again.';
      
      if (error.message) {
        errorMessage = error.message;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      }
      
      setAddServiceError(errorMessage);
      console.error('Error adding service:', error);
      
      // Log full error details for debugging
      if (error.response?.data) {
        console.error('Server response:', error.response.data);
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
      setIsAddingService(false);
    }
  };

  const handleDeleteService = async (id: string) => {
    // Find the service to check for sub-services
    const service = services.find((s) => s.id === id);
    if (!service) {
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: 'Service not found.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
      return;
    }

    // Check if service has sub-services
    if (service.hasSubServices && service.subServices && service.subServices.length > 0) {
      // Show warning that sub-services must be deleted first
      Swal.fire({
        icon: 'warning',
        title: 'Cannot Delete Service',
        text: 'Please delete all sub-services before deleting this service.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#f59e0b'
      });
      return;
    }

    // If no sub-services, show confirmation dialog using SweetAlert2
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Are you sure?',
      text: 'You are about to delete this service. This action cannot be undone.',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      reverseButtons: true
    });

    // User cancelled
    if (!result.isConfirmed) {
      return;
    }

    const serviceIdNum = parseInt(id) || 0;
    if (!serviceIdNum) {
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: 'Invalid service ID.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
      return;
    }

    try {
      // Call the API to delete service
      await deleteServiceApi(serviceIdNum);

      // Remove service from local state only on success
      setServices((prevServices) => {
        const updated = prevServices.filter((s) => s.id !== id);
        
        // Remove deleted service from localStorage
        const disabledServices = updated.filter(s => !s.enabled);
        try {
          localStorage.setItem('disabled_services', JSON.stringify(disabledServices));
        } catch (e) {
          console.warn('Failed to update disabled services in localStorage:', e);
        }
        
        return updated;
      });

      // Show success alert using SweetAlert2
      Swal.fire({
        icon: 'success',
        title: 'Deleted!',
        text: 'Service has been deleted successfully.',
        timer: 3000,
        showConfirmButton: false,
        toast: true,
        position: 'top-end'
      });
    } catch (error: any) {
      // Extract error message from API response
      let errorMessage = 'Failed to delete service. Please try again.';
      
      if (error.message) {
        errorMessage = error.message;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      }
      
      console.error('Error deleting service:', error);
      
      // Log full error details for debugging
      if (error.response?.data) {
        console.error('Server response:', error.response.data);
      }

      // Show error alert using SweetAlert2
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: errorMessage,
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
    }
  };

  const handleEditService = (service: Service) => {
    setEditingService({ ...service });
    setUpdateServiceError(null); // Clear previous errors when opening edit modal
  };

  const handleUpdateService = async () => {
    if (!editingService) return;

    // Clear previous errors
    setUpdateServiceError(null);

    // Validate required fields
    if (!editingService.name.trim()) {
      setUpdateServiceError('Service name is required.');
      return;
    }

    // Validate rate is a valid number
    const rateNumber = parseFloat(editingService.rate);
    if (isNaN(rateNumber) || rateNumber < 0) {
      setUpdateServiceError('Rate must be a valid number greater than or equal to 0.');
      return;
    }

    setIsUpdatingService(true);

    try {
      const serviceIdNum = parseInt(editingService.id) || 0;
      
      // Prepare request body exactly as API expects
      const requestBody = {
        name: editingService.name.trim(),
        description: editingService.description.trim() || '',
        daily_rate: rateNumber,
      };

      // Call the API to update service
      await updateServiceApi(serviceIdNum, requestBody);

      // Update local state with the edited service
      setServices((prevServices) => {
        const updated = prevServices.map((s) => (s.id === editingService.id ? editingService : s));
        
        // Update localStorage if service status changed
        const disabledServices = updated.filter(s => !s.enabled);
        try {
          localStorage.setItem('disabled_services', JSON.stringify(disabledServices));
        } catch (e) {
          console.warn('Failed to save disabled services to localStorage:', e);
        }
        
        return updated;
      });
      
      // Close modal only on success
      setEditingService(null);
      
      // Show success alert using SweetAlert2
      Swal.fire({
        icon: 'success',
        title: 'Success!',
        text: 'Service updated successfully',
        timer: 3000,
        showConfirmButton: false,
        toast: true,
        position: 'top-end'
      });
    } catch (error: any) {
      // Extract error message from API response
      let errorMessage = 'Failed to update service. Please try again.';
      
      if (error.message) {
        errorMessage = error.message;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      }
      
      setUpdateServiceError(errorMessage);
      console.error('Error updating service:', error);
      
      // Log full error details for debugging
      if (error.response?.data) {
        console.error('Server response:', error.response.data);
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
      setIsUpdatingService(false);
    }
  };

  // Sub-services management
  const addSubService = async (
    serviceId: string,
    subServiceName: string,
    subServiceRate: string
  ) => {
    // Clear previous errors
    setAddSubServiceError(null);

    // Validate required fields
    if (!subServiceName.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Validation Error',
        text: 'Sub-service name is required.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#f59e0b'
      });
      return;
    }

    // Validate rate is a valid number
    const rateNumber = parseFloat(subServiceRate);
    if (isNaN(rateNumber) || rateNumber < 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Validation Error',
        text: 'Rate must be a valid number greater than or equal to 0.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#f59e0b'
      });
      return;
    }

    const serviceIdNum = parseInt(serviceId) || 0;
    if (!serviceIdNum) {
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: 'Invalid service ID.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
      return;
    }

    setIsAddingSubService(true);

    try {
      // Prepare request body exactly as API expects
      const requestBody = {
        name: subServiceName.trim(),
        description: '', // UI doesn't have description field, using empty string
        daily_rate: rateNumber,
      };

      // Call the API to add sub-service
      const apiSubService = await addSubServiceApi(serviceIdNum, requestBody);

      // Transform API response to UI format
      const newSubService: SubService = {
        id: String(apiSubService.id || Date.now()),
        name: apiSubService.name,
        rate: String(apiSubService.rate || rateNumber),
      };

      // Update services state with the new sub-service
      setServices(
        services.map((s) => {
          if (s.id === serviceId) {
            const newSubServices = [...(s.subServices || []), newSubService];
            const totalRate =
              calculateSubServicesTotal(newSubServices).toFixed(2);
            const updatedService = {
              ...s,
              hasSubServices: true,
              subServices: newSubServices,
              rate: totalRate,
            };
            // Update managingSubServices if this is the service being managed
            if (managingSubServices?.id === serviceId) {
              setManagingSubServices(updatedService);
            }
            return updatedService;
          }
          return s;
        })
      );

      // Clear input fields after successful addition
      const nameInput = document.getElementById(
        `new-sub-service-${serviceId}`
      ) as HTMLInputElement;
      const rateInput = document.getElementById(
        `new-sub-service-rate-${serviceId}`
      ) as HTMLInputElement;
      if (nameInput) nameInput.value = '';
      if (rateInput) rateInput.value = '';

      // Show success alert using SweetAlert2
      Swal.fire({
        icon: 'success',
        title: 'Added!',
        text: 'Sub-service has been added successfully.',
        timer: 3000,
        showConfirmButton: false,
        toast: true,
        position: 'top-end'
      });
    } catch (error: any) {
      // Extract error message from API response
      let errorMessage = 'Failed to add sub-service. Please try again.';
      
      if (error.message) {
        errorMessage = error.message;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      }
      
      console.error('Error adding sub-service:', error);
      
      // Log full error details for debugging
      if (error.response?.data) {
        console.error('Server response:', error.response.data);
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
      setIsAddingSubService(false);
    }
  };

  const updateSubService = (
    serviceId: string,
    subServiceId: string,
    newName: string,
    newRate: string
  ) => {
    setServices(
      services.map((s) => {
        if (s.id === serviceId) {
          const updatedSubServices = s.subServices?.map((sub) =>
            sub.id === subServiceId
              ? { ...sub, name: newName, rate: newRate }
              : sub
          );
          const totalRate =
            calculateSubServicesTotal(updatedSubServices).toFixed(2);
          const updatedService = {
            ...s,
            subServices: updatedSubServices,
            rate: totalRate,
          };
          // Update managingSubServices if this is the service being managed
          if (managingSubServices?.id === serviceId) {
            setManagingSubServices(updatedService);
          }
          return updatedService;
        }
        return s;
      })
    );
  };

  const handleUpdateSubService = async (serviceId: string, subServiceId: string) => {
    // Find the sub-service to get current values
    const service = services.find((s) => s.id === serviceId);
    if (!service) {
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: 'Service not found.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
      return;
    }

    const subService = service.subServices?.find((sub) => sub.id === subServiceId);
    if (!subService) {
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: 'Sub-service not found.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
      return;
    }

    // Validate required fields
    if (!subService.name.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Validation Error',
        text: 'Sub-service name is required.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#f59e0b'
      });
      return;
    }

    // Validate rate is a valid number
    const rateNumber = parseFloat(subService.rate);
    if (isNaN(rateNumber) || rateNumber < 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Validation Error',
        text: 'Rate must be a valid number greater than or equal to 0.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#f59e0b'
      });
      return;
    }

    const subServiceIdNum = parseInt(subServiceId) || 0;
    if (!subServiceIdNum) {
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: 'Invalid sub-service ID.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
      return;
    }

    setIsUpdatingSubService(subServiceId); // Track which sub-service is being updated

    try {
      // Prepare request body exactly as API expects
      const requestBody = {
        sub_service_id: subServiceIdNum,
        name: subService.name.trim(),
        description: '', // UI doesn't have description field, using empty string
        daily_rate: rateNumber,
        status: true, // Default to true (enabled)
      };

      // Call the API to update sub-service
      await updateSubServiceApi(requestBody);

      // Show success alert using SweetAlert2
      Swal.fire({
        icon: 'success',
        title: 'Updated!',
        text: 'Sub-service has been updated successfully.',
        timer: 3000,
        showConfirmButton: false,
        toast: true,
        position: 'top-end'
      });

      // State is already updated via updateSubService when user edits inputs
      // No need to update again here since we're just saving the current state
    } catch (error: any) {
      // Extract error message from API response
      let errorMessage = 'Failed to update sub-service. Please try again.';
      
      if (error.message) {
        errorMessage = error.message;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      }
      
      console.error('Error updating sub-service:', error);
      
      // Log full error details for debugging
      if (error.response?.data) {
        console.error('Server response:', error.response.data);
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
      setIsUpdatingSubService(null); // Reset updating state
    }
  };

  const deleteSubService = async (serviceId: string, subServiceId: string) => {
    // Show confirmation dialog using SweetAlert2
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Are you sure?',
      text: 'You are about to delete this sub-service. This action cannot be undone.',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      reverseButtons: true
    });

    // User cancelled
    if (!result.isConfirmed) {
      return;
    }

    const subServiceIdNum = parseInt(subServiceId) || 0;
    if (!subServiceIdNum) {
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: 'Invalid sub-service ID.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
      return;
    }

    setIsDeletingSubService(subServiceId); // Track which sub-service is being deleted

    try {
      // Call the API to delete sub-service
      await deleteSubServiceApi(subServiceIdNum);

      // Update services state - remove the deleted sub-service
      setServices(
        services.map((s) => {
          if (s.id === serviceId) {
            const updatedSubServices =
              s.subServices?.filter((sub) => sub.id !== subServiceId) || [];
            const totalRate =
              updatedSubServices.length > 0
                ? calculateSubServicesTotal(updatedSubServices).toFixed(2)
                : '0.00';
            const updatedService = {
              ...s,
              subServices: updatedSubServices,
              hasSubServices: updatedSubServices.length > 0,
              rate: totalRate,
            };
            // Update managingSubServices if this is the service being managed
            if (managingSubServices?.id === serviceId) {
              setManagingSubServices(updatedService);
            }
            return updatedService;
          }
          return s;
        })
      );

      // Show success alert using SweetAlert2
      Swal.fire({
        icon: 'success',
        title: 'Deleted!',
        text: 'Sub-service has been deleted successfully.',
        timer: 3000,
        showConfirmButton: false,
        toast: true,
        position: 'top-end'
      });
    } catch (error: any) {
      // Extract error message from API response
      let errorMessage = 'Failed to delete sub-service. Please try again.';
      
      if (error.message) {
        errorMessage = error.message;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      }
      
      console.error('Error deleting sub-service:', error);
      
      // Log full error details for debugging
      if (error.response?.data) {
        console.error('Server response:', error.response.data);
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
      setIsDeletingSubService(null); // Reset deleting state
    }
  };

  // Calculate total of sub-services
  const calculateSubServicesTotal = (subServices?: SubService[]) => {
    if (!subServices || subServices.length === 0) return 0;
    return subServices.reduce(
      (total, sub) => total + (parseFloat(sub.rate) || 0),
      0
    );
  };

  return (
    <>
  
      {/* Services Table */}
      <div
        className="bg-white dark:bg-[#1a2632] rounded-xl overflow-hidden"
        style={{
          boxShadow:
            "0 0 0 1px rgba(19, 127, 236, 0.1), 0 2px 8px rgba(19, 127, 236, 0.05)",
        }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                <th
                  className="px-6 py-4 text-xs text-slate-500 uppercase tracking-wider w-[35%]"
                  style={{ fontWeight: 600 }}
                >
                  Service Name &amp; Description
                </th>
                <th
                  className="px-6 py-4 text-xs text-slate-500 uppercase tracking-wider text-center w-[15%]"
                  style={{ fontWeight: 600 }}
                >
                  Sub-Services
                </th>
                <th
                  className="px-6 py-4 text-xs text-slate-500 uppercase tracking-wider text-center w-[15%]"
                  style={{ fontWeight: 600 }}
                >
                  Status
                </th>
                <th
                  className="px-6 py-4 text-xs text-slate-500 uppercase tracking-wider w-[20%]"
                  style={{ fontWeight: 600 }}
                >
                  Daily Rate
                </th>
                <th
                  className="px-6 py-4 text-xs text-slate-500 uppercase tracking-wider text-right w-[15%]"
                  style={{ fontWeight: 600 }}
                >
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {isLoadingServices ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <span className="material-symbols-outlined text-[32px] text-slate-400 animate-spin">
                        sync
                      </span>
                      <p className="text-sm text-slate-500 dark:text-slate-400">Loading services...</p>
                    </div>
                  </td>
                </tr>
              ) : servicesError ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <span className="material-symbols-outlined text-[32px] text-red-400">
                        error
                      </span>
                      <p className="text-sm text-red-600 dark:text-red-400">{servicesError}</p>
                      <button
                        onClick={() => {
                          const loadServices = async () => {
                            setIsLoadingServices(true);
                            setServicesError(null);
                            try {
                              const apiServices = await fetchServicesList();
                              const transformedServices = apiServices.map(transformApiServiceToService);
                              
                              // Get disabled services from localStorage
                              const storedDisabledServices = localStorage.getItem('disabled_services');
                              let disabledServicesMap = new Map<string, Service>();
                              
                              if (storedDisabledServices) {
                                try {
                                  const parsed = JSON.parse(storedDisabledServices);
                                  if (Array.isArray(parsed)) {
                                    parsed.forEach((service: Service) => {
                                      disabledServicesMap.set(service.id, service);
                                    });
                                  }
                                } catch (e) {
                                  console.warn('Failed to parse stored disabled services:', e);
                                }
                              }
                              
                              // Merge API services with stored disabled services
                              setServices((prevServices) => {
                                // Create a map starting with ALL API services (including disabled ones if API returns them)
                                const servicesMap = new Map(transformedServices.map(s => [s.id, s]));
                                
                                // Add any disabled services from localStorage that aren't in API response
                                disabledServicesMap.forEach((disabledService, id) => {
                                  if (!servicesMap.has(id)) {
                                    // Service not in API response - add from localStorage if it's disabled
                                    if (!disabledService.enabled) {
                                      servicesMap.set(id, disabledService);
                                    }
                                  } else {
                                    // Service exists in API - use API data (API is source of truth)
                                    const apiService = servicesMap.get(id);
                                    if (apiService) {
                                      servicesMap.set(id, apiService);
                                    }
                                  }
                                });
                                
                                // Also preserve disabled services from current state
                                prevServices.forEach(prevService => {
                                  if (!servicesMap.has(prevService.id) && !prevService.enabled) {
                                    servicesMap.set(prevService.id, prevService);
                                  }
                                });
                                
                                const mergedServices = Array.from(servicesMap.values());
                                
                                // Update localStorage with current disabled services
                                const currentDisabledServices = mergedServices.filter(s => !s.enabled);
                                try {
                                  localStorage.setItem('disabled_services', JSON.stringify(currentDisabledServices));
                                } catch (e) {
                                  console.warn('Failed to save disabled services to localStorage:', e);
                                }
                                
                                return mergedServices;
                              });
                            } catch (error: any) {
                              setServicesError(error.message || 'Failed to load services. Please try again.');
                            } finally {
                              setIsLoadingServices(false);
                            }
                          };
                          loadServices();
                        }}
                        className="px-4 py-2 text-sm text-white bg-[#137fec] rounded-lg hover:bg-blue-600 transition-colors"
                      >
                        Retry
                      </button>
                    </div>
                  </td>
                </tr>
              ) : services.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <span className="material-symbols-outlined text-[32px] text-slate-400">
                        inventory_2
                      </span>
                      <p className="text-sm text-slate-500 dark:text-slate-400">No services found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                services.map((service) => (
                <tr
                  key={service.id}
                  className={`group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${
                    !service.enabled ? 'opacity-60' : ''
                  }`}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      <div
                        className={`h-10 w-10 rounded-lg ${getColorClasses(
                          service.color
                        )} flex items-center justify-center flex-shrink-0`}
                      >
                        <span className="material-symbols-outlined">
                          {service.icon}
                        </span>
                      </div>
                      <div>
                        <h4
                          className="text-sm text-slate-900 dark:text-white"
                          style={{ fontWeight: 700 }}
                        >
                          {service.name}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {service.description}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4 text-center">
                    {service.hasSubServices ? (
                      <button
                        onClick={() => setManagingSubServices(service)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-[#137fec] dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors text-xs"
                        style={{ fontWeight: 600 }}
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          list
                        </span>
                        {service.subServices?.length || 0} items
                      </button>
                    ) : (
                      <button
                        onClick={() => setManagingSubServices(service)}
                        className="text-xs text-slate-400 hover:text-[#137fec] transition-colors"
                        style={{ fontWeight: 500 }}
                      >
                        Add sub-services
                      </button>
                    )}
                  </td>

                  <td className="px-6 py-4 text-center">
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={service.enabled}
                        onChange={() => toggleService(service.id)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#137fec]/20 dark:peer-focus:ring-[#137fec]/20 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-[#137fec]"></div>
                    </label>
                  </td>

                  <td className="px-6 py-4">
                    <div className="relative max-w-[140px]">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <span className="text-slate-500 text-sm">$</span>
                      </div>
                      {service.hasSubServices ? (
                        <div className="relative">
                          <input
                            className={`block w-full pl-7 pr-3 text-sm border-slate-300 dark:border-slate-600 rounded-md transition-colors py-2 cursor-not-allowed ${
                              service.enabled
                                ? "bg-blue-50 dark:bg-blue-900/20 text-[#137fec] dark:text-blue-400 border-blue-200 dark:border-blue-800"
                                : "bg-slate-50 text-slate-400 dark:bg-slate-900 dark:text-slate-400"
                            }`}
                            type="text"
                            value={service.rate}
                            readOnly
                            title="Automatically calculated from sub-services"
                          />
                          <div className="absolute inset-y-0 right-0 pr-2 flex items-center pointer-events-none">
                            <span
                              className="material-symbols-outlined text-[16px] text-blue-400"
                              title="Auto-calculated"
                            >
                              calculate
                            </span>
                          </div>
                        </div>
                      ) : (
                        <input
                          className={`block w-full pl-7 pr-3 text-sm border-slate-300 dark:border-slate-600 rounded-md focus:ring-[#137fec] focus:border-[#137fec] transition-colors py-2 ${
                            service.enabled
                              ? "dark:bg-slate-900 dark:text-white"
                              : "bg-slate-50 text-slate-400 dark:bg-slate-900 dark:text-slate-400"
                          }`}
                          type="number"
                          step="0.01"
                          value={service.rate}
                          onChange={(e) =>
                            updateServiceRate(service.id, e.target.value)
                          }
                        />
                      )}
                    </div>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() =>
                          service.hasSubServices
                            ? setManagingSubServices(service)
                            : handleEditService(service)
                        }
                        className="p-2 text-slate-400 hover:text-[#137fec] hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                        title={
                          service.hasSubServices
                            ? "Manage sub-services"
                            : "Edit service"
                        }
                      >
                        <span className="material-symbols-outlined text-[20px]">
                          {service.hasSubServices ? "list" : "edit"}
                        </span>
                      </button>
                      <button
                        onClick={() => handleDeleteService(service.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        title="Delete service"
                      >
                        <span className="material-symbols-outlined text-[20px]">
                          delete
                        </span>
                      </button>
                    </div>
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 dark:bg-slate-800/50 p-4 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs text-slate-500">
          <span>Showing all {services.length} services</span>
          <span>Last updated: {new Date().toLocaleDateString()}</span>
        </div>
      </div>

      {/* Add New Service Section */}
      <details
        className="bg-white dark:bg-[#1a2632] rounded-xl overflow-hidden group"
        style={{
          boxShadow:
            "0 0 0 1px rgba(19, 127, 236, 0.1), 0 2px 8px rgba(19, 127, 236, 0.05)",
        }}
        open={isAddServiceOpen}
        onToggle={(e) =>
          setIsAddServiceOpen((e.target as HTMLDetailsElement).open)
        }
      >
        <summary className="flex items-center justify-between p-6 cursor-pointer list-none select-none hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
          <div className="flex items-center gap-4">
            <div
              className={`h-10 w-10 rounded-lg flex items-center justify-center transition-colors ${
                isAddServiceOpen
                  ? "bg-[#137fec]/10 text-[#137fec]"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-500"
              }`}
            >
              <span className="material-symbols-outlined">add</span>
            </div>
            <div>
              <h3
                className="text-sm text-slate-900 dark:text-white"
                style={{ fontWeight: 700 }}
              >
                Add New Service
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Expand to create a new service entry
              </p>
            </div>
          </div>
          <span
            className={`material-symbols-outlined text-slate-400 transition-transform duration-200 ${
              isAddServiceOpen ? "rotate-180" : ""
            }`}
          >
            expand_more
          </span>
        </summary>

        <div className="px-6 pb-6 pt-2 border-t border-slate-100 dark:border-slate-700/50">
          {/* Error Message */}
          {addServiceError && (
            <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
              <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">
                error
              </span>
              <div className="flex-1">
                <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                  {addServiceError}
                </p>
              </div>
              <button
                onClick={() => setAddServiceError(null)}
                className="text-red-400 hover:text-red-600 dark:hover:text-red-300"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mt-4">
            <div className="md:col-span-4">
              <label
                className="block text-xs text-slate-500 uppercase tracking-wider mb-2"
                style={{ fontWeight: 600 }}
              >
                Service Name
              </label>
              <input
                className="block w-full text-sm border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white rounded-md focus:ring-[#137fec] focus:border-[#137fec] shadow-sm transition-colors py-2.5 px-3"
                placeholder="e.g. Morning Club"
                type="text"
                value={newServiceForm.name}
                onChange={(e) => {
                  setNewServiceForm({ ...newServiceForm, name: e.target.value });
                  setAddServiceError(null);
                }}
                disabled={isAddingService}
              />
            </div>

            <div className="md:col-span-5">
              <label
                className="block text-xs text-slate-500 uppercase tracking-wider mb-2"
                style={{ fontWeight: 600 }}
              >
                Service Description
              </label>
              <input
                className="block w-full text-sm border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white rounded-md focus:ring-[#137fec] focus:border-[#137fec] shadow-sm transition-colors py-2.5 px-3"
                placeholder="Brief description for parents"
                type="text"
                value={newServiceForm.description}
                onChange={(e) =>
                  setNewServiceForm({
                    ...newServiceForm,
                    description: e.target.value,
                  })
                }
                disabled={isAddingService}
              />
            </div>

            <div className="md:col-span-3">
              <label
                className="block text-xs text-slate-500 uppercase tracking-wider mb-2"
                style={{ fontWeight: 600 }}
              >
                Daily Rate
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span className="text-slate-500 text-sm">$</span>
                </div>
                <input
                  className="block w-full pl-7 pr-3 text-sm border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-white rounded-md focus:ring-[#137fec] focus:border-[#137fec] shadow-sm transition-colors py-2.5"
                  placeholder="0.00"
                  type="number"
                  step="0.01"
                  value={newServiceForm.rate}
                  onChange={(e) =>
                    setNewServiceForm({
                      ...newServiceForm,
                      rate: e.target.value,
                    })
                  }
                  disabled={isAddingService}
                />
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end border-t border-slate-100 dark:border-slate-800 pt-4">
            <button
              onClick={handleAddService}
              disabled={isAddingService}
              className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-slate-900 dark:bg-slate-600 rounded-lg hover:bg-[#137fec] dark:hover:bg-[#137fec] transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ fontWeight: 500 }}
            >
              {isAddingService ? (
                <>
                  <span className="material-symbols-outlined text-[18px] animate-spin">
                    sync
                  </span>
                  Adding...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">
                    check
                  </span>
                  Save New Service
                </>
              )}
            </button>
          </div>
        </div>
      </details>

      {/* Edit Service Modal */}
      {editingService && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-w-lg w-full">
            {/* Modal Header */}
            <div className="border-b border-slate-200 dark:border-slate-700 px-6 py-4 flex items-center justify-between">
              <h3
                className="text-lg text-slate-900 dark:text-white"
                style={{ fontWeight: 700 }}
              >
                Edit Service
              </h3>
              <button
                onClick={() => setEditingService(null)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              {/* Error Message */}
              {updateServiceError && (
                <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
                  <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">
                    error
                  </span>
                  <div className="flex-1">
                    <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                      {updateServiceError}
                    </p>
                  </div>
                  <button
                    onClick={() => setUpdateServiceError(null)}
                    className="text-red-400 hover:text-red-600 dark:hover:text-red-300"
                  >
                    <span className="material-symbols-outlined text-[20px]">close</span>
                  </button>
                </div>
              )}

              <div>
                <label
                  className="block text-sm text-slate-700 dark:text-slate-300 mb-2"
                  style={{ fontWeight: 600 }}
                >
                  Service Name
                </label>
                  <input
                  type="text"
                  value={editingService.name}
                  onChange={(e) => {
                    setEditingService({
                      ...editingService,
                      name: e.target.value,
                    });
                    setUpdateServiceError(null); // Clear error when user types
                  }}
                  disabled={isUpdatingService}
                  className="w-full px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label
                  className="block text-sm text-slate-700 dark:text-slate-300 mb-2"
                  style={{ fontWeight: 600 }}
                >
                  Description
                </label>
                <textarea
                  value={editingService.description}
                  onChange={(e) => {
                    setEditingService({
                      ...editingService,
                      description: e.target.value,
                    });
                    setUpdateServiceError(null); // Clear error when user types
                  }}
                  rows={3}
                  disabled={isUpdatingService}
                  className="w-full px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] resize-none disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label
                  className="block text-sm text-slate-700 dark:text-slate-300 mb-2"
                  style={{ fontWeight: 600 }}
                >
                  Daily Rate
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">
                    $
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    value={editingService.rate}
                    onChange={(e) => {
                      setEditingService({
                        ...editingService,
                        rate: e.target.value,
                      });
                      setUpdateServiceError(null); // Clear error when user types
                    }}
                    disabled={isUpdatingService}
                    className="w-full pl-8 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 px-6 py-4 flex items-center justify-end gap-3">
              <button
                onClick={() => setEditingService(null)}
                disabled={isUpdatingService}
                className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ fontWeight: 500 }}
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateService}
                disabled={isUpdatingService}
                className="px-4 py-2 text-sm text-white bg-[#137fec] rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ fontWeight: 600 }}
              >
                {isUpdatingService ? (
                  <>
                    <span className="material-symbols-outlined text-[18px] animate-spin">
                      sync
                    </span>
                    Updating...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]">
                      save
                    </span>
                    Update Service
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage Sub-Services Modal */}
      {managingSubServices && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-6 py-4 flex items-center justify-between">
              <div>
                <h3
                  className="text-lg text-slate-900 dark:text-white"
                  style={{ fontWeight: 700 }}
                >
                  Manage Sub-Services
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  {managingSubServices.name}
                </p>
              </div>
              <button
                onClick={() => setManagingSubServices(null)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {/* Loading State */}
              {isLoadingSubServices && (
                <div className="mb-6 flex items-center justify-center py-8">
                  <div className="flex flex-col items-center gap-3">
                    <span className="material-symbols-outlined animate-spin text-[32px] text-[#137fec]">sync</span>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Loading sub-services...</p>
                  </div>
                </div>
              )}

              {/* Error Message for fetching sub-services */}
              {subServicesError && (
                <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
                  <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">
                    error
                  </span>
                  <div className="flex-1">
                    <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                      {subServicesError}
                    </p>
                  </div>
                  <button
                    onClick={() => setSubServicesError(null)}
                    className="text-red-400 hover:text-red-600 dark:hover:text-red-300"
                  >
                    <span className="material-symbols-outlined text-[20px]">close</span>
                  </button>
                </div>
              )}

              {/* Error Message */}
              {addSubServiceError && (
                <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
                  <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">
                    error
                  </span>
                  <div className="flex-1">
                    <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                      {addSubServiceError}
                    </p>
                  </div>
                  <button
                    onClick={() => setAddSubServiceError(null)}
                    className="text-red-400 hover:text-red-600 dark:hover:text-red-300"
                  >
                    <span className="material-symbols-outlined text-[20px]">close</span>
                  </button>
                </div>
              )}

              {/* Add New Sub-Service */}
              <div className="mb-6">
                <label
                  className="block text-sm text-slate-700 dark:text-slate-300 mb-2"
                  style={{ fontWeight: 600 }}
                >
                  Add New Sub-Service
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    id={`new-sub-service-${managingSubServices.id}`}
                    placeholder="e.g., Pickup, Drop-off, Dance, Swimming"
                    disabled={isAddingSubService}
                    className="flex-1 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] disabled:opacity-50 disabled:cursor-not-allowed"
                    onKeyPress={(e) => {
                      if (e.key === "Enter" && !isAddingSubService) {
                        const input = e.target as HTMLInputElement;
                        const rateInput = document.getElementById(
                          `new-sub-service-rate-${managingSubServices.id}`
                        ) as HTMLInputElement;
                        addSubService(
                          managingSubServices.id,
                          input.value,
                          rateInput.value || "0.00"
                        );
                      }
                    }}
                    onChange={() => setAddSubServiceError(null)}
                  />
                  <input
                    type="number"
                    step="0.01"
                    id={`new-sub-service-rate-${managingSubServices.id}`}
                    placeholder="Rate"
                    disabled={isAddingSubService}
                    className="w-24 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] disabled:opacity-50 disabled:cursor-not-allowed"
                    onKeyPress={(e) => {
                      if (e.key === "Enter" && !isAddingSubService) {
                        const input = e.target as HTMLInputElement;
                        const nameInput = document.getElementById(
                          `new-sub-service-${managingSubServices.id}`
                        ) as HTMLInputElement;
                        addSubService(
                          managingSubServices.id,
                          nameInput.value,
                          input.value || "0.00"
                        );
                      }
                    }}
                    onChange={() => setAddSubServiceError(null)}
                  />
                  <button
                    onClick={() => {
                      const nameInput = document.getElementById(
                        `new-sub-service-${managingSubServices.id}`
                      ) as HTMLInputElement;
                      const rateInput = document.getElementById(
                        `new-sub-service-rate-${managingSubServices.id}`
                      ) as HTMLInputElement;
                      addSubService(
                        managingSubServices.id,
                        nameInput.value,
                        rateInput.value || "0.00"
                      );
                    }}
                    disabled={isAddingSubService}
                    className="px-4 py-2.5 bg-[#137fec] text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ fontWeight: 600 }}
                  >
                    {isAddingSubService ? (
                      <>
                        <span className="material-symbols-outlined text-[20px] animate-spin">
                          sync
                        </span>
                        Adding...
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-[20px]">
                          add
                        </span>
                        Add
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Existing Sub-Services List */}
              {!isLoadingSubServices && (
              <div>
                <label
                  className="block text-sm text-slate-700 dark:text-slate-300 mb-3"
                  style={{ fontWeight: 600 }}
                >
                  Existing Sub-Services (
                  {managingSubServices.subServices?.length || 0})
                </label>

                {managingSubServices.subServices &&
                managingSubServices.subServices.length > 0 ? (
                  <>
                    <div className="space-y-2">
                      {managingSubServices.subServices.map((subService) => (
                        <div
                          key={subService.id}
                          className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg group"
                        >
                          <span className="material-symbols-outlined text-slate-400 text-[20px]">
                            drag_indicator
                          </span>
                          <input
                            type="text"
                            value={subService.name}
                            onChange={(e) =>
                              updateSubService(
                                managingSubServices.id,
                                subService.id,
                                e.target.value,
                                subService.rate
                              )
                            }
                            className="flex-1 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec]"
                          />
                          <input
                            type="number"
                            step="0.01"
                            value={subService.rate}
                            onChange={(e) =>
                              updateSubService(
                                managingSubServices.id,
                                subService.id,
                                subService.name,
                                e.target.value
                              )
                            }
                            className="w-24 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec]"
                          />
                          <button
                            onClick={() =>
                              handleUpdateSubService(
                                managingSubServices.id,
                                subService.id
                              )
                            }
                            disabled={isUpdatingSubService === subService.id || isDeletingSubService === subService.id}
                            className="p-2 text-slate-400 hover:text-[#137fec] hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Update sub-service"
                          >
                            {isUpdatingSubService === subService.id ? (
                              <span className="material-symbols-outlined text-[20px] animate-spin">
                                sync
                              </span>
                            ) : (
                              <span className="material-symbols-outlined text-[20px]">
                                edit
                              </span>
                            )}
                          </button>
                          <button
                            onClick={() =>
                              deleteSubService(
                                managingSubServices.id,
                                subService.id
                              )
                            }
                            disabled={isDeletingSubService === subService.id}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Delete sub-service"
                          >
                            {isDeletingSubService === subService.id ? (
                              <span className="material-symbols-outlined text-[20px] animate-spin">
                                sync
                              </span>
                            ) : (
                              <span className="material-symbols-outlined text-[20px]">
                                delete
                              </span>
                            )}
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Total Summary */}
                    <div className="mt-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[20px] text-[#137fec] dark:text-blue-400">
                            calculate
                          </span>
                          <span
                            className="text-sm text-slate-700 dark:text-slate-300"
                            style={{ fontWeight: 600 }}
                          >
                            Total (Auto-calculated):
                          </span>
                        </div>
                        <span
                          className="text-xl text-[#137fec] dark:text-blue-400"
                          style={{ fontWeight: 700 }}
                        >
                          $
                          {calculateSubServicesTotal(
                            managingSubServices.subServices
                          ).toFixed(2)}
                        </span>
                      </div>
                      <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        {managingSubServices.subServices.map((sub, idx) => (
                          <span key={sub.id}>
                            {sub.name} (${parseFloat(sub.rate).toFixed(2)})
                            {idx < managingSubServices.subServices!.length - 1
                              ? " + "
                              : ""}
                          </span>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8 text-slate-400">
                    <span className="material-symbols-outlined text-4xl mb-2">
                      inventory_2
                    </span>
                    <p className="text-sm">
                      No sub-services yet. Add one above to get started.
                    </p>
                  </div>
                )}
              </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 px-6 py-4 flex items-center justify-end">
              <button
                onClick={() => setManagingSubServices(null)}
                className="px-4 py-2 text-sm text-white bg-[#137fec] rounded-lg hover:bg-blue-600 transition-colors"
                style={{ fontWeight: 600 }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
