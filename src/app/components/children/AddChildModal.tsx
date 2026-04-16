import React, { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import apiClient from '../../utils/api';
import Swal from 'sweetalert2';

interface AddChildModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: () => void; // Changed to callback function that triggers refresh
}

interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function AddChildModal({ isOpen, onClose, onAdd }: AddChildModalProps) {
  
  // Image crop state
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<CropArea | null>(null);
  const [croppedImage, setCroppedImage] = useState<string | null>(null);

  // Form fields
  const [formData, setFormData] = useState({
    name: '',
    grade: '',
    age: '',
    date_of_birth: '',
    guardianName: '',
    guardianPhone: '',
    guardianEmail: '',
    emergencyName: '',
    emergencyPhone: '',
    emergencyRelation: '',
    importantNote: ''
  });

  // Loading and error states
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const onCropComplete = useCallback((croppedArea: any, croppedAreaPixels: CropArea) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const imageDataUrl = await readFile(file);
      setImageSrc(imageDataUrl);
      setCroppedImage(null);
    }
  };

  const readFile = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.addEventListener('load', () => resolve(reader.result as string), false);
      reader.readAsDataURL(file);
    });
  };

  const createImage = (url: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const image = new Image();
      image.addEventListener('load', () => resolve(image));
      image.addEventListener('error', (error) => reject(error));
      image.src = url;
    });

  const getCroppedImg = async (
    imageSrc: string,
    pixelCrop: CropArea
  ): Promise<string> => {
    const image = await createImage(imageSrc);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('No 2d context');
    }

    // Set canvas size to match the cropped area
    canvas.width = pixelCrop.width;
    canvas.height = pixelCrop.height;

    // Draw the cropped image
    ctx.drawImage(
      image,
      pixelCrop.x,
      pixelCrop.y,
      pixelCrop.width,
      pixelCrop.height,
      0,
      0,
      pixelCrop.width,
      pixelCrop.height
    );

    // Convert to base64
    return canvas.toDataURL('image/jpeg');
  };

  const handleApplyCrop = async () => {
    if (imageSrc && croppedAreaPixels) {
      try {
        const croppedImageUrl = await getCroppedImg(imageSrc, croppedAreaPixels);
        setCroppedImage(croppedImageUrl);
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    // Basic validation
    if (!formData.name || !formData.guardianName || !formData.emergencyName || !formData.emergencyPhone || !formData.emergencyRelation) {
      Swal.fire({
        icon: 'warning',
        title: 'Missing Required Fields',
        text: 'Please fill in all required fields (Child Name, Guardian Name, Emergency Contact Name, Emergency Contact Phone, and Emergency Contact Relation).',
        confirmButtonText: 'OK',
        confirmButtonColor: '#f59e0b'
      });
      return;
    }

    // Validate age is a number if provided
    if (formData.age && isNaN(Number(formData.age))) {
      Swal.fire({
        icon: 'error',
        title: 'Invalid Age',
        text: 'Age must be a valid number.',
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
      return;
    }

    setIsLoading(true);

    try {
      // Check if token exists (apiClient will handle adding it automatically)
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      // Convert base64 cropped image to File/Blob if available
      let profileImageFile: File | null = null;
      if (croppedImage) {
        try {
          // Convert base64 data URL to blob
          const base64Data = croppedImage.split(',')[1] || croppedImage;
          const byteCharacters = atob(base64Data);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray], { type: 'image/jpeg' });
          
          // Create a File from the blob
          // Generate a filename with timestamp
          const timestamp = Date.now();
          const filename = `profile_${timestamp}.jpg`;
          profileImageFile = new File([blob], filename, { type: 'image/jpeg' });
        } catch (imgErr) {
          console.error('Error converting cropped image to file:', imgErr);
          // Continue without image if conversion fails
        }
      }

      // Use FormData for file upload (multipart/form-data)
      const formDataToSend = new FormData();
      
      // Add text fields
      formDataToSend.append('name', formData.name.trim());
      formDataToSend.append('grade', formData.grade.trim() || '');
      formDataToSend.append('age', String(formData.age ? Number(formData.age) : 0));
      formDataToSend.append('date_of_birth', formData.date_of_birth || '');
      formDataToSend.append('important_note', formData.importantNote.trim() || '');
      formDataToSend.append('emergency_contact_name', formData.emergencyName.trim());
      formDataToSend.append('emergency_contact_phone', formData.emergencyPhone.trim());
      formDataToSend.append('emergency_contact_relation', formData.emergencyRelation.trim());
      formDataToSend.append('guardian_name', formData.guardianName.trim());
      formDataToSend.append('guardian_phone', formData.guardianPhone.trim() || '');
      formDataToSend.append('guardian_email', formData.guardianEmail.trim() || '');
      
      // Add profile image file if available
      if (profileImageFile) {
        formDataToSend.append('profile_image', profileImageFile);
      }

      // Make API call using apiClient (token is automatically added via interceptor)
      // Endpoint: POST /admin/child/add
      // Use FormData for multipart/form-data upload
      const response = await apiClient.post('/admin/child/add', formDataToSend);

      // Defensive response parsing - check multiple possible success indicators
      const isSuccess = 
        response.data?.success === true ||
        response.data?.message?.toLowerCase().includes('success') ||
        response.status === 200 || response.status === 201;

      if (isSuccess) {
        // Show success alert using SweetAlert2
        Swal.fire({
          icon: 'success',
          title: 'Child Added!',
          text: 'Child has been added successfully.',
          timer: 3000,
          showConfirmButton: false,
          toast: true,
          position: 'top-end'
        });
        
        // Trigger refresh callback to reload children list
        if (onAdd) {
          onAdd();
        }

        // Close modal after a short delay to show success message
        setTimeout(() => {
          handleClose();
        }, 1500);
      } else {
        throw new Error(response.data?.message || 'Failed to add child. Please try again.');
      }
    } catch (err: any) {
      // Handle error response with comprehensive error parsing
      // Note: 401 errors are automatically handled by apiClient interceptor
      
      // Extract error message
      let errorMessage = 'An error occurred while adding the child. Please try again.';
      
      if (err.response?.status === 401) {
        errorMessage = 'Authentication failed. Please log in again.';
        // apiClient interceptor will handle redirect
      } else if (err.response?.status === 422) {
        // Validation errors - show detailed error messages
        const errorData = err.response?.data;
        if (errorData?.message) {
          errorMessage = errorData.message;
        } else if (errorData?.errors && typeof errorData.errors === 'object') {
          // Handle Laravel-style validation errors
          const errorMessages = Object.values(errorData.errors).flat();
          errorMessage = errorMessages.join(', ') || 'Validation failed. Please check your input.';
        } else {
          errorMessage = 'Validation failed. Please check your input and try again.';
        }
      } else if (err.response?.status === 403) {
        errorMessage = 'You do not have permission to add children.';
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
        title: 'Error!',
        text: errorMessage,
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc2626'
      });
      
      // Log error for debugging
      console.error('Error adding child:', err);
      if (err.response?.data) {
        console.error('Server response:', err.response.data);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setImageSrc(null);
    setCroppedImage(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setError(null);
    setSuccess(false);
    setFormData({
      name: '',
      grade: '',
      age: '',
      date_of_birth: '',
      guardianName: '',
      guardianPhone: '',
      guardianEmail: '',
      emergencyName: '',
      emergencyPhone: '',
      emergencyRelation: '',
      importantNote: ''
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1e293b] rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
              Add New Child
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Enter child information and upload profile photo
            </p>
          </div>
          <button
            onClick={handleClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto max-h-[calc(90vh-140px)]">
          <div className="px-6 py-6 space-y-6">
            {/* Profile Photo Upload Section */}
            <div>
              <h4 className="text-sm text-slate-900 dark:text-white mb-4" style={{ fontWeight: 600 }}>
                Profile Photo
              </h4>

              {!imageSrc && !croppedImage && (
                <div className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg p-6">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                      <span className="material-symbols-outlined text-3xl text-slate-400">add_photo_alternate</span>
                    </div>
                    <div className="text-center">
                      <p className="text-sm text-slate-600 dark:text-slate-300 mb-1" style={{ fontWeight: 500 }}>
                        Upload Child Profile Photo
                      </p>
                      <p className="text-xs text-slate-400">
                        PNG, JPG up to 10MB
                      </p>
                    </div>
                    <label className="cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={onFileChange}
                        className="hidden"
                      />
                      <span className="inline-flex items-center gap-2 px-4 py-2 bg-[#137fec] text-white rounded-lg hover:bg-[#0f6dcf] transition-colors text-sm" style={{ fontWeight: 600 }}>
                        <span className="material-symbols-outlined text-[18px]">upload</span>
                        Choose File
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {/* Image Cropper */}
              {imageSrc && !croppedImage && (
                <div className="space-y-4">
                  <div className="relative h-80 bg-slate-100 dark:bg-slate-900 rounded-lg overflow-hidden">
                    <Cropper
                      image={imageSrc}
                      crop={crop}
                      zoom={zoom}
                      aspect={1}
                      cropShape="round"
                      showGrid={false}
                      onCropChange={setCrop}
                      onCropComplete={onCropComplete}
                      onZoomChange={setZoom}
                    />
                  </div>

                  {/* Zoom Control */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm text-slate-600 dark:text-slate-300" style={{ fontWeight: 500 }}>
                        Zoom
                      </label>
                      <span className="text-xs text-slate-400">{Math.round(zoom * 100)}%</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-slate-400 text-[18px]">zoom_out</span>
                      <input
                        type="range"
                        min={1}
                        max={3}
                        step={0.1}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer"
                      />
                      <span className="material-symbols-outlined text-slate-400 text-[18px]">zoom_in</span>
                    </div>
                  </div>

                  {/* Crop Controls */}
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setImageSrc(null);
                        setCrop({ x: 0, y: 0 });
                        setZoom(1);
                      }}
                      className="flex-1 px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors text-sm"
                      style={{ fontWeight: 500 }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyCrop}
                      className="flex-1 px-4 py-2 bg-[#137fec] text-white rounded-lg hover:bg-[#0f6dcf] transition-colors text-sm"
                      style={{ fontWeight: 600 }}
                    >
                      Apply Crop
                    </button>
                  </div>
                </div>
              )}

              {/* Cropped Image Preview */}
              {croppedImage && (
                <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-900 rounded-lg">
                  <div className="relative">
                    <img
                      src={croppedImage}
                      alt="Profile"
                      className="w-20 h-20 rounded-full object-cover border-4 border-white dark:border-slate-700 shadow-md"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setCroppedImage(null);
                      }}
                      className="absolute -top-1 -right-1 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow-md"
                    >
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300" style={{ fontWeight: 500 }}>
                    Profile photo ready
                  </p>
                </div>
              )}
            </div>

            {/* Child Information */}
            <div>
              <h4 className="text-sm text-slate-900 dark:text-white mb-4" style={{ fontWeight: 600 }}>
                Child Information
              </h4>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                    Child Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                    placeholder="Enter child's full name"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                      Grade
                    </label>
                    <input
                      type="text"
                      value={formData.grade}
                      onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                      className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                      placeholder="e.g. Grade 2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                      Age
                    </label>
                    <input
                      type="number"
                      value={formData.age}
                      onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                      className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                      placeholder="Enter child's age"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Guardian Information */}
            <div>
              <h4 className="text-sm text-slate-900 dark:text-white mb-4" style={{ fontWeight: 600 }}>
                Guardian Information
              </h4>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                    Guardian Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.guardianName}
                    onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                    placeholder="Enter guardian's full name"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                    Guardian Phone
                  </label>
                  <input
                    type="tel"
                    value={formData.guardianPhone}
                    onChange={(e) => setFormData({ ...formData, guardianPhone: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                    placeholder="Enter guardian's phone number"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                    Guardian Email
                  </label>
                  <input
                    type="email"
                    value={formData.guardianEmail}
                    onChange={(e) => setFormData({ ...formData, guardianEmail: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                    placeholder="Enter guardian's email address"
                  />
                </div>
              </div>
            </div>

            {/* Emergency Contact Information */}
            <div>
              <h4 className="text-sm text-slate-900 dark:text-white mb-4" style={{ fontWeight: 600 }}>
                Emergency Contact Information
              </h4>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                    Emergency Contact Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.emergencyName}
                    onChange={(e) => setFormData({ ...formData, emergencyName: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                    placeholder="Enter emergency contact's full name"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                    Emergency Contact Phone <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.emergencyPhone}
                    onChange={(e) => setFormData({ ...formData, emergencyPhone: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                    placeholder="Enter emergency contact's phone number"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                    Emergency Contact Relation <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.emergencyRelation}
                    onChange={(e) => setFormData({ ...formData, emergencyRelation: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all"
                    placeholder="e.g. Father, Mother, Uncle, Aunt, etc."
                  />
                </div>
              </div>
            </div>

            {/* Important Note */}
            <div>
              <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
                Important Note
              </label>
              <textarea
                value={formData.importantNote}
                onChange={(e) => setFormData({ ...formData, importantNote: e.target.value })}
                rows={4}
                className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-[#137fec]/20 focus:border-[#137fec] transition-all resize-none"
                placeholder="Enter any important notes about the child (allergies, medical conditions, special requirements, etc.)"
              />
            </div>
          </div>

          {/* Modal Footer */}
          <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-3 bg-slate-50/50 dark:bg-slate-800/20">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
              style={{ fontWeight: 500 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2.5 text-sm text-white bg-[#137fec] rounded-lg hover:bg-[#0f6bd0] disabled:bg-slate-400 disabled:cursor-not-allowed transition-all shadow-md shadow-[#137fec]/20 flex items-center gap-2"
              style={{ fontWeight: 500 }}
            >
              {isLoading ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-[18px]">sync</span>
                  <span>Adding Child...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">person_add</span>
                  <span>Add Child</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
