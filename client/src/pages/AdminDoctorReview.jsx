import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  Building2,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Search,
  Filter,
  FileText,
  History,
  Info,
  RefreshCw,
} from 'lucide-react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import PageHeader from '../components/common/PageHeader';
import { adminService } from '../services/adminService';

export const AdminDoctorReview = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  // Rejection modal state
  const [rejectModal, setRejectModal] = useState({
    isOpen: false,
    doctor: null,
    reason: '',
  });

  // Audit history modal state
  const [auditLogs, setAuditLogs] = useState([]);
  const [showAuditLogs, setShowAuditLogs] = useState(false);
  const [loadingAudit, setLoadingAudit] = useState(false);

  const loadDoctors = async (status = selectedStatus) => {
    setLoading(true);
    try {
      const filter = status === 'all' ? '' : status;
      const res = await adminService.getDoctors(filter);
      if (res?.success && res.data) {
        setDoctors(res.data);
      } else {
        // Fallback for demo
        setDoctors([
          {
            _id: 'doc_demo_1',
            fullName: 'Dr. Amit Deshmukh',
            email: 'amit.deshmukh@lifelink.demo',
            mobileNumber: '+91 98230 11223',
            medicalRegistrationNumber: 'MCI-2018-884920',
            stateMedicalCouncil: 'Maharashtra Medical Council',
            specialization: 'Emergency Medicine',
            hospitalName: 'Ruby Hall Clinic, Pune',
            doctorVerificationStatus: 'pending',
            createdAt: new Date().toISOString(),
          },
          {
            _id: 'doc_demo_2',
            fullName: 'Dr. Priya Nair',
            email: 'priya.nair@lifelink.demo',
            mobileNumber: '+91 98330 44556',
            medicalRegistrationNumber: 'KMC-2016-129048',
            stateMedicalCouncil: 'Karnataka Medical Council',
            specialization: 'Trauma & Critical Care',
            hospitalName: 'Manipal Hospital, Bangalore',
            doctorVerificationStatus: 'approved',
            createdAt: new Date(Date.now() - 86400000).toISOString(),
          },
        ]);
      }
    } catch (err) {
      console.warn('Failed to load doctors, using demo state:', err.message);
      setDoctors([
        {
          _id: 'doc_demo_1',
          fullName: 'Dr. Amit Deshmukh',
          email: 'amit.deshmukh@lifelink.demo',
          mobileNumber: '+91 98230 11223',
          medicalRegistrationNumber: 'MCI-2018-884920',
          stateMedicalCouncil: 'Maharashtra Medical Council',
          specialization: 'Emergency Medicine',
          hospitalName: 'Ruby Hall Clinic, Pune',
          doctorVerificationStatus: 'pending',
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoctors(selectedStatus);
  }, [selectedStatus]);

  const handleApprove = async (doctor) => {
    setActionLoading(true);
    setStatusMessage({ type: '', text: '' });
    try {
      const reason = `Approved by hospital admin after verification with ${doctor.stateMedicalCouncil || 'State Medical Council'} records (Demo Mode).`;
      await adminService.verifyDoctor(doctor._id, 'approved', reason);
      setStatusMessage({
        type: 'success',
        text: `Dr. ${doctor.fullName}'s credentials have been approved. Full clinical scanning access is now active.`,
      });
      loadDoctors();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'Failed to approve doctor credentials.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenRejectModal = (doctor) => {
    setRejectModal({
      isOpen: true,
      doctor,
      reason: 'Registration number could not be matched against State Medical Council practitioner records.',
    });
  };

  const handleConfirmReject = async () => {
    if (!rejectModal.doctor) return;
    setActionLoading(true);
    setStatusMessage({ type: '', text: '' });
    try {
      await adminService.verifyDoctor(
        rejectModal.doctor._id,
        'rejected',
        rejectModal.reason
      );
      setStatusMessage({
        type: 'success',
        text: `Dr. ${rejectModal.doctor.fullName}'s application has been marked as rejected with reason recorded.`,
      });
      setRejectModal({ isOpen: false, doctor: null, reason: '' });
      loadDoctors();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'Failed to reject doctor application.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleViewAuditLogs = async () => {
    setShowAuditLogs(true);
    setLoadingAudit(true);
    try {
      const res = await adminService.getAuditLogs(30);
      if (res?.success && res.data) {
        setAuditLogs(res.data);
      }
    } catch (err) {
      console.warn('Failed to load audit logs:', err.message);
    } finally {
      setLoadingAudit(false);
    }
  };

  const filteredDoctors = doctors.filter((doc) => {
    const matchesStatus =
      selectedStatus === 'all' || doc.doctorVerificationStatus === selectedStatus;
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      !query ||
      doc.fullName?.toLowerCase().includes(query) ||
      doc.medicalRegistrationNumber?.toLowerCase().includes(query) ||
      doc.stateMedicalCouncil?.toLowerCase().includes(query) ||
      doc.hospitalName?.toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-20 px-2 sm:px-4">
      <PageHeader
        title="Doctor Credential Verification"
        subtitle="Hospital Administrator Review & RBAC Authorization Portal"
        backTo="/doctor-dashboard"
      />

      {/* 1. Mandatory Demo Notice (Doctor Verification Requirement 6) */}
      <Card className="p-4 border border-blue-200 bg-blue-50/80 flex items-start gap-3">
        <Info className="w-5 h-5 text-lifelink-600 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <h4 className="font-bold text-blue-950">
            Manual / Demo Credential Review Interface
          </h4>
          <p className="text-blue-900 leading-relaxed">
            In this demonstration, doctors must submit their Medical Registration Number and State Medical Council. Accounts are <strong>not automatically verified</strong> upon registration. An authorized administrator must review and approve or reject applications before complete patient records can be unlocked.
          </p>
        </div>
      </Card>

      {/* Status Alert */}
      {statusMessage.text && (
        <Card
          className={`p-3.5 border ${
            statusMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50/90 text-emerald-900'
              : 'border-rose-200 bg-rose-50/90 text-rose-900'
          } flex items-start gap-2.5`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div className="text-xs">
            <p className="font-bold">{statusMessage.type === 'success' ? 'Success' : 'Error'}</p>
            <p className="mt-0.5">{statusMessage.text}</p>
          </div>
        </Card>
      )}

      {/* 2. Filter & Search Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-200/80 rounded-2xl text-xs font-bold overflow-x-auto">
          {['all', 'pending', 'approved', 'rejected'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setSelectedStatus(st)}
              className={`px-3 py-1.5 rounded-xl capitalize transition-all whitespace-nowrap ${
                selectedStatus === st
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st === 'all' ? 'All Doctors' : st}
            </button>
          ))}
        </div>

        {/* Global Audit Log Trigger & Refresh */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={History}
            onClick={handleViewAuditLogs}
          >
            System Audit Trail
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={RefreshCw}
            onClick={() => loadDoctors()}
            disabled={loading}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div>
        <Input
          placeholder="Search by Doctor Name, Reg Number, State Council, or Hospital..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          icon={Search}
          className="w-full"
        />
      </div>

      {/* 3. Doctors List */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-lifelink-600 animate-spin" />
          <p className="text-xs text-slate-500">Loading doctor credential applications...</p>
        </div>
      ) : filteredDoctors.length === 0 ? (
        <Card className="p-12 text-center border border-slate-200 space-y-2">
          <UserCheck className="w-10 h-10 text-slate-400 mx-auto" />
          <h4 className="text-sm font-bold text-slate-700">No Doctor Applications Found</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery
              ? 'No doctors matched your search filters.'
              : `There are currently no doctor applications under "${selectedStatus}" status.`}
          </p>
        </Card>
      ) : (
        <div className="space-y-3.5">
          {filteredDoctors.map((doctor) => {
            const isPending = doctor.doctorVerificationStatus === 'pending';
            const isApproved = doctor.doctorVerificationStatus === 'approved';
            const isRejected = doctor.doctorVerificationStatus === 'rejected';

            return (
              <Card
                key={doctor._id}
                className="p-4 sm:p-5 border border-slate-200 shadow-sm space-y-4 hover:border-slate-300 transition-colors"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-extrabold text-slate-900">
                        {doctor.fullName}
                      </h3>
                      <Badge
                        variant={
                          isApproved ? 'green' : isRejected ? 'red' : 'amber'
                        }
                        size="sm"
                      >
                        {isApproved
                          ? 'Verified Approved'
                          : isRejected
                          ? 'Rejected'
                          : 'Pending Admin Review'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {doctor.specialization || 'Emergency Medicine'} • {doctor.hospitalName || 'Hospital Center'}
                    </p>
                  </div>

                  <span className="text-[11px] text-slate-400 font-mono">
                    Submitted: {new Date(doctor.createdAt || Date.now()).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Medical Registration Number
                    </p>
                    <p className="font-mono font-bold text-slate-900 text-sm">
                      {doctor.medicalRegistrationNumber || 'MCI-PENDING-SUBMISSION'}
                    </p>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      State Medical Council
                    </p>
                    <p className="font-bold text-slate-900 text-sm">
                      {doctor.stateMedicalCouncil || 'Maharashtra Medical Council'}
                    </p>
                  </div>

                  <div className="text-slate-600">
                    <span className="font-bold text-slate-700">Email: </span>
                    {doctor.email}
                  </div>

                  <div className="text-slate-600">
                    <span className="font-bold text-slate-700">Mobile: </span>
                    {doctor.mobileNumber}
                  </div>
                </div>

                {/* Rejection Note Display */}
                {isRejected && doctor.verificationRejectionReason && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 space-y-0.5">
                    <p className="font-bold flex items-center gap-1.5">
                      <XCircle className="w-3.5 h-3.5 text-rose-600" />
                      Rejection Reason:
                    </p>
                    <p className="text-rose-800">{doctor.verificationRejectionReason}</p>
                  </div>
                )}

                {/* Verification Actions */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  {isPending && (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        icon={CheckCircle2}
                        disabled={actionLoading}
                        onClick={() => handleApprove(doctor)}
                        className="bg-emerald-600 hover:bg-emerald-700"
                      >
                        Approve Credentials
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        icon={XCircle}
                        disabled={actionLoading}
                        onClick={() => handleOpenRejectModal(doctor)}
                      >
                        Reject Application
                      </Button>
                    </>
                  )}

                  {isRejected && (
                    <Button
                      variant="primary"
                      size="sm"
                      icon={CheckCircle2}
                      disabled={actionLoading}
                      onClick={() => handleApprove(doctor)}
                      className="bg-emerald-600 hover:bg-emerald-700"
                    >
                      Re-Approve Doctor
                    </Button>
                  )}

                  {isApproved && (
                    <Button
                      variant="danger"
                      size="sm"
                      icon={XCircle}
                      disabled={actionLoading}
                      onClick={() => handleOpenRejectModal(doctor)}
                    >
                      Revoke Doctor Approval
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* 4. Rejection Modal */}
      {rejectModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-5 space-y-4 bg-white border border-slate-200 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6 text-rose-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Reject Doctor Application
                </h3>
                <p className="text-xs text-slate-500">
                  {rejectModal.doctor?.fullName} ({rejectModal.doctor?.medicalRegistrationNumber})
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600">
              Please enter the audit justification for rejecting this medical practitioner's credential application:
            </p>

            <div>
              <textarea
                rows={3}
                value={rejectModal.reason}
                onChange={(e) =>
                  setRejectModal({ ...rejectModal, reason: e.target.value })
                }
                placeholder="e.g. Registration number could not be matched against State Medical Council records."
                className="w-full rounded-xl border border-slate-300 p-3 text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRejectModal({ isOpen: false, doctor: null, reason: '' })}
                disabled={actionLoading}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleConfirmReject}
                disabled={actionLoading || !rejectModal.reason.trim()}
                icon={actionLoading ? Loader2 : XCircle}
              >
                {actionLoading ? 'Rejecting...' : 'Confirm Rejection'}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* 5. System Audit Trail Modal */}
      {showAuditLogs && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <Card className="max-w-2xl w-full max-h-[85vh] p-5 space-y-4 bg-white border border-slate-200 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <History className="w-5 h-5 text-lifelink-600" />
                <h3 className="text-base font-bold text-slate-900">
                  System Audit Trail & Access History
                </h3>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAuditLogs(false)}
              >
                Close
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 divide-y divide-slate-100">
              {loadingAudit ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-2">
                  <Loader2 className="w-6 h-6 text-lifelink-600 animate-spin" />
                  <p className="text-xs text-slate-400">Loading audit records...</p>
                </div>
              ) : auditLogs.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">
                  No access audit events recorded yet.
                </p>
              ) : (
                auditLogs.map((log, index) => (
                  <div key={log._id || index} className="pt-2.5 first:pt-0 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{log.actorName}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono capitalize">
                          {log.actorRole}
                        </span>
                      </div>
                      <Badge
                        variant={
                          log.outcome === 'GRANTED'
                            ? 'green'
                            : log.outcome === 'LIMITED_GRANTED'
                            ? 'blue'
                            : 'red'
                        }
                        size="sm"
                      >
                        {log.outcome}
                      </Badge>
                    </div>

                    <p className="text-slate-600">
                      <span className="font-semibold">Action: </span>
                      <span className="font-mono text-[11px] text-slate-700">{log.action}</span>
                      {log.patientName && ` • Patient: ${log.patientName}`}
                    </p>

                    {log.reason && (
                      <p className="text-[11px] text-slate-500 italic">
                        Reason: {log.reason}
                      </p>
                    )}

                    <p className="text-[10px] text-slate-400 font-mono">
                      {new Date(log.timestamp || log.createdAt).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default AdminDoctorReview;
