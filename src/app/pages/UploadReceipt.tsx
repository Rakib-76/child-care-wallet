import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import apiClient from '../utils/api';
import { fetchServicesList, fetchSubServicesList, ApiService, ApiSubService } from '../services/servicesApi';

// TypeScript interfaces
interface Child {
  id: number;
  name: string;
  child_id: number;
}

interface ServiceItem {
  id: string;
  service_id: number | null;
  sub_service_id: number | null;
  amount: number | null;
  // Distribution settings
  distributeToChildren: boolean;
  selectedChildIds: number[];
  childAmounts: Record<number, number>; // child_id -> amount
}

interface FormErrors {
  child?: string;
  services?: string;
  date?: string;
  image?: string;
  general?: string;
}

export function UploadReceipt() {
  const navigate = useNavigate();
  
  // State Management
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState<string>('');
  const [services, setServices] = useState<ServiceItem[]>([
    { id: '1', service_id: null, sub_service_id: null, amount: null, distributeToChildren: false, selectedChildIds: [], childAmounts: {} }
  ]);
  const [receiptImageBase64, setReceiptImageBase64] = useState<string>('');
  const [receiptImageFile, setReceiptImageFile] = useState<File | null>(null); // Store original file for upload
  const [loading, setLoading] = useState<boolean>(false);
  const [errors, setErrors] = useState<FormErrors>({});

  // Data fetching state
  const [children, setChildren] = useState<Child[]>([]);
  const [servicesList, setServicesList] = useState<ApiService[]>([]);
  const [isLoadingChildren, setIsLoadingChildren] = useState<boolean>(false);
  const [isLoadingServices, setIsLoadingServices] = useState<boolean>(false);
  const [childSearchQuery, setChildSearchQuery] = useState<string>('');
  const [showChildSelector, setShowChildSelector] = useState<boolean>(false);
  
  // Sub-services state - track sub-services for each service item
  const [subServicesMap, setSubServicesMap] = useState<Record<string, ApiSubService[]>>({});
  const [loadingSubServices, setLoadingSubServices] = useState<Record<string, boolean>>({});
  
  // Children assigned to services - track children for each service
  const [serviceChildrenMap, setServiceChildrenMap] = useState<Record<number, Child[]>>({});
  const [loadingServiceChildren, setLoadingServiceChildren] = useState<Record<string, boolean>>({});

  // Fetch children from API
  const fetchChildren = useCallback(async () => {
    setIsLoadingChildren(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      const response = await apiClient.get('/admin/children');
      
      if (response.data.success === true && Array.isArray(response.data.data)) {
        const transformedChildren: Child[] = response.data.data
          .map((child: any) => ({
            id: parseInt(child.child_id) || parseInt(child.id) || 0,
            name: child.child_name || child.name || 'N/A',
            child_id: parseInt(child.child_id) || parseInt(child.id) || 0
          }))
          .filter((child: Child) => child.id > 0);

        setChildren(transformedChildren);
      } else {
        throw new Error('Invalid response format from server.');
      }
    } catch (err: any) {
      console.error('Error fetching children:', err);
      setErrors(prev => ({ ...prev, child: 'Failed to load children. Please try again.' }));
    } finally {
      setIsLoadingChildren(false);
    }
  }, []);

  // Fetch services from API
  const fetchServices = useCallback(async () => {
    setIsLoadingServices(true);
    try {
      const servicesData = await fetchServicesList();
      setServicesList(servicesData);
      
      // Pre-fetch sub-services for all services that might have them
      // This ensures sub-services are available when rendering the dropdown
      servicesData.forEach(async (service) => {
        const serviceId = typeof service.id === 'string' ? parseInt(service.id) : service.id;
        if (serviceId && (service.hasSubServices || service.has_sub_services || service.subServices?.length)) {
          try {
            const subServices = await fetchSubServicesList(serviceId);
            // Store sub-services with a key that includes the service ID
            setSubServicesMap(prev => ({ ...prev, [`service_${serviceId}`]: subServices }));
          } catch (err) {
            // Silently fail - service might not have sub-services
            console.debug(`No sub-services found for service ${serviceId}`);
          }
        }
      });
    } catch (err: any) {
      console.error('Error fetching services:', err);
      setErrors(prev => ({ ...prev, services: 'Failed to load services. Please try again.' }));
    } finally {
      setIsLoadingServices(false);
    }
  }, []);

  // Fetch data on component mount
  useEffect(() => {
    fetchChildren();
    fetchServices();
  }, [fetchChildren, fetchServices]);

  // Convert file to base64
  const convertFileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        if (result) {
          resolve(result);
        } else {
          reject(new Error('Failed to convert file to base64'));
        }
      };
      reader.onerror = () => reject(new Error('Error reading file'));
      reader.readAsDataURL(file);
    });
  };

  // Handle file upload
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      setErrors(prev => ({ ...prev, image: 'Please upload a PNG, JPG, or JPEG image.' }));
      return;
    }

    // Validate file size (10MB = 10 * 1024 * 1024 bytes)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      setErrors(prev => ({ ...prev, image: 'File size must be less than 10MB.' }));
      return;
    }

    try {
      // Store original file for upload (Laravel expects File object, not base64)
      setReceiptImageFile(file);
      
      // Convert to base64 for preview only
      const base64 = await convertFileToBase64(file);
      setReceiptImageBase64(base64);
      setErrors(prev => ({ ...prev, image: undefined }));
    } catch (err) {
      console.error('Error converting file:', err);
      setErrors(prev => ({ ...prev, image: 'Failed to process image. Please try again.' }));
    }
  };

  // Handle drag and drop
  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/png,image/jpeg,image/jpg';
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      input.files = dataTransfer.files;
      await handleFileChange({ target: { files: dataTransfer.files } } as any);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  // Fetch children assigned to a service
  const fetchChildrenForService = useCallback(async (serviceId: number, itemId: string) => {
    setLoadingServiceChildren(prev => ({ ...prev, [itemId]: true }));
    try {
      const response = await apiClient.post('/service/children', {
        service_id: serviceId
      });
      
      let childrenData: any[] = [];
      if (response.data?.children && Array.isArray(response.data.children)) {
        childrenData = response.data.children;
      } else if (response.data?.success === true && Array.isArray(response.data.children)) {
        childrenData = response.data.children;
      } else if (response.data?.success === true && Array.isArray(response.data.data)) {
        childrenData = response.data.data;
      } else if (Array.isArray(response.data?.data)) {
        childrenData = response.data.data;
      } else if (Array.isArray(response.data)) {
        childrenData = response.data;
      }
      
      const transformedChildren: Child[] = childrenData.map((child: any) => ({
        id: parseInt(child.child_id) || parseInt(child.id) || 0,
        name: child.child_name || child.name || 'N/A',
        child_id: parseInt(child.child_id) || parseInt(child.id) || 0
      })).filter((child: Child) => child.id > 0);
      
      setServiceChildrenMap(prev => ({ ...prev, [serviceId]: transformedChildren }));
    } catch (err: any) {
      console.error('Error fetching children for service:', err);
      setServiceChildrenMap(prev => ({ ...prev, [serviceId]: [] }));
    } finally {
      setLoadingServiceChildren(prev => ({ ...prev, [itemId]: false }));
    }
  }, []);

  // Add service item
  const addServiceItem = () => {
    setServices([...services, { 
      id: Date.now().toString(), 
      service_id: null, 
      sub_service_id: null, 
      amount: null,
      distributeToChildren: false,
      selectedChildIds: [],
      childAmounts: {}
    }]);
  };

  // Remove service item
  const removeServiceItem = (id: string) => {
    if (services.length > 1) {
      setServices(services.filter(item => item.id !== id));
      // Clean up sub-services map for removed item
      setSubServicesMap(prev => {
        const newMap = { ...prev };
        delete newMap[id];
        return newMap;
      });
      // Clean up loading state
      setLoadingSubServices(prev => {
        const newMap = { ...prev };
        delete newMap[id];
        return newMap;
      });
    }
  };

  // Fetch sub-services for a service
  const fetchSubServicesForService = useCallback(async (serviceId: number, itemId: string) => {
    setLoadingSubServices(prev => ({ ...prev, [itemId]: true }));
    try {
      const subServices = await fetchSubServicesList(serviceId);
      // Store with service ID as key for easy lookup
      setSubServicesMap(prev => ({ ...prev, [`service_${serviceId}`]: subServices }));
    } catch (err: any) {
      console.error('Error fetching sub-services:', err);
      setSubServicesMap(prev => ({ ...prev, [`service_${serviceId}`]: [] }));
    } finally {
      setLoadingSubServices(prev => ({ ...prev, [itemId]: false }));
    }
  }, []);

  // Update service item
  const updateServiceItem = (id: string, field: 'service_id' | 'sub_service_id' | 'amount' | 'distributeToChildren', value: number | null | boolean) => {
    setServices(services.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };
        
        // If amount changed and distribution is enabled, redistribute among SELECTED children only
        if (field === 'amount' && updatedItem.distributeToChildren && updatedItem.selectedChildIds.length > 0) {
          if (value && typeof value === 'number' && value > 0) {
            // Distribute equally among currently SELECTED children only
            const amountPerChild = value / updatedItem.selectedChildIds.length;
            const newChildAmounts: Record<number, number> = {};
            updatedItem.selectedChildIds.forEach(childId => {
              newChildAmounts[childId] = amountPerChild;
            });
            updatedItem.childAmounts = newChildAmounts;
          } else {
            // Clear amounts if amount is 0 or null
            updatedItem.childAmounts = {};
          }
        }
        
        // If service_id changed, ensure sub-services are available and fetch children
        if (field === 'service_id' && typeof value === 'number') {
          if (value) {
            // Check if sub-services are already loaded
            const subServicesFromMap = subServicesMap[`service_${value}`] || [];
            const selectedService = servicesList.find(s => {
              const sId = typeof s.id === 'string' ? parseInt(s.id) : s.id;
              return sId === value;
            });
            const subServicesFromService = selectedService?.subServices || [];
            
            // If no sub-services found, try to fetch them
            if (subServicesFromMap.length === 0 && subServicesFromService.length === 0) {
              fetchSubServicesForService(value, id);
            }
            
            // Fetch children assigned to this service
            if (!serviceChildrenMap[value]) {
              fetchChildrenForService(value, id);
            }
          }
          // Reset distribution when service changes (but keep sub_service_id if it's still valid)
          // Only reset sub_service_id if the new service doesn't have the same sub-services
          updatedItem.distributeToChildren = false;
          updatedItem.selectedChildIds = [];
          updatedItem.childAmounts = {};
          
          // Check if current sub_service_id is still valid for the new service
          if (updatedItem.sub_service_id) {
            const subServicesFromMap = subServicesMap[`service_${value}`] || [];
            const selectedService = servicesList.find(s => {
              const sId = typeof s.id === 'string' ? parseInt(s.id) : s.id;
              return sId === value;
            });
            const subServicesFromService = selectedService?.subServices || [];
            const allSubServices = [...subServicesFromService, ...subServicesFromMap];
            
            const isValidSubService = allSubServices.some(sub => {
              const subId = typeof sub.id === 'string' ? parseInt(sub.id) : sub.id;
              return subId === updatedItem.sub_service_id;
            });
            
            // If sub-service is not valid for new service, reset it
            if (!isValidSubService) {
              updatedItem.sub_service_id = null;
            }
          }
        }
        
        // If distribution is disabled, clear child selections
        if (field === 'distributeToChildren' && value === false) {
          updatedItem.selectedChildIds = [];
          updatedItem.childAmounts = {};
        }
        
        return updatedItem;
      }
      return item;
    }));
  };
  
  // Toggle child selection for distribution
  const toggleChildSelection = (itemId: string, childId: number) => {
    setServices(services.map(item => {
      if (item.id === itemId) {
        const isSelected = item.selectedChildIds.includes(childId);
        const newSelectedIds = isSelected
          ? item.selectedChildIds.filter(id => id !== childId)
          : [...item.selectedChildIds, childId];
        
        // Recalculate amounts when children change
        const newChildAmounts = { ...item.childAmounts };
        if (!isSelected) {
          // Add child with equal distribution
          if (item.amount && newSelectedIds.length > 0) {
            const amountPerChild = item.amount / newSelectedIds.length;
            newSelectedIds.forEach(id => {
              newChildAmounts[id] = amountPerChild;
            });
          }
        } else {
          // Remove child and redistribute
          delete newChildAmounts[childId];
          if (item.amount && newSelectedIds.length > 0) {
            const amountPerChild = item.amount / newSelectedIds.length;
            newSelectedIds.forEach(id => {
              newChildAmounts[id] = amountPerChild;
            });
          }
        }
        
        return {
          ...item,
          selectedChildIds: newSelectedIds,
          childAmounts: newChildAmounts
        };
      }
      return item;
    }));
  };
  
  // Update individual child amount
  const updateChildAmount = (itemId: string, childId: number, amount: number) => {
    setServices(services.map(item => {
      if (item.id === itemId) {
        return {
          ...item,
          childAmounts: {
            ...item.childAmounts,
            [childId]: amount
          }
        };
      }
      return item;
    }));
  };
  
  // Distribute amount equally among selected children
  const distributeAmountEqually = (itemId: string) => {
    setServices(services.map(item => {
      if (item.id === itemId && item.amount && item.selectedChildIds.length > 0) {
        const amountPerChild = item.amount / item.selectedChildIds.length;
        const newChildAmounts: Record<number, number> = {};
        item.selectedChildIds.forEach(childId => {
          newChildAmounts[childId] = amountPerChild;
        });
        return {
          ...item,
          childAmounts: newChildAmounts
        };
      }
      return item;
    }));
  };

  // Form validation
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Validate child selection (optional if distribution is enabled)
    const hasDistribution = services.some(item => item.distributeToChildren && item.selectedChildIds.length > 0);
    if (!hasDistribution && !selectedChildId) {
      newErrors.child = 'Please select a child or enable distribution to children.';
    }

    // Validate services
    if (services.length === 0) {
      newErrors.services = 'Please add at least one service.';
    } else {
      const hasInvalidService = services.some(item => {
        // Check if service is selected
        if (!item.service_id) return true;
        
        // Check if sub-service is required (service has sub-services) but not selected
        const service = servicesList.find(s => {
          const sId = typeof s.id === 'string' ? parseInt(s.id) : s.id;
          return sId === item.service_id;
        });
        const subServicesFromService = service?.subServices || [];
        const subServicesFromMap = item.service_id ? (subServicesMap[`service_${item.service_id}`] || []) : [];
        const hasSubServices = subServicesFromService.length > 0 || subServicesFromMap.length > 0;
        
        if (hasSubServices && !item.sub_service_id) {
          return true; // Sub-service required but not selected
        }
        
        // Check amount
        if (item.amount === null || item.amount <= 0) return true;
        
        return false;
      });
      if (hasInvalidService) {
        newErrors.services = 'Please fill in all service types, sub-services (if applicable), and amounts.';
      }
    }

    // Validate date
    if (!date) {
      newErrors.date = 'Please select a date.';
    }

    // Validate image
    if (!receiptImageBase64) {
      newErrors.image = 'Please upload a receipt image.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Generate receipt code
  const generateReceiptCode = (): string => {
    const timestamp = Date.now();
    const childId = selectedChildId || 0;
    return `RCP-${childId}-${timestamp.toString().slice(-4)}`;
  };

  // Submit handler
  const handleSubmit = async () => {
    // Clear previous errors
    setErrors({});

    // Validate form
    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // Generate receipt code
      const receipt_code = generateReceiptCode();

      // IMPORTANT: Laravel expects multipart/form-data for file uploads
      // Use FormData instead of JSON to send the file properly
      // Axios will automatically set Content-Type to multipart/form-data with boundary
      const formData = new FormData();
      
      // Add form fields
      formData.append('receipt_code', receipt_code);
      formData.append('child_id', String(selectedChildId));
      formData.append('date', date); // Already in YYYY-MM-DD format
      formData.append('description', description || '');
      formData.append('status', 'pending'); // Always set to pending for new receipts
      
      // Add service items as array in FormData
      // If distribution is enabled, create separate items for each child
      const items: Array<{
        service_id: number;
        sub_service_id: number | null;
        amount: number;
        child_id?: number;
      }> = [];
      
      services.forEach(item => {
        if (!item.service_id || item.amount === null || item.amount <= 0) return;
        
        // If service has sub-services, sub_service_id is required
        const service = servicesList.find(s => {
          const sId = typeof s.id === 'string' ? parseInt(s.id) : s.id;
          return sId === item.service_id;
        });
        const subServicesFromService = service?.subServices || [];
        const subServicesFromMap = item.service_id ? (subServicesMap[`service_${item.service_id}`] || []) : [];
        const hasSubServices = subServicesFromService.length > 0 || subServicesFromMap.length > 0;
        
        if (hasSubServices && !item.sub_service_id) return;
        
        // If distribution is enabled, create items for each selected child
        if (item.distributeToChildren && item.selectedChildIds.length > 0) {
          item.selectedChildIds.forEach(childId => {
            const childAmount = item.childAmounts[childId] || 0;
            if (childAmount > 0) {
              items.push({
                service_id: item.service_id!,
                sub_service_id: item.sub_service_id || null,
                amount: childAmount,
                child_id: childId
              });
            }
          });
        } else {
          // Regular item (no distribution)
          items.push({
            service_id: item.service_id!,
            sub_service_id: item.sub_service_id || null,
            amount: item.amount!
          });
        }
      });
      
      // If distribution is used, we need to submit multiple receipts (one per child)
      // Otherwise, submit single receipt
      if (items.some(item => item.child_id !== undefined)) {
        // Multiple receipts needed - submit them sequentially
        const receiptsToSubmit = new Map<number, typeof items>();
        
        items.forEach(item => {
          const childId = item.child_id || selectedChildId!;
          if (!receiptsToSubmit.has(childId)) {
            receiptsToSubmit.set(childId, []);
          }
          const { child_id, ...itemWithoutChildId } = item;
          receiptsToSubmit.get(childId)!.push(itemWithoutChildId);
        });
        
        // Submit each receipt
        const submitPromises = Array.from(receiptsToSubmit.entries()).map(async ([childId, childItems]) => {
          const childFormData = new FormData();
          childFormData.append('receipt_code', `${receipt_code}-${childId}`);
          childFormData.append('child_id', String(childId));
          childFormData.append('date', date);
          childFormData.append('description', description || '');
          childFormData.append('status', 'pending');
          
          childItems.forEach((item, index) => {
            childFormData.append(`items[${index}][service_id]`, String(item.service_id));
            if (item.sub_service_id) {
              childFormData.append(`items[${index}][sub_service_id]`, String(item.sub_service_id));
            }
            childFormData.append(`items[${index}][amount]`, String(item.amount));
          });
          
          if (receiptImageFile) {
            childFormData.append('receipt_image', receiptImageFile);
          }
          
          return apiClient.post('/receipt/upload', childFormData);
        });
        
        const responses = await Promise.all(submitPromises);
        
        // Check if all succeeded
        const allSuccess = responses.every(response => response.data.success === true);
        
        if (allSuccess) {
          Swal.fire({
            icon: 'success',
            title: 'Receipts Uploaded!',
            text: `Successfully uploaded ${responses.length} receipt${responses.length > 1 ? 's' : ''} for ${receiptsToSubmit.size} child${receiptsToSubmit.size > 1 ? 'ren' : ''}.`,
            timer: 3000,
            showConfirmButton: false,
            toast: true,
            position: 'top-end'
          });
          
          // Reset form
          setSelectedChildId(null);
          setDate(new Date().toISOString().split('T')[0]);
          setDescription('');
          setServices([{ id: '1', service_id: null, sub_service_id: null, amount: null, distributeToChildren: false, selectedChildIds: [], childAmounts: {} }]);
          setReceiptImageBase64('');
          setReceiptImageFile(null);
          setErrors({});
          setChildSearchQuery('');
          setShowChildSelector(false);
          setSubServicesMap({});
          setServiceChildrenMap({});
          
          setTimeout(() => {
            navigate('/receipts');
          }, 1500);
        } else {
          throw new Error('Some receipts failed to upload. Please check and try again.');
        }
      } else {
        // Single receipt submission (original logic)
        items.forEach((item, index) => {
          formData.append(`items[${index}][service_id]`, String(item.service_id));
          if (item.sub_service_id) {
            formData.append(`items[${index}][sub_service_id]`, String(item.sub_service_id));
          }
          formData.append(`items[${index}][amount]`, String(item.amount));
        });
        
        // Add the file - Laravel will receive this as $request->file('receipt_image')
        // DO NOT convert to base64 - send the actual File object
        if (receiptImageFile) {
          formData.append('receipt_image', receiptImageFile);
        }

        // POST to API endpoint
        // DO NOT manually set Content-Type - Axios will set it automatically with the correct boundary
        const response = await apiClient.post('/receipt/upload', formData);

        // Handle success response
        if (response.data.success === true) {
          // Show success alert using SweetAlert2
          Swal.fire({
            icon: 'success',
            title: 'Receipt Uploaded!',
            text: response.data.message || 'Receipt has been uploaded successfully.',
            timer: 3000,
            showConfirmButton: false,
            toast: true,
            position: 'top-end'
          });
          
          // Reset form
          setSelectedChildId(null);
          setDate(new Date().toISOString().split('T')[0]);
          setDescription('');
          setServices([{ id: '1', service_id: null, sub_service_id: null, amount: null, distributeToChildren: false, selectedChildIds: [], childAmounts: {} }]);
          setReceiptImageBase64('');
          setReceiptImageFile(null);
          setErrors({});
          setChildSearchQuery('');
          setShowChildSelector(false);
          setSubServicesMap({});
          setServiceChildrenMap({});

          // Navigate to receipts page after a short delay
          setTimeout(() => {
            navigate('/receipts');
          }, 1500);
        } else {
          throw new Error(response.data.message || 'Failed to upload receipt.');
        }
      }
    } catch (err: any) {
      console.error('Error uploading receipt:', err);
      
      // Extract error message
      let errorMessage = 'An error occurred while uploading the receipt. Please try again.';
      
      // Handle different error types
      if (err.response?.status === 401) {
        errorMessage = 'Authentication failed. Please log in again.';
        // apiClient interceptor will handle redirect
      } else if (err.response?.status === 422 && err.response?.data?.errors) {
        // Validation errors from backend
        const validationErrors = err.response.data.errors;
        if (typeof validationErrors === 'object') {
          const errorMessages = Object.values(validationErrors).flat();
          errorMessage = errorMessages.join(', ') || 'Validation failed. Please check your input.';
        } else {
          errorMessage = 'Validation failed. Please check your input and try again.';
        }
      } else if (err.response?.status === 403) {
        errorMessage = 'You do not have permission to upload receipts.';
      } else if (err.response?.status >= 500) {
        errorMessage = 'Server error. Please try again later.';
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.response?.data?.error) {
        errorMessage = err.response.data.error;
      } else if (err.message) {
        errorMessage = err.message;
      }

      // Show error alert using SweetAlert2
      Swal.fire({
        icon: 'error',
        title: 'Upload Failed!',
        text: errorMessage,
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
    } finally {
      setLoading(false);
    }
  };

  // Check if form is valid for submit button
  const isFormValid = (): boolean => {
    // Child selection is optional if distribution is enabled
    const hasDistribution = services.some(item => item.distributeToChildren && item.selectedChildIds.length > 0);
    
    // Debug logging (remove in production)
    const debugInfo = {
      hasDistribution,
      selectedChildId,
      date: !!date,
      receiptImageBase64: !!receiptImageBase64,
      servicesCount: services.length,
      services: services.map(item => ({
        service_id: item.service_id,
        sub_service_id: item.sub_service_id,
        amount: item.amount,
        hasSubServices: (() => {
          if (!item.service_id) return false;
          const service = servicesList.find(s => {
            const sId = typeof s.id === 'string' ? parseInt(s.id) : s.id;
            return sId === item.service_id;
          });
          const subServicesFromService = service?.subServices || [];
          const subServicesFromMap = item.service_id ? (subServicesMap[`service_${item.service_id}`] || []) : [];
          return subServicesFromService.length > 0 || subServicesFromMap.length > 0;
        })()
      }))
    };
    console.log('Form validation check:', debugInfo);
    
    if (!hasDistribution && !selectedChildId) {
      console.log('Validation failed: No child selected and no distribution');
      return false;
    }
    if (!date || !receiptImageBase64 || services.length === 0) {
      console.log('Validation failed: Missing date, image, or services');
      return false;
    }
    
    const isValid = services.every(item => {
      // Must have either service_id or sub_service_id
      if (!item.service_id && !item.sub_service_id) {
        console.log('Validation failed: No service_id or sub_service_id', item);
        return false;
      }
      
      // Must have amount
      if (item.amount === null || item.amount <= 0) {
        console.log('Validation failed: Invalid amount', item);
        return false;
      }
      
      // If service_id is set, check if sub-service is required
      if (item.service_id) {
        const service = servicesList.find(s => {
          const sId = typeof s.id === 'string' ? parseInt(s.id) : s.id;
          return sId === item.service_id;
        });
        const subServicesFromService = service?.subServices || [];
        const subServicesFromMap = item.service_id ? (subServicesMap[`service_${item.service_id}`] || []) : [];
        const hasSubServices = subServicesFromService.length > 0 || subServicesFromMap.length > 0;
        
        // Only require sub_service_id if service has sub-services AND sub_service_id is not already set
        if (hasSubServices && !item.sub_service_id) {
          console.log('Validation failed: Service has sub-services but sub_service_id not set', item);
          return false;
        }
      }
      
      // If distribution is enabled, check that children are selected and amounts are set
      if (item.distributeToChildren) {
        if (item.selectedChildIds.length === 0) {
          console.log('Validation failed: Distribution enabled but no children selected', item);
          return false;
        }
        // Check that all selected children have amounts
        const allHaveAmounts = item.selectedChildIds.every(childId => {
          const amount = item.childAmounts[childId] || 0;
          return amount > 0;
        });
        if (!allHaveAmounts) {
          console.log('Validation failed: Not all children have amounts', item);
          return false;
        }
      }
      
      return true;
    });
    
    console.log('Form is valid:', isValid);
    return isValid;
  };

  // Get selected child name
  const selectedChild = children.find(c => c.id === selectedChildId);

  // Filter children based on search query
  const filteredChildren = children.filter(child =>
    child.name.toLowerCase().includes(childSearchQuery.toLowerCase())
  );

  // Calculate total amount
  const totalAmount = services.reduce((sum, item) => {
    return sum + (item.amount || 0);
  }, 0);

  return (
    <div className="flex-1 overflow-y-auto p-8">
      <div className="max-w-[1600px] mx-auto flex flex-col gap-6">
          {/* Page Title */}
          <div>
            <h2 className="text-2xl text-slate-900 dark:text-white tracking-tight" style={{ fontWeight: 700 }}>
              Upload Receipt for Child
            </h2>
            <p className="text-slate-500 text-sm mt-1">
              Select a child and upload their receipt with details
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Left Column - Form */}
            <div className="space-y-6">
              {/* Child Selection */}
              <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-6">
                <h3 className="text-lg text-slate-900 dark:text-white mb-4" style={{ fontWeight: 600 }}>
                  1. Select Child
                </h3>
                
                {selectedChild ? (
                  <div className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-900/20 border-2 border-[#2563eb] rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center text-white" style={{ fontWeight: 600 }}>
                        {selectedChild.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <p className="text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                          {selectedChild.name}
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          ID: {selectedChild.child_id}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedChildId(null);
                        setChildSearchQuery('');
                      }}
                      className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                    >
                      <span className="material-symbols-outlined">close</span>
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <button
                      onClick={() => setShowChildSelector(!showChildSelector)}
                      disabled={isLoadingChildren}
                      className="w-full flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg hover:border-[#2563eb] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="text-slate-500">
                        {isLoadingChildren ? 'Loading children...' : 'Select a child...'}
                      </span>
                      <span className="material-symbols-outlined text-slate-400">
                        {showChildSelector ? 'expand_less' : 'expand_more'}
                      </span>
                    </button>

                    {showChildSelector && !isLoadingChildren && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl z-20 max-h-80 overflow-hidden flex flex-col">
                        {/* Search */}
                        <div className="p-3 border-b border-slate-200 dark:border-slate-700">
                          <div className="relative">
                            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                              search
                            </span>
                            <input
                              type="text"
                              placeholder="Search children..."
                              value={childSearchQuery}
                              onChange={(e) => setChildSearchQuery(e.target.value)}
                              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb]"
                              autoFocus
                            />
                          </div>
                        </div>

                        {/* Children List */}
                        <div className="overflow-y-auto">
                          {filteredChildren.length === 0 ? (
                            <div className="p-4 text-center text-sm text-slate-500">
                              No children found
                            </div>
                          ) : (
                            filteredChildren.map((child) => (
                              <button
                                key={child.id}
                                onClick={() => {
                                  setSelectedChildId(child.id);
                                  setShowChildSelector(false);
                                  setChildSearchQuery('');
                                  setErrors(prev => ({ ...prev, child: undefined }));
                                }}
                                className="w-full flex items-center gap-3 p-3 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors text-left"
                              >
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center text-white text-sm" style={{ fontWeight: 600 }}>
                                  {child.name.split(' ').map(n => n[0]).join('')}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm text-slate-900 dark:text-white truncate" style={{ fontWeight: 500 }}>
                                    {child.name}
                                  </p>
                                  <p className="text-xs text-slate-500 truncate">
                                    ID: {child.child_id}
                                  </p>
                                </div>
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                {errors.child && (
                  <p className="mt-2 text-xs text-red-600 dark:text-red-400">{errors.child}</p>
                )}
              </div>

              {/* Service Items */}
              <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                    2. Service Items & Amounts
                  </h3>
                  <button
                    onClick={addServiceItem}
                    className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-[#2563eb] dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors text-sm"
                    style={{ fontWeight: 500 }}
                  >
                    <span className="material-symbols-outlined text-[18px]">add</span>
                    Add Service
                  </button>
                </div>

                <div className="space-y-3 mb-4">
                  {services.map((item, index) => (
                    <div key={item.id} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <h4 className="text-sm text-slate-600 dark:text-slate-400" style={{ fontWeight: 600 }}>
                          Service {index + 1}
                        </h4>
                        {services.length > 1 && (
                          <button
                            onClick={() => removeServiceItem(item.id)}
                            className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                          >
                            <span className="material-symbols-outlined text-[18px]">close</span>
                          </button>
                        )}
                      </div>

                      <div className="space-y-3">
                        {/* Main Service Type */}
                        <div>
                          <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1.5" style={{ fontWeight: 500 }}>
                            Main Service <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={item.service_id || ''}
                            onChange={(e) => {
                              const serviceId = e.target.value ? parseInt(e.target.value) : null;
                              updateServiceItem(item.id, 'service_id', serviceId);
                              setErrors(prev => ({ ...prev, services: undefined }));
                            }}
                            className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb]"
                          >
                            <option value="">Select main service...</option>
                            {isLoadingServices ? (
                              <option disabled>Loading services...</option>
                            ) : (
                              servicesList.map(service => {
                                const serviceId = typeof service.id === 'string' ? parseInt(service.id) : service.id;
                                return (
                                  <option key={service.id} value={serviceId}>
                                    {service.name}
                                  </option>
                                );
                              })
                            )}
                          </select>
                        </div>

                        {/* Sub-Service Type - Show only if main service has sub-services */}
                        {(() => {
                          if (!item.service_id) return null;
                          
                          const selectedService = servicesList.find(s => {
                            const sId = typeof s.id === 'string' ? parseInt(s.id) : s.id;
                            return sId === item.service_id;
                          });
                          const subServicesFromService = selectedService?.subServices || [];
                          const subServicesFromMap = item.service_id ? (subServicesMap[`service_${item.service_id}`] || []) : [];
                          const allSubServices = [...subServicesFromService, ...subServicesFromMap];
                          const isLoadingSubServices = loadingSubServices[item.id] || false;
                          
                          // Show sub-service dropdown if service has sub-services
                          if (allSubServices.length > 0 || isLoadingSubServices) {
                            return (
                              <div>
                                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1.5" style={{ fontWeight: 500 }}>
                                  Sub-Service <span className="text-slate-400">(Optional)</span>
                                </label>
                                <select
                                  value={item.sub_service_id || ''}
                                  onChange={(e) => {
                                    const subServiceId = e.target.value ? parseInt(e.target.value) : null;
                                    updateServiceItem(item.id, 'sub_service_id', subServiceId);
                                    setErrors(prev => ({ ...prev, services: undefined }));
                                  }}
                                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb]"
                                  disabled={isLoadingSubServices}
                                >
                                  <option value="">Select sub-service (optional)...</option>
                                  {isLoadingSubServices ? (
                                    <option disabled>Loading sub-services...</option>
                                  ) : allSubServices.length === 0 ? (
                                    <option disabled>No sub-services available</option>
                                  ) : (
                                    allSubServices.map(subService => {
                                      const subServiceId = typeof subService.id === 'string' ? parseInt(subService.id) : subService.id;
                                      return (
                                        <option key={subService.id} value={subServiceId}>
                                          {subService.name}
                                        </option>
                                      );
                                    })
                                  )}
                                </select>
                              </div>
                            );
                          }
                          return null;
                        })()}

                        {/* Amount */}
                        <div>
                          <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1.5" style={{ fontWeight: 500 }}>
                            Amount <span className="text-red-500">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">$</span>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.amount || ''}
                              onChange={(e) => {
                                const amount = e.target.value ? parseFloat(e.target.value) : null;
                                updateServiceItem(item.id, 'amount', amount);
                                setErrors(prev => ({ ...prev, services: undefined }));
                              }}
                              placeholder="0.00"
                              className="w-full pl-8 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb]"
                            />
                          </div>
                        </div>
                        
                        {/* Distribution to Children */}
                        {item.service_id && (() => {
                          const serviceChildren = serviceChildrenMap[item.service_id] || [];
                          const isLoadingServiceChildren = loadingServiceChildren[item.id] || false;
                          
                          if (serviceChildren.length > 0 || isLoadingServiceChildren) {
                            return (
                              <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                                <div className="flex items-center justify-between mb-3">
                                  <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={item.distributeToChildren}
                                      onChange={(e) => {
                                        const shouldDistribute = e.target.checked;
                                        updateServiceItem(item.id, 'distributeToChildren', shouldDistribute);
                                        
                                        if (shouldDistribute && serviceChildren.length > 0) {
                                          // Auto-select ALL children assigned to this service
                                          const allChildIds = serviceChildren.map(c => c.id);
                                          
                                          setServices(services.map(s => {
                                            if (s.id === item.id) {
                                              // Calculate amount per child (use current amount or 0)
                                              const totalAmount = s.amount || 0;
                                              const amountPerChild = allChildIds.length > 0 ? totalAmount / allChildIds.length : 0;
                                              
                                              const childAmounts: Record<number, number> = {};
                                              allChildIds.forEach(childId => {
                                                childAmounts[childId] = amountPerChild;
                                              });
                                              
                                              return {
                                                ...s,
                                                distributeToChildren: true,
                                                selectedChildIds: allChildIds, // Select ALL children
                                                childAmounts
                                              };
                                            }
                                            return s;
                                          }));
                                        } else if (!shouldDistribute) {
                                          // Clear selections when unchecked
                                          setServices(services.map(s => {
                                            if (s.id === item.id) {
                                              return {
                                                ...s,
                                                selectedChildIds: [],
                                                childAmounts: {}
                                              };
                                            }
                                            return s;
                                          }));
                                        }
                                      }}
                                      className="w-4 h-4 rounded border-slate-300 text-[#2563eb] focus:ring-[#2563eb]"
                                    />
                                    <span className="text-xs text-slate-600 dark:text-slate-400" style={{ fontWeight: 500 }}>
                                      Distribute to children assigned to this service
                                    </span>
                                  </label>
                                  {item.distributeToChildren && item.selectedChildIds.length > 0 && (
                                    <button
                                      onClick={() => distributeAmountEqually(item.id)}
                                      className="text-xs text-[#2563eb] hover:text-[#1d4ed8] transition-colors"
                                      style={{ fontWeight: 500 }}
                                    >
                                      Distribute Equally
                                    </button>
                                  )}
                                </div>
                                
                                {item.distributeToChildren && (
                                  <div className="space-y-2 max-h-48 overflow-y-auto">
                                    {isLoadingServiceChildren ? (
                                      <p className="text-xs text-slate-500 text-center py-2">Loading children...</p>
                                    ) : serviceChildren.length === 0 ? (
                                      <p className="text-xs text-slate-500 text-center py-2">No children assigned to this service</p>
                                    ) : (
                                      serviceChildren.map(child => {
                                        const isSelected = item.selectedChildIds.includes(child.id);
                                        const childAmount = item.childAmounts[child.id] || 0;
                                        return (
                                          <div
                                            key={child.id}
                                            className={`p-2 rounded-lg border ${
                                              isSelected
                                                ? 'border-[#2563eb] bg-blue-50 dark:bg-blue-900/20'
                                                : 'border-slate-200 dark:border-slate-700'
                                            }`}
                                          >
                                            <div className="flex items-center gap-2 mb-2">
                                              <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() => toggleChildSelection(item.id, child.id)}
                                                className="w-4 h-4 rounded border-slate-300 text-[#2563eb] focus:ring-[#2563eb]"
                                              />
                                              <span className="text-xs text-slate-900 dark:text-white flex-1" style={{ fontWeight: 500 }}>
                                                {child.name}
                                              </span>
                                            </div>
                                            {isSelected && (
                                              <div className="ml-6">
                                                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                                                  Amount for {child.name}
                                                </label>
                                                <div className="relative">
                                                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500 text-xs">$</span>
                                                  <input
                                                    type="number"
                                                    step="0.01"
                                                    min="0"
                                                    value={childAmount.toFixed(2)}
                                                    onChange={(e) => {
                                                      const amount = e.target.value ? parseFloat(e.target.value) : 0;
                                                      updateChildAmount(item.id, child.id, amount);
                                                    }}
                                                    className="w-full pl-6 pr-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs focus:outline-none focus:ring-1 focus:ring-[#2563eb]/20 focus:border-[#2563eb]"
                                                  />
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })
                                    )}
                                  </div>
                                )}
                                
                                {item.distributeToChildren && item.selectedChildIds.length > 0 && (
                                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                                    <div className="flex items-center justify-between text-xs">
                                      <span className="text-slate-600 dark:text-slate-400">Total Distributed:</span>
                                      <span className="text-slate-900 dark:text-white font-semibold">
                                        ${Object.values(item.childAmounts).reduce((sum, amt) => sum + amt, 0).toFixed(2)}
                                      </span>
                                    </div>
                                    {item.amount && Math.abs(Object.values(item.childAmounts).reduce((sum, amt) => sum + amt, 0) - item.amount) > 0.01 && (
                                      <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                                        Warning: Distributed amount doesn't match total amount
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          }
                          return null;
                        })()}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Total Amount */}
                {services.length > 1 && totalAmount > 0 && (
                  <div className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                    <span className="text-sm text-slate-700 dark:text-slate-300" style={{ fontWeight: 600 }}>
                      Total Amount:
                    </span>
                    <span className="text-lg text-[#2563eb] dark:text-blue-400" style={{ fontWeight: 700 }}>
                      ${totalAmount.toFixed(2)}
                    </span>
                  </div>
                )}

                {errors.services && (
                  <p className="mt-2 text-xs text-red-600 dark:text-red-400">{errors.services}</p>
                )}

                <div className="space-y-4 mt-6 pt-6 border-t border-slate-200 dark:border-slate-700">
                  {/* Date */}
                  <div>
                    <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                      Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => {
                        setDate(e.target.value);
                        setErrors(prev => ({ ...prev, date: undefined }));
                      }}
                      className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb]"
                    />
                    {errors.date && (
                      <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.date}</p>
                    )}
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                      Description/Notes
                    </label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Add any additional notes or description..."
                      rows={3}
                      className="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb] resize-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - File Upload & Summary */}
            <div className="space-y-6">
              {/* File Upload */}
              <div className="bg-white dark:bg-[#1e293b] rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-6">
                <h3 className="text-lg text-slate-900 dark:text-white mb-4" style={{ fontWeight: 600 }}>
                  3. Upload Receipt Image <span className="text-red-500">*</span>
                </h3>

                {!receiptImageBase64 ? (
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg p-8 text-center hover:border-[#2563eb] transition-colors cursor-pointer"
                  >
                    <input
                      type="file"
                      id="receipt-upload"
                      accept="image/png,image/jpeg,image/jpg"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <label htmlFor="receipt-upload" className="cursor-pointer">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                          <span className="material-symbols-outlined text-[#2563eb] text-3xl">
                            upload_file
                          </span>
                        </div>
                        <div>
                          <p className="text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                            Click to upload or drag and drop
                          </p>
                          <p className="text-sm text-slate-500 mt-1">
                            PNG, JPG, JPEG up to 10MB
                          </p>
                        </div>
                      </div>
                    </label>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="relative rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                      <img
                        src={receiptImageBase64}
                        alt="Receipt preview"
                        className="w-full h-auto max-h-64 object-contain"
                      />
                    </div>
                    <button
                      onClick={() => {
                        setReceiptImageBase64('');
                        setReceiptImageFile(null);
                        setErrors(prev => ({ ...prev, image: undefined }));
                      }}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors text-sm"
                      style={{ fontWeight: 500 }}
                    >
                      <span className="material-symbols-outlined text-[20px]">refresh</span>
                      Upload Different Image
                    </button>
                  </div>
                )}
                {errors.image && (
                  <p className="mt-2 text-xs text-red-600 dark:text-red-400">{errors.image}</p>
                )}
              </div>

              {/* Upload Summary */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl border border-blue-200 dark:border-blue-800 p-6">
                <h4 className="text-sm text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-3" style={{ fontWeight: 600 }}>
                  Upload Summary
                </h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Child Selected:</span>
                    <span className={`text-sm ${selectedChildId ? 'text-green-600 dark:text-green-400' : 'text-slate-400'}`} style={{ fontWeight: 500 }}>
                      {selectedChildId ? '✓ Yes' : '✗ No'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Receipt Uploaded:</span>
                    <span className={`text-sm ${receiptImageBase64 ? 'text-green-600 dark:text-green-400' : 'text-slate-400'}`} style={{ fontWeight: 500 }}>
                      {receiptImageBase64 ? '✓ Yes' : '✗ No'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Amount Entered:</span>
                    <span className={`text-sm ${services.some(s => s.amount && s.amount > 0) ? 'text-green-600 dark:text-green-400' : 'text-slate-400'}`} style={{ fontWeight: 500 }}>
                      {services.some(s => s.amount && s.amount > 0) ? '✓ Yes' : '✗ No'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Service Type:</span>
                    <span className={`text-sm ${services.some(s => s.service_id !== null || s.sub_service_id !== null) ? 'text-green-600 dark:text-green-400' : 'text-slate-400'}`} style={{ fontWeight: 500 }}>
                      {services.some(s => s.service_id !== null || s.sub_service_id !== null) ? '✓ Yes' : '✗ No'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 py-4">
            <button
              onClick={() => navigate('/receipts')}
              disabled={loading}
              className="flex-1 px-6 py-3 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ fontWeight: 500 }}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={!isFormValid() || loading}
              className={`flex-1 px-6 py-3 rounded-lg transition-colors flex items-center justify-center gap-2 ${
                isFormValid() && !loading
                  ? 'bg-[#2563eb] hover:bg-[#1d4ed8] text-white'
                  : 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
              }`}
              style={{ fontWeight: 600 }}
            >
              {loading ? (
                <>
                  <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                  Uploading...
                </>
              ) : isFormValid() ? (
                'Submit'
              ) : (
                'Complete Required Fields'
              )}
            </button>
          </div>
        </div>
    </div>
  );
}
