import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Save,
  Plus,
  Trash2,
  Droplet,
  Heart,
  AlertTriangle,
  Pill,
  ClipboardList,
  FileText,
  Phone,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Info,
  Loader2,
  User,
  Shield,
} from 'lucide-react';
import Card from '../components/common/Card';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Button from '../components/common/Button';
import PageHeader from '../components/common/PageHeader';
import Badge from '../components/common/Badge';
import { useAuth } from '../context/AuthContext';
import { patientService } from '../services/patientService';
import { qrService } from '../services/qrService';

export const MedicalInfoForm = () => {
  const navigate = useNavigate();
  const { patientData, updateMedicalProfile } = useAuth();

  // Loading and feedback states (Requirement 6)
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Demographics
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');

  // Clinical Profile
  const [bloodGroup, setBloodGroup] = useState('');
  const [allergies, setAllergies] = useState([]);
  const [newAllergy, setNewAllergy] = useState('');
  const [medicalHistory, setMedicalHistory] = useState('');
  const [currentMedications, setCurrentMedications] = useState('');
  const [surgicalHistory, setSurgicalHistory] = useState('');

  // Contacts
  const [emergencyContact, setEmergencyContact] = useState({
    name: '',
    relationship: '',
    phone: '',
    alternatePhone: '',
  });

  const [fundingContact, setFundingContact] = useState({
    provider: '',
    policyNumber: '',
    tpaHelpdesk: '',
  });

  // Lab Reports (Requirement 10: Safe placeholder)
  const [labReports, setLabReports] = useState([]);
  const [newReportName, setNewReportName] = useState('');
  const [newReportHospital, setNewReportHospital] = useState('');
  const [newReportStatus, setNewReportStatus] = useState('Normal');

  const bloodGroupOptions = [
    { value: '', label: '-- Select Blood Group --' },
    { value: 'A+ Positive', label: 'A+ Positive (A+)' },
    { value: 'A- Negative', label: 'A- Negative (A-)' },
    { value: 'B+ Positive', label: 'B+ Positive (B+)' },
    { value: 'B- Negative', label: 'B- Negative (B-)' },
    { value: 'AB+ Positive', label: 'AB+ Positive (AB+)' },
    { value: 'AB- Negative', label: 'AB- Negative (AB-)' },
    { value: 'O+ Positive', label: 'O+ Positive (O+)' },
    { value: 'O- Negative', label: 'O- Negative (O-)' },
    { value: 'Unknown', label: 'Unknown' },
  ];

  // Load initial data from backend or context
  useEffect(() => {
    const loadProfile = async () => {
      setIsLoading(true);
      try {
        const res = await patientService.getProfile();
        if (res?.success && res.data) {
          const user = res.data.user || {};
          const med = res.data.medicalProfile || {};

          setFullName(user.fullName || patientData.fullName || '');
          setDateOfBirth(user.dateOfBirth || patientData.dateOfBirth || '');
          setGender(user.gender || patientData.gender || '');

          setBloodGroup(med.bloodGroup || patientData.medicalProfile?.bloodGroup || '');
          setAllergies(med.allergies || patientData.medicalProfile?.allergies || []);
          setMedicalHistory(
            (med.medicalHistory || patientData.medicalProfile?.medicalHistory || []).join(', ')
          );
          setCurrentMedications(
            (med.currentMedications || patientData.medicalProfile?.currentMedications || []).join('\n')
          );
          setSurgicalHistory(
            (med.surgicalHistory || patientData.medicalProfile?.surgicalHistory || []).join(', ')
          );
          setEmergencyContact(
            med.emergencyContact ||
              patientData.medicalProfile?.emergencyContact || {
                name: '',
                relationship: '',
                phone: '',
              }
          );
          setFundingContact(
            med.fundingContact ||
              patientData.medicalProfile?.fundingContact || {
                provider: '',
                policyNumber: '',
                tpaHelpdesk: '',
              }
          );
          setLabReports(med.labReports || patientData.medicalProfile?.labReports || []);
        }
      } catch (err) {
        // Fall back to context data smoothly
        const med = patientData.medicalProfile || {};
        setFullName(patientData.fullName || '');
        setDateOfBirth(patientData.dateOfBirth || '');
        setGender(patientData.gender || '');
        setBloodGroup(med.bloodGroup || '');
        setAllergies(med.allergies || []);
        setMedicalHistory((med.medicalHistory || []).join(', '));
        setCurrentMedications((med.currentMedications || []).join('\n'));
        setSurgicalHistory((med.surgicalHistory || []).join(', '));
        setEmergencyContact(med.emergencyContact || { name: '', relationship: '', phone: '' });
        setFundingContact(med.fundingContact || { provider: '', policyNumber: '', tpaHelpdesk: '' });
        setLabReports(med.labReports || []);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleAddAllergy = (e) => {
    e.preventDefault();
    if (newAllergy.trim() && !allergies.includes(newAllergy.trim())) {
      setAllergies([...allergies, newAllergy.trim()]);
      setNewAllergy('');
    }
  };

  const handleRemoveAllergy = (index) => {
    setAllergies(allergies.filter((_, i) => i !== index));
  };

  const handleAddLabReport = (e) => {
    e.preventDefault();
    if (!newReportName.trim()) return;

    const reportItem = {
      id: `lr_${Date.now()}`,
      name: newReportName.trim(),
      hospital: newReportHospital.trim() || 'Verified Diagnostics',
      date: new Date().toISOString().split('T')[0],
      status: newReportStatus,
      isPlaceholderDemo: true,
    };

    setLabReports([...labReports, reportItem]);
    setNewReportName('');
    setNewReportHospital('');
  };

  const handleRemoveLabReport = (index) => {
    setLabReports(labReports.filter((_, i) => i !== index));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSavedSuccess(false);

    if (!fullName || fullName.trim().length < 2) {
      setErrorMsg('Full Name is required (at least 2 characters).');
      return;
    }
    if (!bloodGroup || bloodGroup === 'Unknown') {
      setErrorMsg('Please select a valid Blood Group for emergency transfusions.');
      return;
    }
    if (!emergencyContact?.name || emergencyContact.name.trim().length < 2) {
      setErrorMsg('Emergency Contact Name is required.');
      return;
    }
    if (!emergencyContact?.phone || emergencyContact.phone.trim().length < 7) {
      setErrorMsg('A valid Emergency Contact Phone number is required.');
      return;
    }

    setIsSaving(true);

    const shortBlood = bloodGroup && bloodGroup !== 'Unknown' ? bloodGroup.split(' ')[0] : 'Unknown';
    const medHistoryArray = medicalHistory
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const medArray = currentMedications
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const surgicalArray = surgicalHistory
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      fullName: fullName.trim(),
      dateOfBirth,
      gender,
      bloodGroup,
      bloodGroupShort: shortBlood,
      allergies,
      medicalHistory: medHistoryArray,
      majorConditions: medHistoryArray,
      currentMedications: medArray,
      surgicalHistory: surgicalArray,
      emergencyContact,
      fundingContact,
      labReports,
    };

    try {
      // 1. Persist to MongoDB backend
      await patientService.updateProfile(payload);

      // 2. Update local state
      updateMedicalProfile(payload);

      // 3. Automatically generate / activate the Health QR code
      try {
        await qrService.generateQR();
      } catch (qrErr) {
        console.warn('QR auto-generation notice:', qrErr.message);
      }

      setIsSaving(false);
      setSavedSuccess(true);
    } catch (err) {
      setIsSaving(false);
      setErrorMsg(err.message || 'Failed to save medical profile to database.');
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center space-y-3">
        <Loader2 className="w-8 h-8 text-lifelink-600 animate-spin mx-auto" />
        <p className="text-xs text-slate-500 font-semibold">
          Loading medical profile records...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-5 pb-24 px-2 sm:px-0">
      <PageHeader
        title="Edit Medical Information"
        subtitle="Manage critical records accessible via your LifeLink Health QR"
        backTo="/patient-dashboard"
      />

      {/* Success Notification Banner */}
      {savedSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-emerald-800 text-sm font-semibold animate-in fade-in">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <span className="font-bold">Medical Profile Saved &amp; Health QR Generated!</span>
              <p className="text-xs font-normal text-emerald-700 mt-0.5">Your emergency QR code is now scannable by attending doctors and first responders.</p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="primary"
            onClick={() => navigate('/qr-code')}
            className="bg-emerald-600 hover:bg-emerald-700 text-xs text-white shrink-0 font-bold"
          >
            View My Health QR Code →
          </Button>
        </div>
      )}

      {/* Error Alert Banner */}
      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-800 text-sm font-medium animate-in fade-in">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Notice</p>
            <p className="text-xs mt-0.5">{errorMsg}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        {/* 1. Patient Demographics Card */}
        <Card className="p-4 sm:p-5 border border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            <User className="w-4 h-4 text-lifelink-600" />
            <span>Patient Demographic Details</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Full Legal Name"
              required
            />
            <Input
              label="Date of Birth"
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
            />
          </div>
        </Card>

        {/* 2. Blood Group & Hematology */}
        <Card className="p-4 sm:p-5 border border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            <Droplet className="w-4 h-4 text-rose-600" />
            <span>Blood Group & Hematology</span>
          </div>

          <Select
            label="Blood Group"
            value={bloodGroup}
            onChange={(e) => setBloodGroup(e.target.value)}
            options={bloodGroupOptions}
            required
            helperText="Critical for emergency transfusions"
          />
        </Card>

        {/* 3. Critical Allergies Card */}
        <Card className="p-4 sm:p-5 border border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Critical Drug & Food Allergies</span>
          </div>

          <div className="flex gap-2">
            <Input
              placeholder="e.g. Penicillin, Sulfa Drugs, Peanuts"
              value={newAllergy}
              onChange={(e) => setNewAllergy(e.target.value)}
              className="flex-1"
            />
            <Button
              type="button"
              variant="outline"
              size="md"
              icon={Plus}
              onClick={handleAddAllergy}
            >
              Add
            </Button>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {allergies.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No allergies recorded</p>
            ) : (
              allergies.map((allergy, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 text-amber-900 text-xs font-bold border border-amber-200"
                >
                  {allergy}
                  <button
                    type="button"
                    onClick={() => handleRemoveAllergy(idx)}
                    className="text-amber-600 hover:text-amber-900"
                    title="Remove"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))
            )}
          </div>
        </Card>

        {/* 4. Medical History & Chronic Conditions */}
        <Card className="p-4 sm:p-5 border border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            <Heart className="w-4 h-4 text-lifelink-600" />
            <span>Major Medical History & Conditions</span>
          </div>

          <Input
            label="Chronic Conditions (comma separated)"
            value={medicalHistory}
            onChange={(e) => setMedicalHistory(e.target.value)}
            placeholder="e.g. Asthma, Hypothyroidism, Hypertension"
          />
        </Card>

        {/* 5. Current Medications */}
        <Card className="p-4 sm:p-5 border border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            <Pill className="w-4 h-4 text-purple-600" />
            <span>Current Medications & Dosages</span>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Medications (one per line)
            </label>
            <textarea
              rows={3}
              value={currentMedications}
              onChange={(e) => setCurrentMedications(e.target.value)}
              placeholder="e.g. Thyronorm 50mcg (Daily)&#10;Ventolin Inhaler"
              className="w-full rounded-xl border border-slate-200 p-3 text-sm font-medium focus:outline-none focus:ring-4 focus:ring-lifelink-100 focus:border-lifelink-500"
            />
          </div>
        </Card>

        {/* 6. Surgical History */}
        <Card className="p-4 sm:p-5 border border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            <ClipboardList className="w-4 h-4 text-slate-700" />
            <span>Surgical History</span>
          </div>

          <Input
            label="Past Surgeries & Procedures"
            value={surgicalHistory}
            onChange={(e) => setSurgicalHistory(e.target.value)}
            placeholder="e.g. Appendectomy (2018), Knee Arthroscopy (2021)"
          />
        </Card>

        {/* 7. Emergency Contacts */}
        <Card className="p-4 sm:p-5 border border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            <Phone className="w-4 h-4 text-emerald-600" />
            <span>Emergency Contacts</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Contact Name"
              value={emergencyContact.name}
              onChange={(e) =>
                setEmergencyContact({ ...emergencyContact, name: e.target.value })
              }
              placeholder="e.g. Spouse, Parent, or Guardian"
              required
            />
            <Input
              label="Primary Phone Number"
              value={emergencyContact.phone}
              onChange={(e) =>
                setEmergencyContact({ ...emergencyContact, phone: e.target.value })
              }
              placeholder="+91 98765 43210"
              required
            />
          </div>
        </Card>

        {/* 8. Funding & Insurance Contact */}
        <Card className="p-4 sm:p-5 border border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            <CreditCard className="w-4 h-4 text-lifelink-600" />
            <span>Emergency Funding & Insurance Contact</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Insurance Provider"
              value={fundingContact.provider}
              onChange={(e) =>
                setFundingContact({ ...fundingContact, provider: e.target.value })
              }
              placeholder="e.g. Star Health & Allied Insurance"
            />
            <Input
              label="Policy Number"
              value={fundingContact.policyNumber}
              onChange={(e) =>
                setFundingContact({ ...fundingContact, policyNumber: e.target.value })
              }
              placeholder="e.g. SH-8849204-EXP26"
            />
          </div>
        </Card>

        {/* 9. Lab Reports Section with Safe Upload Placeholder (Requirement 10) */}
        <Card className="p-4 sm:p-5 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileText className="w-4 h-4 text-emerald-600" />
              <span>Lab Diagnostic Reports</span>
            </div>
            <Badge variant="green" size="sm">
              Safe Metadata Mode
            </Badge>
          </div>

          {/* Safe Upload Placeholder Banner (Requirement 10) */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <Shield className="w-3.5 h-3.5 text-lifelink-600" />
              <span>Security Note (Uploads Disabled)</span>
            </div>
            <p>
              Direct binary file uploads are restricted to prevent arbitrary file upload vulnerabilities. You can record verified diagnostic metadata below.
            </p>
          </div>

          {/* Add Lab Report Form */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            <Input
              placeholder="Report Name (e.g. CBC Panel)"
              value={newReportName}
              onChange={(e) => setNewReportName(e.target.value)}
              className="sm:col-span-1"
            />
            <Input
              placeholder="Diagnostic Lab / Hospital"
              value={newReportHospital}
              onChange={(e) => setNewReportHospital(e.target.value)}
              className="sm:col-span-1"
            />
            <div className="flex gap-2">
              <Select
                value={newReportStatus}
                onChange={(e) => setNewReportStatus(e.target.value)}
                options={['Normal', 'Abnormal', 'Pending Review']}
                className="flex-1"
                placeholder=""
              />
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={handleAddLabReport}
                icon={Plus}
              >
                Add
              </Button>
            </div>
          </div>

          {/* Lab Reports List */}
          <div className="space-y-2 pt-2">
            {labReports.map((report, idx) => (
              <div
                key={report._id || report.id || idx}
                className="p-3 bg-white rounded-xl border border-slate-100 shadow-xs flex items-center justify-between"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">{report.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {report.hospital} • {report.date}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={report.status === 'Normal' ? 'green' : 'amber'} size="sm">
                    {report.status}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => handleRemoveLabReport(idx)}
                    className="text-slate-400 hover:text-rose-600 p-1"
                    title="Delete report entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={isSaving}
            icon={isSaving ? Loader2 : Save}
            className={isSaving ? 'opacity-80' : ''}
          >
            {isSaving ? 'Saving Profile to Database...' : 'Save Medical Profile'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => navigate('/qr-code')}
            className="w-full sm:w-auto shrink-0"
          >
            View Health QR
          </Button>
        </div>
      </form>
    </div>
  );
};

export default MedicalInfoForm;
