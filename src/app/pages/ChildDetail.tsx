import React, { useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { AddServiceModal } from '../components/child-detail/AddServiceModal';
import { EditChildModal } from '../components/child-detail/EditChildModal';
import { ContactParentModal } from '../components/child-detail/ContactParentModal';
import { ReceiptHistory } from '../components/child-detail/ReceiptHistory';
import { UsageHistory } from '../components/child-detail/UsageHistory';
import { EditPhotoModal } from '../components/child-detail/EditPhotoModal';

export function ChildDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const childData = location.state?.child;
  const [activeTab, setActiveTab] = useState('balances');
  const [isAddServiceModalOpen, setIsAddServiceModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isEditPhotoModalOpen, setIsEditPhotoModalOpen] = useState(false);
  
  // Default child data if none provided
  const [child, setChild] = useState(childData || {
    name: 'Liam James',
    id: '#ST-2023-001',
    grade: 'Grade 2',
    age: '8 Years Old',
    status: 'active',
    photo: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDjNwwFnMf7FOLuYvcnB5ZKKbc5DNzVfOc05gv0RkreF6EwwprvaNB10EI-qYYfuwP7qzQU9rSNkmXI-unVq_0QXA1gvTXwzGrWSY8o9diumrfc4UNLAt-SjbA_JU1KlGrmZwQr1snsmj2IbUoUxqTueOANfBia1bplnP27h2ncqsapXpScYf_aN8YTaBJ_PQ3fy-Uwn6InBkPYjWst-C9OHwlb4VNcmVkuZb5MHHpHlXlej7yMkhabCChWJummTFCdRjtAklZGrgs'
  });

  const [services, setServices] = useState([
    {
      name: 'Morning Care',
      icon: 'sunny',
      color: 'blue',
      days: '12 Days',
      status: 'ok',
      daysNum: 12
    },
    {
      name: 'Lunch Service',
      icon: 'restaurant',
      color: 'orange',
      days: '2 Days',
      status: 'low',
      daysNum: 2
    },
    {
      name: 'After School',
      icon: 'menu_book',
      color: 'purple',
      days: '-3 Days',
      status: 'blocked',
      daysNum: -3
    },
    {
      name: 'Bus Service',
      icon: 'directions_bus',
      color: 'teal',
      days: '20 Days',
      status: 'ok',
      daysNum: 20
    }
  ]);

  const getColorClasses = (color: string) => {
    const colors = {
      blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600',
      orange: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600',
      purple: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600',
      teal: 'bg-teal-100 dark:bg-teal-900/30 text-teal-600'
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ok':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border border-green-200 dark:border-green-900" style={{ fontWeight: 500 }}>
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5"></span>
            OK
          </span>
        );
      case 'low':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border border-orange-200 dark:border-orange-900" style={{ fontWeight: 500 }}>
            <span className="w-1.5 h-1.5 rounded-full bg-orange-500 mr-1.5"></span>
            Low
          </span>
        );
      case 'blocked':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border border-red-200 dark:border-red-900" style={{ fontWeight: 500 }}>
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 mr-1.5"></span>
            Blocked
          </span>
        );
      default:
        return null;
    }
  };

  const handleAddService = (newService: any) => {
    setServices(prev => [...prev, newService]);
  };

  const handleEditChild = (updatedData: any) => {
    setChild(prev => ({ ...prev, ...updatedData }));
  };

  const handleContactParent = (message: string) => {
    // In a real app, this would send the message via email/SMS
    alert(`Message sent to parents:\n\n${message}`);
  };

  const handleEditPhoto = (newPhoto: string) => {
    setChild(prev => ({ ...prev, photo: newPhoto }));
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative bg-slate-50 dark:bg-black/20">
        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-6 lg:p-8">
          <div className="max-w-6xl mx-auto flex flex-col gap-6">
            {/* Hero Section */}
            <div className="flex flex-col md:flex-row gap-6 md:items-center bg-white dark:bg-[#1a2632] p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="relative group cursor-pointer" onClick={() => setIsEditPhotoModalOpen(true)}>
                {child.profileImage ? (
                  <img 
                    src={child.profileImage} 
                    alt={child.name}
                    className="h-20 w-20 rounded-full object-cover border-4 border-slate-50 dark:border-slate-700 ring-2 ring-slate-200 dark:ring-slate-600"
                  />
                ) : child.photo ? (
                  <div 
                    className="h-20 w-20 rounded-full bg-slate-200 bg-cover bg-center border-4 border-slate-50 dark:border-slate-700"
                    style={{ backgroundImage: `url('${child.photo}')` }}
                  ></div>
                ) : (
                  <div className="h-20 w-20 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-2xl border-4 border-slate-50 dark:border-slate-700 font-bold">
                    {child.name?.split(' ').map((n: string) => n[0]).join('').toUpperCase().substring(0, 2)}
                  </div>
                )}
                
                {/* Edit Icon Overlay */}
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="bg-white dark:bg-slate-800 rounded-full p-2 shadow-lg">
                    <span className="material-symbols-outlined text-[18px] text-[#137fec]">edit</span>
                  </div>
                </div>
              </div>
              
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <h2 className="text-2xl text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                    {child.name}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-xs uppercase tracking-wide" style={{ fontWeight: 700 }}>
                    Active
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">fingerprint</span> ID: {child.id}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">school</span> {child.grade}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">cake</span> {child.age}
                  </span>
                </div>
              </div>
              
              <div className="flex gap-3 mt-4 md:mt-0">
                <button 
                  onClick={() => setIsEditModalOpen(true)}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors" 
                  style={{ fontWeight: 500 }}
                >
                  <span className="material-symbols-outlined text-[18px]">edit</span>
                  Edit
                </button>
                <button 
                  onClick={() => setIsContactModalOpen(true)}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-[#137fec] border border-transparent rounded-lg hover:bg-blue-600 transition-colors shadow-sm" 
                  style={{ fontWeight: 500 }}
                >
                  <span className="material-symbols-outlined text-[18px]">mail</span>
                  Contact Parent
                </button>
              </div>
            </div>
            
            {/* Tabs */}
            <div className="border-b border-slate-200 dark:border-slate-700">
              <nav aria-label="Tabs" className="-mb-px flex space-x-8">
                <button
                  onClick={() => setActiveTab('balances')}
                  className={`whitespace-nowrap py-4 px-1 border-b-2 text-sm flex items-center gap-2 ${
                    activeTab === 'balances'
                      ? 'border-[#137fec] text-[#137fec]'
                      : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                  } transition-colors`}
                  style={{ fontWeight: 500 }}
                >
                  <span className="material-symbols-outlined text-[18px]">account_balance</span>
                  Balances by Service
                </button>
                
                <button
                  onClick={() => setActiveTab('receipts')}
                  className={`whitespace-nowrap py-4 px-1 border-b-2 text-sm flex items-center gap-2 ${
                    activeTab === 'receipts'
                      ? 'border-[#137fec] text-[#137fec]'
                      : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                  } transition-colors`}
                  style={{ fontWeight: 500 }}
                >
                  <span className="material-symbols-outlined text-[18px]">receipt_long</span>
                  Receipt History
                </button>
                
                <button
                  onClick={() => setActiveTab('usage')}
                  className={`whitespace-nowrap py-4 px-1 border-b-2 text-sm flex items-center gap-2 ${
                    activeTab === 'usage'
                      ? 'border-[#137fec] text-[#137fec]'
                      : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                  } transition-colors`}
                  style={{ fontWeight: 500 }}
                >
                  <span className="material-symbols-outlined text-[18px]">history</span>
                  Usage History
                </button>
              </nav>
            </div>
            
            {/* Content Grid */}
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Left Column - Tab Content */}
              <div className="lg:col-span-2 flex flex-col gap-6">
                {activeTab === 'balances' && (
                  <div className="bg-white dark:bg-[#1a2632] rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/50">
                      <h3 className="text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>Service Balances</h3>
                    </div>
                    
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800" style={{ fontWeight: 600 }}>
                          <tr>
                            <th className="px-6 py-3">Service Name</th>
                            <th className="px-6 py-3">Days Remaining</th>
                            <th className="px-6 py-3">Status</th>
                          </tr>
                        </thead>
                        
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                          {services.map((service, index) => {
                            // Determine status based on days remaining
                            let calculatedStatus = 'ok';
                            if (service.daysNum <= 0) {
                              calculatedStatus = 'blocked';
                            } else if (service.daysNum <= 5) {
                              calculatedStatus = 'low';
                            }
                            
                            return (
                              <tr key={index} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                                <td className="px-6 py-4 text-slate-900 dark:text-white" style={{ fontWeight: 500 }}>
                                  <div className="flex items-center gap-2">
                                    <div className={`w-8 h-8 rounded-lg ${getColorClasses(service.color)} flex items-center justify-center`}>
                                      <span className="material-symbols-outlined text-[18px]">{service.icon}</span>
                                    </div>
                                    {service.name}
                                  </div>
                                </td>
                                <td className={`px-6 py-4 font-mono ${service.daysNum <= 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-600 dark:text-slate-400'}`} style={{ fontWeight: service.daysNum <= 0 ? 700 : 400 }}>
                                  {service.days}
                                </td>
                                <td className="px-6 py-4">
                                  {getStatusBadge(calculatedStatus)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
                
                {activeTab === 'receipts' && (
                  <ReceiptHistory childName={child.name} />
                )}
                
                {activeTab === 'usage' && (
                  <UsageHistory childName={child.name} />
                )}
              </div>
              
              {/* Right Sidebar */}
              <div className="lg:col-span-1 space-y-6">
                {/* Parent/Guardian Info */}
                <div className="bg-white dark:bg-[#1a2632] rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm text-slate-900 dark:text-white uppercase tracking-wider" style={{ fontWeight: 700 }}>
                      Parent / Guardian
                    </h3>
                    <span className="material-symbols-outlined text-slate-400 text-[20px]">group</span>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex gap-3 items-start">
                      <div className="h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-500">
                        <span className="material-symbols-outlined text-[18px]">person</span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-slate-800 dark:text-slate-200" style={{ fontWeight: 600 }}>
                          Sarah James (Mother)
                        </p>
                        <div className="mt-1 flex flex-col gap-1 text-xs text-slate-500">
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[14px]">call</span>
                            +1 (555) 123-4567
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[14px]">mail</span>
                            sarah.j@example.com
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="border-t border-slate-100 dark:border-slate-700"></div>
                    
                    <div className="flex gap-3 items-start">
                      <div className="h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-500">
                        <span className="material-symbols-outlined text-[18px]">person</span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-slate-800 dark:text-slate-200" style={{ fontWeight: 600 }}>
                          Michael James (Father)
                        </p>
                        <div className="mt-1 flex flex-col gap-1 text-xs text-slate-500">
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[14px]">call</span>
                            +1 (555) 987-6543
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[14px]">mail</span>
                            m.james@example.com
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Emergency Contact */}
                <div className="bg-white dark:bg-[#1a2632] rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm text-slate-900 dark:text-white uppercase tracking-wider" style={{ fontWeight: 700 }}>
                      Emergency Contact
                    </h3>
                    <span className="material-symbols-outlined text-red-400 text-[20px]">medical_services</span>
                  </div>
                  
                  <div className="flex gap-3 items-start">
                    <div className="h-8 w-8 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center text-red-500">
                      <span className="material-symbols-outlined text-[18px]">emergency</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-slate-800 dark:text-slate-200" style={{ fontWeight: 600 }}>
                        Mary Jenkins (Grandmother)
                      </p>
                      <div className="mt-1 flex flex-col gap-1 text-xs text-slate-500">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[14px]">call</span>
                          +1 (555) 555-0199
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Important Note */}
                <div className="bg-blue-50 dark:bg-blue-900/10 rounded-lg border border-blue-100 dark:border-blue-800 p-4">
                  <h4 className="text-sm text-blue-800 dark:text-blue-300 mb-2 flex items-center gap-2" style={{ fontWeight: 700 }}>
                    <span className="material-symbols-outlined text-[18px]">info</span> Important Note
                  </h4>
                  <p className="text-xs text-blue-700 dark:text-blue-400 leading-relaxed">
                    Allergic to peanuts. Requires EpiPen to be available at all times. Please check expiration date monthly.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      
      {/* Modals */}
      <AddServiceModal 
        isOpen={isAddServiceModalOpen}
        onClose={() => setIsAddServiceModalOpen(false)}
        onAdd={handleAddService}
      />
      
      <EditChildModal 
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleEditChild}
        childData={child}
      />
      
      <ContactParentModal 
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        onSend={handleContactParent}
      />
      
      <EditPhotoModal 
        isOpen={isEditPhotoModalOpen}
        onClose={() => setIsEditPhotoModalOpen(false)}
        onSave={handleEditPhoto}
        currentImage={child.photo}
      />
    </div>
  );
}