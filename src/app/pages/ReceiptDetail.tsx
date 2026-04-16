import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import Swal from 'sweetalert2';
import apiClient from '../utils/api';
import { ReceiptImagePreview } from '../components/receipt-detail/ReceiptImagePreview';
import { Notification } from '../components/Notification';
import { fetchServicesList, fetchSubServicesList, ApiService, ApiSubService } from '../services/servicesApi';

export function ReceiptDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const receiptData = location.state?.receipt;
  const receiptDetails = location.state?.receiptDetails;
  const [apiReceiptData, setApiReceiptData] = useState<any>(null);
  const [isLoadingReceipt, setIsLoadingReceipt] = useState<boolean>(false);
  
  // Services state
  const [servicesList, setServicesList] = useState<ApiService[]>([]);
  const [isLoadingServices, setIsLoadingServices] = useState<boolean>(false);
  const [subServicesMap, setSubServicesMap] = useState<Record<number, ApiSubService[]>>({});
  
  // Initialize allocations from API items if available (parent's allocations)
  const initializeAllocations = (items: any[]) => {
    if (!items || items.length === 0) {
      return {};
    }
    
    // Create allocations object from API items (parent's allocations)
    const allocationsObj: any = {};
    items.forEach((item: any) => {
      const key = `service_${item.service_id}`;
      allocationsObj[key] = item.amount || '0.00';
      // If sub-service exists, store it
      if (item.sub_service_id) {
        allocationsObj[`${key}_sub`] = item.sub_service_id;
      }
    });
    return allocationsObj;
  };

  const [allocations, setAllocations] = useState<any>({});
  
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [notification, setNotification] = useState<{
    message: string;
    type: 'success' | 'error' | 'warning' | 'info';
  } | null>(null);
  const [zoom, setZoom] = useState(100);
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [isKeepingPending, setIsKeepingPending] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [pendingNote, setPendingNote] = useState('');

  // Fetch receipt details from API if not provided
  const fetchReceiptDetails = useCallback(async () => {
    const receiptId = id || receiptData?.id;
    
    if (!receiptId || receiptDetails) {
      // If we already have receiptDetails from navigation, use it
      if (receiptDetails) {
        setApiReceiptData(receiptDetails);
        return;
      }
      return;
    }

    setIsLoadingReceipt(true);
    try {
      const response = await apiClient.post('/receipt/details', {
        receipt_id: receiptId
      });

      if (response.data.success === true && response.data.data) {
        setApiReceiptData(response.data.data);
      }
    } catch (err: any) {
      console.error('Error fetching receipt details:', err);
    } finally {
      setIsLoadingReceipt(false);
    }
  }, [id, receiptData, receiptDetails]);

  useEffect(() => {
    fetchReceiptDetails();
  }, [fetchReceiptDetails]);

  // Fetch all active services
  const fetchServices = useCallback(async () => {
    setIsLoadingServices(true);
    try {
      const services = await fetchServicesList();
      // Filter only enabled/active services
      const activeServices = services.filter((service: ApiService) => {
        const enabled = service.enabled !== undefined 
          ? service.enabled 
          : (service as any).status !== undefined 
            ? (service as any).status 
            : true;
        return enabled === true || enabled === 1 || enabled === '1' || String(enabled) === '1';
      });
      setServicesList(activeServices);
      
      // Fetch sub-services for services that have them
      const servicesWithSubServices = activeServices.filter((s: ApiService) => 
        s.hasSubServices || (s as any).has_sub_services || (s.subServices && s.subServices.length > 0)
      );
      
      const subServicesPromises = servicesWithSubServices.map(async (service: ApiService) => {
        try {
          const serviceId = typeof service.id === 'string' ? parseInt(service.id) : service.id;
          const subServices = await fetchSubServicesList(serviceId);
          return { serviceId, subServices };
        } catch (err) {
          console.error(`Error fetching sub-services for service ${service.id}:`, err);
          return { serviceId: typeof service.id === 'string' ? parseInt(service.id) : service.id, subServices: [] };
        }
      });
      
      const subServicesResults = await Promise.all(subServicesPromises);
      const newSubServicesMap: Record<number, ApiSubService[]> = {};
      subServicesResults.forEach(({ serviceId, subServices }) => {
        newSubServicesMap[serviceId] = subServices;
      });
      setSubServicesMap(newSubServicesMap);
    } catch (err: any) {
      console.error('Error fetching services:', err);
    } finally {
      setIsLoadingServices(false);
    }
  }, []);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  // Merge API data with receipt data
  const mergedReceiptData = apiReceiptData || receiptDetails || {};
  const receiptInfo = mergedReceiptData.receipt || {};
  const receiptItems: any[] = mergedReceiptData.items || [];
  const childInfo = mergedReceiptData.child || {};

  // Initialize allocations when API data is available
  useEffect(() => {
    if (receiptItems && receiptItems.length > 0) {
      const initialAllocations = initializeAllocations(receiptItems);
      setAllocations(initialAllocations);
    }
  }, [receiptItems]);

  const receipt = receiptData || {
    id: receiptInfo.id || '#RCT-8492',
    parent: 'Michael Thompson',
    child: childInfo.name || 'Emily Johnson',
    date: receiptInfo.created_at ? new Date(receiptInfo.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Oct 24, 2023',
    time: receiptInfo.created_at ? new Date(receiptInfo.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : '10:45 AM',
    amount: receiptInfo.total_amount ? `$${parseFloat(receiptInfo.total_amount).toFixed(2)}` : '$175.00',
    status: receiptInfo.status || 'pending',
    receiptImage: receiptInfo.receipt_image_url || ''
  };

  // Calculate total amount from API or use default
  const totalAmount = receiptInfo.total_amount ? parseFloat(receiptInfo.total_amount) : 175.00;
  
  // Calculate allocated amount from allocations state
  const allocatedAmount: number = Object.keys(allocations).reduce((sum: number, key: string) => {
    // Skip sub-service ID keys
    if (key.endsWith('_sub')) return sum;
    
    // Only process service_* keys
    if (!key.startsWith('service_')) return sum;
    
    const numVal = typeof allocations[key] === 'string' || typeof allocations[key] === 'number' 
      ? parseFloat(String(allocations[key])) 
      : 0;
    return sum + (isNaN(numVal) ? 0 : numVal);
  }, 0);
  
  const remainingAmount = totalAmount - allocatedAmount;
  const allocationProgress = totalAmount > 0 ? (allocatedAmount / totalAmount) * 100 : 0;

  const handleAllocationChange = (serviceId: number, value: string, subServiceId?: number | null) => {
    const key = `service_${serviceId}`;
    const subServiceKey = `${key}_sub`;
    const newAllocations = { ...allocations };
    
    // Parse and validate the value
    const trimmedValue = value.trim();
    
    console.log(`[Allocation Change] serviceId: ${serviceId}, value: "${value}", trimmed: "${trimmedValue}", subServiceId: ${subServiceId}`);
    
    // Handle sub-service first (independent of amount)
    if (subServiceId !== undefined) {
      // Explicit sub-service change (from dropdown)
      if (subServiceId !== null) {
        // Store sub-service even if amount is empty (user can select sub-service first)
        newAllocations[subServiceKey] = subServiceId;
        console.log(`[Allocation Change] Stored sub-service: ${subServiceKey} = ${subServiceId}`);
      } else {
        // subServiceId is explicitly null (user cleared selection)
        delete newAllocations[subServiceKey];
        console.log(`[Allocation Change] Removed sub-service: ${subServiceKey}`);
      }
    }
    // If subServiceId is undefined, preserve existing sub-service
    
    // Handle amount
    if (trimmedValue === '' || trimmedValue === '0' || trimmedValue === '0.00') {
      // Remove allocation amount if empty or zero
      delete newAllocations[key];
      console.log(`[Allocation Change] Removed allocation amount for service ${serviceId}`);
      // Note: Don't delete sub-service here - it's handled separately above
    } else {
      // Store the numeric value as string (e.g., "400" or "400.50")
      const numValue = parseFloat(trimmedValue);
      if (!isNaN(numValue) && numValue > 0) {
        newAllocations[key] = trimmedValue; // Store as entered (e.g., "400" or "400.50")
        console.log(`[Allocation Change] Stored allocation: ${key} = "${trimmedValue}"`);
      } else {
        console.log(`[Allocation Change] Invalid value: "${trimmedValue}" (parsed: ${numValue})`);
      }
    }
    
    console.log(`[Allocation Change] New allocations state:`, newAllocations);
    setAllocations(newAllocations);
  };

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => {
      if (prev.includes(category)) {
        return prev.filter(c => c !== category);
      } else {
        return [...prev, category];
      }
    });
  };

  const handleKeepPending = async () => {
    // Get receipt ID from params, receiptData, or receipt object
    const receiptId = id || receiptData?.id || receipt?.id;
    
    if (!receiptId) {
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: 'Receipt ID not found. Please try again.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
      return;
    }

    // Extract numeric ID if it's in format like "#RCT-8492" or "R-2023-8492"
    let numericId: number;
    if (typeof receiptId === 'string') {
      // Remove any non-numeric characters except digits
      const idMatch = receiptId.match(/\d+/);
      if (idMatch) {
        numericId = parseInt(idMatch[0]);
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Error!',
          text: 'Invalid receipt ID format.',
          confirmButtonText: 'OK',
          confirmButtonColor: '#dc2626'
        });
        return;
      }
    } else {
      numericId = receiptId;
    }

    setIsKeepingPending(true);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // API endpoint: POST /receipts/keep-pending
      // Request body: { receipt_id: number, pending_reason: string }
      // Note: pending_reason is required by the API
      const requestBody: any = {
        receipt_id: numericId,
        pending_reason: pendingNote && pendingNote.trim() ? pendingNote.trim() : 'No reason provided'
      };

      const response = await apiClient.post('/receipts/keep-pending', requestBody);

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
          title: 'Success!',
          text: response.data?.message || (pendingNote ? 'Receipt has been kept as pending with your note.' : 'Receipt has been kept as pending.'),
          timer: 3000,
          showConfirmButton: false,
          toast: true,
          position: 'top-end'
        });

        // Clear the note
        setPendingNote('');

        // Refresh receipt data
        await fetchReceiptDetails();
        
        // Stay on the same page (don't navigate away)
      } else {
        throw new Error(response.data?.message || 'Failed to keep receipt as pending.');
      }
    } catch (err: any) {
      console.error('Error keeping receipt as pending:', err);
      
      // Get error message - prioritize err.message as requested
      let errorMessage = 'Failed to keep receipt as pending. Please try again.';
      
      // Handle 422 validation errors specifically
      if (err.response?.status === 422) {
        // Check for validation errors in the response
        if (err.response?.data?.errors) {
          const errors = err.response.data.errors;
          // Get the first error message from validation errors
          const firstErrorKey = Object.keys(errors)[0];
          if (firstErrorKey && Array.isArray(errors[firstErrorKey]) && errors[firstErrorKey].length > 0) {
            errorMessage = errors[firstErrorKey][0];
          } else if (err.response?.data?.message) {
            errorMessage = err.response.data.message;
          }
        } else if (err.response?.data?.message) {
          errorMessage = err.response.data.message;
        }
      } else if (err.message) {
        // First check err.message (as requested by user)
        errorMessage = err.message;
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.response?.data?.error) {
        errorMessage = err.response.data.error;
      } else if (err.response?.status === 401) {
        errorMessage = 'Authentication failed. Please log in again.';
      } else if (err.response?.status === 403) {
        errorMessage = 'You do not have permission to update receipt status.';
      } else if (err.response?.status === 404) {
        errorMessage = 'Receipt not found.';
      } else if (err.response?.status >= 500) {
        errorMessage = 'Server error. Please try again later.';
      }

      // Show error message with SweetAlert2
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: errorMessage,
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
    } finally {
      setIsKeepingPending(false);
    }
  };

  const handleReject = async () => {
    // Validate reject reason
    if (!rejectReason || rejectReason.trim() === '') {
      Swal.fire({
        icon: 'warning',
        title: 'Reason Required!',
        text: 'Please select a reason for rejecting this receipt.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#f59e0b'
      });
      return;
    }

    // Get receipt ID from params, receiptData, or receipt object
    const receiptId = id || receiptData?.id || receipt?.id;
    
    if (!receiptId) {
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: 'Receipt ID not found. Please try again.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
      return;
    }

    // Extract numeric ID if it's in format like "#RCT-8492" or "R-2023-8492"
    let numericId: number;
    if (typeof receiptId === 'string') {
      // Remove any non-numeric characters except digits
      const idMatch = receiptId.match(/\d+/);
      if (idMatch) {
        numericId = parseInt(idMatch[0]);
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Error!',
          text: 'Invalid receipt ID format.',
          confirmButtonText: 'OK',
          confirmButtonColor: '#dc2626'
        });
        return;
      }
    } else {
      numericId = parseInt(String(receiptId));
    }

    setIsRejecting(true);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // Call reject API
      const response = await apiClient.post('/receipts/reject', {
        receipt_id: numericId,
        reject_reason: rejectReason.trim()
      });

      if (response.data.success === true) {
        // Show success alert using SweetAlert2
        Swal.fire({
          icon: 'success',
          title: 'Receipt Rejected!',
          text: response.data.message || 'Receipt has been rejected successfully.',
          timer: 3000,
          showConfirmButton: false,
          toast: true,
          position: 'top-end'
        });

        // Navigate back to receipts page after a short delay
        setTimeout(() => {
          navigate('/receipts');
        }, 1500);
      } else {
        throw new Error(response.data.message || 'Failed to reject receipt.');
      }
    } catch (err: any) {
      console.error('Error rejecting receipt:', err);
      
      // Extract error message
      let errorMessage = 'An error occurred while rejecting the receipt. Please try again.';
      
      if (err.response?.status === 401) {
        errorMessage = 'Authentication failed. Please log in again.';
        // apiClient interceptor will handle redirect
      } else if (err.response?.status === 403) {
        errorMessage = 'You do not have permission to reject receipts.';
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
        title: 'Rejection Failed!',
        text: errorMessage,
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
    } finally {
      setIsRejecting(false);
    }
  };

  const handleApprove = async () => {
    // Validate that remaining amount is 0
    if (remainingAmount !== 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Allocation Required!',
        text: `Please allocate the full receipt amount. Remaining amount: $${remainingAmount.toFixed(2)}`,
        confirmButtonText: 'OK',
        confirmButtonColor: '#f59e0b'
      });
      return;
    }

    // Get receipt ID from params, receiptData, or receipt object
    const receiptId = id || receiptData?.id || receipt?.id;
    
    if (!receiptId) {
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: 'Receipt ID not found. Please try again.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
      return;
    }

    // Extract numeric ID if it's in format like "#RCT-8492" or "R-2023-8492"
    let numericId: number;
    if (typeof receiptId === 'string') {
      // Remove any non-numeric characters except digits
      const idMatch = receiptId.match(/\d+/);
      if (idMatch) {
        numericId = parseInt(idMatch[0]);
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Error!',
          text: 'Invalid receipt ID format.',
          confirmButtonText: 'OK',
          confirmButtonColor: '#dc2626'
        });
        return;
      }
    } else {
      numericId = parseInt(String(receiptId));
    }

    setIsApproving(true);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // Build allocations array from allocations state
      const items: Array<{
        service_id: number;
        sub_service_id?: number | null;
        amount: number;
      }> = [];
      
      console.log('=== APPROVAL DEBUG ===');
      console.log('Allocations state:', allocations);
      console.log('Allocation keys:', Object.keys(allocations));
      console.log('Total amount:', totalAmount);
      console.log('Allocated amount:', allocatedAmount);
      console.log('Remaining amount:', remainingAmount);
      
      Object.keys(allocations).forEach((key) => {
        // Skip sub-service ID keys
        if (key.endsWith('_sub')) {
          console.log(`Skipping sub-service key: ${key}`);
          return;
        }
        
        // Extract service_id from key (format: service_5)
        const serviceIdMatch = key.match(/service_(\d+)/);
        if (!serviceIdMatch) {
          console.log(`Key ${key} doesn't match service pattern`);
          return;
        }
        
        const serviceId = parseInt(serviceIdMatch[1]);
        const amountValue = allocations[key];
        const amount = parseFloat(String(amountValue || '0'));
        
        console.log(`Processing key: ${key}, serviceId: ${serviceId}, amountValue: "${amountValue}", parsed amount: ${amount}`);
        
        // Only include if amount > 0
        if (amount > 0 && !isNaN(amount)) {
          // Check if there's a sub-service for this service
          const subServiceKey = `${key}_sub`;
          const subServiceId = allocations[subServiceKey] ? parseInt(String(allocations[subServiceKey])) : null;
          
          console.log(`Adding item: service_id=${serviceId}, sub_service_id=${subServiceId}, amount=${amount}`);
          
          items.push({
            service_id: serviceId,
            sub_service_id: subServiceId || null,
            amount: amount
          });
        } else {
          console.log(`Skipping ${key} - amount is 0 or invalid (amountValue: "${amountValue}", parsed: ${amount})`);
        }
      });

      console.log('Final items array:', JSON.stringify(items, null, 2));
      console.log('Items count:', items.length);
      console.log('Request payload will be:', JSON.stringify({ receipt_id: numericId, items: items }, null, 2));

      // Validate that we have items to send
      if (items.length === 0) {
        console.error('ERROR: No items to send! Allocations:', allocations);
        Swal.fire({
          icon: 'warning',
          title: 'Allocation Required!',
          text: 'Please allocate amounts to at least one service before approving. Check console for details.',
          confirmButtonText: 'OK',
          confirmButtonColor: '#f59e0b'
        });
        setIsApproving(false);
        return;
      }

      // Call approve API with allocations
      const response = await apiClient.post('/receipts/approve', {
        receipt_id: numericId,
        items: items
      });

      if (response.data.success === true) {
        // Show success alert using SweetAlert2
        Swal.fire({
          icon: 'success',
          title: 'Receipt Approved!',
          text: response.data.message || 'Receipt has been approved successfully.',
          timer: 3000,
          showConfirmButton: false,
          toast: true,
          position: 'top-end'
        });

        // Navigate back to receipts page after a short delay
        setTimeout(() => {
          navigate('/receipts');
        }, 1500);
      } else {
        throw new Error(response.data.message || 'Failed to approve receipt.');
      }
    } catch (err: any) {
      console.error('Error approving receipt:', err);
      
      // Extract error message
      let errorMessage = 'An error occurred while approving the receipt. Please try again.';
      
      if (err.response?.status === 401) {
        errorMessage = 'Authentication failed. Please log in again.';
        // apiClient interceptor will handle redirect
      } else if (err.response?.status === 403) {
        errorMessage = 'You do not have permission to approve receipts.';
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
        title: 'Approval Failed!',
        text: errorMessage,
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
    } finally {
      setIsApproving(false);
    }
  };

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 20, 200)); // Max 200%
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 20, 60)); // Min 60%
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoom > 100) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging && zoom > 100) {
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };

  const handleOpenInNewTab = () => {
    // Create a new window with the receipt content
    const receiptWindow = window.open('', '_blank');
    if (receiptWindow) {
      receiptWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Receipt ${receipt.id}</title>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
          <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0" />
          <style>
            body {
              margin: 0;
              padding: 40px;
              background: #f1f5f9;
              font-family: 'Inter', sans-serif;
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 100vh;
            }
            .receipt-container {
              background: white;
              padding: 40px;
              font-family: 'Courier New', monospace;
              font-size: 14px;
              line-height: 1.6;
              box-shadow: 0 10px 30px rgba(0,0,0,0.1);
              border: 1px solid #e2e8f0;
              max-width: 400px;
            }
            h2 {
              font-weight: 700;
              margin: 0;
            }
            .header-icon {
              width: 48px;
              height: 48px;
              border-radius: 50%;
              border: 2px solid #1e293b;
              display: flex;
              align-items: center;
              justify-content: center;
              margin: 0 auto 24px;
            }
            table {
              width: 100%;
              margin: 24px 0;
            }
            th {
              text-align: left;
              padding-bottom: 8px;
              font-weight: normal;
              color: #64748b;
            }
            td {
              padding: 4px 0;
            }
            .total-section {
              background: #f8fafc;
              padding: 12px;
              margin: 0 -12px 32px;
              border-top: 1px solid #e2e8f0;
              border-bottom: 1px solid #e2e8f0;
            }
            .divider {
              border-bottom: 2px dashed #cbd5e1;
              margin: 24px 0;
            }
            .barcode {
              margin-top: 32px;
              padding-top: 16px;
              border-top: 1px solid #f1f5f9;
            }
          </style>
        </head>
        <body>
          <div class="receipt-container">
            <div class="header-icon">
              <span class="material-symbols-outlined" style="color: #1e293b;">school</span>
            </div>
            
            <div style="text-align: center; margin-bottom: 32px;" class="divider">
              <h2 style="font-size: 20px; margin-bottom: 4px; color: #1e293b;">SUNFLOWER ACADEMY</h2>
              <p style="font-size: 12px; color: #64748b; font-family: 'Inter', sans-serif; margin: 4px 0;">123 Learning Lane, Springfield, IL</p>
              <p style="font-size: 12px; color: #64748b; font-family: 'Inter', sans-serif; margin: 4px 0;">(555) 123-4567</p>
            </div>
            
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 11px; text-transform: uppercase; color: #64748b;">
              <span>Date</span>
              <span>Time</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 24px; font-weight: 700;">
              <span>OCT 24, 2023</span>
              <span>09:30 AM</span>
            </div>
            
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 11px; text-transform: uppercase; color: #64748b;">
              <span>Receipt #</span>
              <span>Ref ID</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 24px; font-weight: 700;" class="divider">
              <span>8492</span>
              <span>TRX-9982-A</span>
            </div>
            
            <table>
              <thead style="font-size: 11px; color: #64748b; border-bottom: 1px solid #e2e8f0;">
                <tr>
                  <th>Item</th>
                  <th style="text-align: right;">Amt</th>
                </tr>
              </thead>
              <tbody style="font-size: 14px;">
                <tr>
                  <td style="padding-top: 12px; padding-bottom: 4px;">Lunch Program (Oct)</td>
                  <td style="padding-top: 12px; padding-bottom: 4px; text-align: right; font-weight: 700;">$120.00</td>
                </tr>
                <tr>
                  <td style="padding: 4px 0;">Aftercare (1 wk)</td>
                  <td style="padding: 4px 0; text-align: right; font-weight: 700;">$55.00</td>
                </tr>
              </tbody>
            </table>
            
            <div class="total-section" style="display: flex; justify-content: space-between; align-items: flex-end; font-size: 20px; font-weight: 700;">
              <span>TOTAL</span>
              <span>$175.00</span>
            </div>
            
            <div style="text-align: center;">
              <p style="font-size: 12px; font-weight: 700; margin: 8px 0;">PAYMENT SUCCESSFUL</p>
              <p style="font-size: 10px; color: #94a3b8; font-family: 'Inter', sans-serif; margin: 4px 0;">
                Card: **** **** **** 4242 (Visa)<br/>
                Auth Code: 883721
              </p>
            </div>
            
            <div class="barcode">
              <svg style="height: 48px; width: 100%; opacity: 0.6;" preserveAspectRatio="none" viewBox="0 0 100 20">
                <rect fill="black" height="16" width="2" x="10" y="2"></rect>
                <rect fill="black" height="16" width="1" x="14" y="2"></rect>
                <rect fill="black" height="16" width="3" x="18" y="2"></rect>
                <rect fill="black" height="16" width="1" x="24" y="2"></rect>
                <rect fill="black" height="16" width="4" x="30" y="2"></rect>
                <rect fill="black" height="16" width="2" x="40" y="2"></rect>
                <rect fill="black" height="16" width="2" x="46" y="2"></rect>
                <rect fill="black" height="16" width="1" x="52" y="2"></rect>
                <rect fill="black" height="16" width="3" x="60" y="2"></rect>
                <rect fill="black" height="16" width="2" x="70" y="2"></rect>
                <rect fill="black" height="16" width="4" x="80" y="2"></rect>
              </svg>
            </div>
          </div>
        </body>
        </html>
      `);
      receiptWindow.document.close();
    }
  };

  return (
    <>
      {/* Notification */}
      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}
      
      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-[1600px] mx-auto flex flex-col gap-6">
            {/* Page Title */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl tracking-tight text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                    Receipt Review
                  </h2>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900/30" style={{ fontWeight: 600 }}>
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                    Pending Action
                  </span>
                </div>
                <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                  Submitted by parent on {receipt.date} at {receipt.time}
                </p>
              </div>
            </div>
            
            {/* Main Content Grid */}
            <div className="grid lg:grid-cols-12 gap-6 pb-20">
              {/* Left Side - Document Preview */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                <ReceiptImagePreview imageUrl={receipt.receiptImage || receiptInfo.receipt_image_url || 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&q=80'} />
              </div>
              
              {/* Right Side - Details and Actions */}
              <div className="lg:col-span-7 flex flex-col gap-6">
                {/* Payment Details */}
                <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-50 to-transparent dark:from-blue-900/10 rounded-bl-full pointer-events-none"></div>
                  <h3 className="text-sm text-slate-800 dark:text-slate-200 mb-5 flex items-center gap-2 relative z-10" style={{ fontWeight: 700 }}>
                    <span className="w-6 h-6 rounded-md bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400 flex items-center justify-center text-[16px]">
                      <span className="material-symbols-outlined text-[16px]">payments</span>
                    </span>
                    Payment Details
                  </h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 relative z-10">
                    <div className="group p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 hover:border-blue-200 dark:hover:border-blue-800 transition-colors">
                      <p className="text-xs text-slate-400 mb-1.5 uppercase tracking-wide" style={{ fontWeight: 500 }}>Student</p>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-900 dark:text-indigo-300 flex items-center justify-center text-xs" style={{ fontWeight: 700 }}>
                          EJ
                        </div>
                        <p className="text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>
                          {receipt.child?.name || receipt.childName || receipt.child || 'N/A'}
                        </p>
                      </div>
                    </div>
                    
                    <div className="group p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 hover:border-blue-200 dark:hover:border-blue-800 transition-colors">
                      <p className="text-xs text-slate-400 mb-1.5 uppercase tracking-wide" style={{ fontWeight: 500 }}>Amount Paid</p>
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-emerald-500 text-[18px]">attach_money</span>
                        <p className="text-lg text-slate-900 dark:text-white tracking-tight" style={{ fontWeight: 700 }}>
                          {receipt.amount}
                        </p>
                      </div>
                    </div>
                    
                    <div className="group p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 hover:border-blue-200 dark:hover:border-blue-800 transition-colors">
                      <p className="text-xs text-slate-400 mb-1.5 uppercase tracking-wide" style={{ fontWeight: 500 }}>Date</p>
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-slate-400 text-[18px]">calendar_today</span>
                        <p className="text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>{receipt.date}</p>
                      </div>
                    </div>
                  </div>
                </section>
                
                {/* Service Allocation */}
                <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex-1 flex flex-col">
                  <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900">
                    <h3 className="text-sm text-slate-800 dark:text-slate-200 flex items-center gap-2" style={{ fontWeight: 700 }}>
                      <span className="w-6 h-6 rounded-md bg-purple-100 text-purple-600 dark:bg-purple-900/40 dark:text-purple-400 flex items-center justify-center">
                        <span className="material-symbols-outlined text-[16px]">edit_note</span>
                      </span>
                      Service Allocation
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2.5 py-1 rounded-md border border-blue-100 dark:border-blue-800" style={{ fontWeight: 500 }}>
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                      Required for Approval
                    </div>
                  </div>
                  
                  <div className="p-6 flex-1 flex flex-col gap-5">
                    <div className="flex items-start gap-3 p-3 bg-blue-50/60 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800 rounded-lg text-sm text-blue-800 dark:text-blue-300">
                      <span className="material-symbols-outlined text-[20px] text-blue-600 dark:text-blue-400 shrink-0">info</span>
                      <p className="leading-relaxed text-xs sm:text-sm">
                        Allocate the total receipt amount (<span style={{ fontWeight: 700 }}>${totalAmount.toFixed(2)}</span>) to specific services. Remaining amount must be $0.00 to approve.
                      </p>
                    </div>
                    
                    <div className="space-y-1">
                      <div className="grid grid-cols-12 gap-4 px-3 py-2 text-[11px] text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800" style={{ fontWeight: 700 }}>
                        <div className="col-span-8">Service Category</div>
                        <div className="col-span-4 text-right">Allocation</div>
                      </div>
                      
                      {/* Display All Active Services */}
                      {isLoadingServices ? (
                        <div className="text-center py-8 text-slate-400">
                          <span className="material-symbols-outlined text-[32px] animate-spin">sync</span>
                          <p className="text-sm mt-2">Loading services...</p>
                        </div>
                      ) : servicesList.length === 0 ? (
                        <div className="text-center py-8 text-slate-400">
                          <p className="text-sm">No active services available</p>
                        </div>
                      ) : (
                        servicesList.map((service: ApiService, index: number) => {
                          const serviceId = typeof service.id === 'string' ? parseInt(service.id) : service.id;
                          const allocationKey = `service_${serviceId}`;
                          const subServiceKey = `${allocationKey}_sub`;
                          const currentAmountValue = allocations[allocationKey];
                          const currentAmount = currentAmountValue ? parseFloat(String(currentAmountValue)) : 0;
                          const selectedSubServiceId = allocations[subServiceKey] ? parseInt(String(allocations[subServiceKey])) : null;
                          
                          // Get sub-services for this service
                          const subServices = subServicesMap[serviceId] || service.subServices || [];
                          const hasSubServices = subServices.length > 0;
                          
                          // Get icon based on service name
                          const getServiceIcon = (serviceName: string) => {
                            const name = serviceName.toLowerCase();
                            if (name.includes('lunch') || name.includes('meal') || name.includes('food') || name.includes('breakfast') || name.includes('dinner')) {
                              return 'restaurant';
                            } else if (name.includes('aftercare') || name.includes('after') || name.includes('care')) {
                              return 'child_care';
                            } else if (name.includes('bus') || name.includes('transport')) {
                              return 'directions_bus';
                            } else if (name.includes('enrichment') || name.includes('art') || name.includes('music')) {
                              return 'palette';
                            } else if (name.includes('sport') || name.includes('activity')) {
                              return 'sports_soccer';
                            }
                            return 'category';
                          };

                          // Get color based on index
                          const getServiceColor = (index: number) => {
                            const colors = [
                              'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
                              'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
                              'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
                              'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
                              'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400',
                              'bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-400',
                              'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400'
                            ];
                            return colors[index % colors.length];
                          };

                          return (
                            <div key={serviceId} className="group relative rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors p-2 -mx-2">
                              <div className="grid grid-cols-12 gap-4 items-center">
                                <div className="col-span-8 flex items-center gap-3">
                                  <div className={`w-8 h-8 rounded-lg ${getServiceColor(index)} flex items-center justify-center shrink-0`}>
                                    <span className="material-symbols-outlined text-[18px]">{getServiceIcon(service.name)}</span>
                                  </div>
                                  <div className="flex-1">
                                    <p className="text-sm text-slate-700 dark:text-slate-200" style={{ fontWeight: 500 }}>
                                      {service.name}
                                    </p>
                                    <p className="text-[10px] text-slate-400">{service.description || 'Service'}</p>
                                  </div>
                                </div>
                                <div className="col-span-4 relative">
                                  <div className="relative">
                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500 text-sm">$</span>
                                    <input
                                      type="number"
                                      step="0.01"
                                      min="0"
                                      max={totalAmount}
                                      value={currentAmountValue || ''}
                                      onChange={(e) => {
                                        const value = e.target.value;
                                        console.log(`[Input Change] Service ${serviceId}, input value: "${value}"`);
                                        // Pass undefined for subServiceId to preserve existing selection
                                        handleAllocationChange(serviceId, value, undefined);
                                      }}
                                      onBlur={(e) => {
                                        // Ensure value is stored even if user just clicks away
                                        const value = e.target.value;
                                        if (value && parseFloat(value) > 0) {
                                          console.log(`[Input Blur] Service ${serviceId}, ensuring value is stored: "${value}"`);
                                          // Pass undefined for subServiceId to preserve existing selection
                                          handleAllocationChange(serviceId, value, undefined);
                                        }
                                      }}
                                      placeholder="0.00"
                                      className="w-full pl-6 pr-3 py-1.5 text-sm text-right bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb] transition-colors"
                                    />
                                  </div>
                                </div>
                              </div>
                              
                              {/* Sub-services dropdown if service has sub-services */}
                              {hasSubServices && (
                                <div className="mt-2 ml-11">
                                  <select
                                    value={selectedSubServiceId || ''}
                                    onChange={(e) => {
                                      const subServiceId = e.target.value ? parseInt(e.target.value) : null;
                                      // Get current amount from allocations state to preserve it
                                      const currentAmount = allocations[allocationKey] || '';
                                      console.log(`[Sub-service Change] Service ${serviceId}, subServiceId: ${subServiceId}, preserving amount: "${currentAmount}"`);
                                      // Pass the subServiceId explicitly (null if cleared) and preserve current amount
                                      handleAllocationChange(serviceId, currentAmount || '0', subServiceId);
                                    }}
                                    className="w-full text-xs px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-[#2563eb]/20 focus:border-[#2563eb]"
                                  >
                                    <option value="">Select sub-service (optional)</option>
                                    {subServices.map((sub: ApiSubService) => {
                                      const subId = typeof sub.id === 'string' ? parseInt(sub.id) : sub.id;
                                      return (
                                        <option key={subId} value={subId}>
                                          {sub.name} {sub.rate ? `($${parseFloat(String(sub.rate)).toFixed(2)})` : ''}
                                        </option>
                                      );
                                    })}
                                  </select>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                    
                    {/* Allocation Progress */}
                    <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-slate-500" style={{ fontWeight: 500 }}>Progress</span>
                        <span className={`text-xs flex items-center gap-1 ${remainingAmount === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`} style={{ fontWeight: 700 }}>
                          {remainingAmount === 0 ? (
                            <>
                              <span className="material-symbols-outlined text-[14px]">check_circle</span>
                              Fully Allocated
                            </>
                          ) : (
                            <>Incomplete</>
                          )}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-4 border border-slate-200 dark:border-slate-700">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${
                            remainingAmount === 0 
                              ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' 
                              : 'bg-amber-500'
                          }`}
                          style={{ width: `${allocationProgress}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-800/30 p-3 rounded-lg border border-slate-100 dark:border-slate-700/50">
                        <div className="text-xs text-slate-500">Remaining to allocate</div>
                        <div className="text-sm font-mono text-slate-400" style={{ fontWeight: 700 }}>
                          ${remainingAmount.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
                
                {/* Admin Decision */}
                <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
                  <h3 className="text-sm text-slate-800 dark:text-slate-200 mb-5 flex items-center gap-2" style={{ fontWeight: 700 }}>
                    <span className="w-6 h-6 rounded-md bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 flex items-center justify-center">
                      <span className="material-symbols-outlined text-[16px]">gavel</span>
                    </span>
                    Admin Decision
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Keep Pending */}
                    <div className="relative p-4 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-900/10 hover:shadow-md hover:border-amber-300 dark:hover:border-amber-800 transition-all group">
                      <div className="flex justify-between items-start mb-3">
                        <h4 className="text-amber-900 dark:text-amber-100 text-sm" style={{ fontWeight: 700 }}>Keep Pending</h4>
                        <span className="material-symbols-outlined text-amber-500 text-[20px]">pending</span>
                      </div>
                      <p className="text-[11px] text-amber-800/70 dark:text-amber-300/60 mb-4 h-8 leading-snug">
                        Does not affect balance. Use if more info is needed.
                      </p>
                      <input 
                        className="w-full text-xs border-amber-200 dark:border-amber-800 bg-white dark:bg-amber-950/20 rounded mb-3 focus:ring-amber-500 focus:border-amber-500 py-1.5 px-2" 
                        placeholder="Add optional note..." 
                        type="text"
                        value={pendingNote}
                        onChange={(e) => setPendingNote(e.target.value)}
                        disabled={isKeepingPending}
                      />
                      <button 
                        className="w-full py-2 bg-white dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 text-xs rounded hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors uppercase tracking-wide disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2" 
                        style={{ fontWeight: 700 }} 
                        onClick={handleKeepPending}
                        disabled={isKeepingPending}
                      >
                        {isKeepingPending ? (
                          <>
                            <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
                            Saving...
                          </>
                        ) : (
                          'Save as Pending'
                        )}
                      </button>
                    </div>
                    
                    {/* Reject */}
                    <div className="relative p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-900/10 hover:shadow-md hover:border-red-300 dark:hover:border-red-800 transition-all group">
                      <div className="flex justify-between items-start mb-3">
                        <h4 className="text-red-900 dark:text-red-100 text-sm" style={{ fontWeight: 700 }}>Reject Receipt</h4>
                        <span className="material-symbols-outlined text-red-500 text-[20px]">block</span>
                      </div>
                      <p className="text-[11px] text-red-800/70 dark:text-red-300/60 mb-4 h-8 leading-snug">
                        Receipt invalid. Will not credit account balance.
                      </p>
                      <select 
                        className="w-full text-xs border-red-200 dark:border-red-800 bg-white dark:bg-red-950/20 rounded mb-3 focus:ring-red-500 focus:border-red-500 py-1.5 px-2 text-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        disabled={isRejecting}
                      >
                        <option value="" disabled>Select Reason...</option>
                        <option value="illegible">Illegible Image</option>
                        <option value="duplicate">Duplicate</option>
                        <option value="incorrect">Incorrect Amount</option>
                      </select>
                      <button 
                        className={`w-full py-2 border text-xs rounded transition-colors uppercase tracking-wide flex items-center justify-center gap-2 ${
                          isRejecting
                            ? 'bg-red-100 dark:bg-red-950/50 border-red-300 dark:border-red-800 text-red-500 cursor-not-allowed'
                            : rejectReason
                            ? 'bg-white dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40'
                            : 'bg-white dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-400 dark:text-red-500 cursor-not-allowed opacity-50'
                        }`}
                        style={{ fontWeight: 700 }}
                        onClick={handleReject}
                        disabled={isRejecting || !rejectReason}
                      >
                        {isRejecting ? (
                          <>
                            <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
                            Rejecting...
                          </>
                        ) : (
                          'Reject'
                        )}
                      </button>
                    </div>
                    
                    {/* Approve */}
                    <div className="relative p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 shadow-sm hover:shadow-lg hover:border-emerald-300 dark:hover:border-emerald-700 transition-all group md:-mt-1 md:mb-1 transform md:scale-[1.02]">
                      <div className="absolute top-0 right-0 p-2 opacity-5 pointer-events-none">
                        <span className="material-symbols-outlined text-[80px]">verified</span>
                      </div>
                      <div className="flex justify-between items-start mb-3 relative z-10">
                        <h4 className="text-emerald-900 dark:text-emerald-100 text-sm" style={{ fontWeight: 700 }}>Approve</h4>
                        <span className="material-symbols-outlined text-emerald-600 text-[20px]">check_circle</span>
                      </div>
                      <p className="text-[11px] text-emerald-800/70 dark:text-emerald-300/70 mb-4 min-h-[32px] leading-snug relative z-10">
                        Verified &amp; allocated. Immediately credits balance.
                      </p>
                      <div className="h-[34px] mb-3"></div>
                      <button 
                        className={`w-full py-2 text-white shadow-md shadow-emerald-200 dark:shadow-none text-xs rounded transition-all active:scale-[0.98] relative z-10 uppercase tracking-wide flex items-center justify-center gap-2 ${
                          isApproving || remainingAmount !== 0
                            ? 'bg-emerald-400 cursor-not-allowed'
                            : 'bg-emerald-600 hover:bg-emerald-700'
                        }`}
                        style={{ fontWeight: 700 }}
                        onClick={handleApprove}
                        disabled={isApproving || remainingAmount !== 0}
                      >
                        {isApproving ? (
                          <>
                            <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
                            Approving...
                          </>
                        ) : (
                          'Approve &amp; Credit'
                        )}
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </div>
        </div>
    </>
  );
}