import React, { useState } from 'react';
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
  Lock,
} from 'lucide-react';
import Card from '../components/common/Card';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Button from '../components/common/Button';
import PageHeader from '../components/common/PageHeader';
import Badge from '../components/common/Badge';
import { useAuth } from '../context/AuthContext';

export const MedicalInfoForm = () => {
  const navigate = useNavigate();
  const { patientData, updateMedicalProfile } = useAuth();
  const initial = patientData.medicalProfile;

  const [bloodGroup, setBloodGroup] = useState(initial.bloodGroup || 'B+ Positive');
  const [allergies, setAllergies] = useState(initial.allergies || []);
  const [newAllergy, setNewAllergy] = useState('');
  const [medicalHistory, setMedicalHistory] = useState(
    initial.medicalHistory.join(', ')
  );
  const [currentMedications, setCurrentMedications] = useState(
    initial.currentMedications.join('\n')
  );
  const [surgicalHistory, setSurgicalHistory] = useState(
    initial.surgicalHistory.join(', ')
  );
  const [emergencyContact, setEmergencyContact] = useState(
    initial.emergencyContact || { name: '', relationship: '', phone: '' }
  );
  const [fundingContact, setFundingContact] = useState(
    initial.fundingContact || { provider: '', policyNumber: '', tpaHelpdesk: '' }
  );

  const [savedSuccess, setSavedSuccess] = useState(false);

  const bloodGroupOptions = [
    { value: 'A+ Positive', label: 'A+ Positive (A+)' },
    { value: 'A- Negative', label: 'A- Negative (A-)' },
    { value: 'B+ Positive', label: 'B+ Positive (B+)' },
    { value: 'B- Negative', label: 'B- Negative (B-)' },
    { value: 'AB+ Positive', label: 'AB+ Positive (AB+)' },
    { value: 'AB- Negative', label: 'AB- Negative (AB-)' },
    { value: 'O+ Positive', label: 'O+ Positive (O+)' },
    { value: 'O- Negative', label: 'O- Negative (O-)' },
  ];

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

  const handleSave = (e) => {
    e.preventDefault();

    const shortBlood = bloodGroup.split(' ')[0];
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

    updateMedicalProfile({
      bloodGroup,
      bloodGroupShort: shortBlood,
      allergies,
      medicalHistory: medHistoryArray,
      currentMedications: medArray,
      surgicalHistory: surgicalArray,
      emergencyContact,
      fundingContact,
    });

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      navigate('/patient-dashboard');
    }, 1200);
  };

  return (
    <div className="max-w-xl mx-auto space-y-5 pb-24 px-2 sm:px-0">
      <PageHeader
        title="Edit Medical Information"
        subtitle="Manage critical records accessible via your LifeLink Health QR"
        backTo="/patient-dashboard"
      />

      {savedSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-sm font-semibold animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Medical Profile updated successfully! Changes reflected in your QR.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        {/* 1. Blood Group Card */}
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
            helperText="Required for emergency transfusions"
          />
        </Card>

        {/* 2. Critical Allergies Card */}
        <Card className="p-4 sm:p-5 border border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Critical Allergies (Drug & Food)</span>
          </div>

          <div className="flex gap-2">
            <Input
              placeholder="e.g. Penicillin, Sulfa, Aspirin"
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
            {allergies.map((allergy, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 text-amber-900 text-xs font-bold border border-amber-200"
              >
                {allergy}
                <button
                  type="button"
                  onClick={() => handleRemoveAllergy(idx)}
                  className="text-amber-600 hover:text-amber-900"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </Card>

        {/* 3. Medical History & Chronic Conditions */}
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

        {/* 4. Current Medications */}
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

        {/* 5. Surgical History */}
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

        {/* 6. Emergency Contact Details */}
        <Card className="p-4 sm:p-5 border border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            <Phone className="w-4 h-4 text-emerald-600" />
            <span>Primary Emergency Contact</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Contact Name / Relation"
              value={emergencyContact.name}
              onChange={(e) =>
                setEmergencyContact({ ...emergencyContact, name: e.target.value })
              }
              placeholder="e.g. Kale Family"
              required
            />
            <Input
              label="Phone Number"
              value={emergencyContact.phone}
              onChange={(e) =>
                setEmergencyContact({ ...emergencyContact, phone: e.target.value })
              }
              placeholder="+91 98765 43210"
              required
            />
          </div>
        </Card>

        {/* 7. Insurance & Funding Details */}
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
              label="Policy / Card Number"
              value={fundingContact.policyNumber}
              onChange={(e) =>
                setFundingContact({ ...fundingContact, policyNumber: e.target.value })
              }
              placeholder="e.g. SH-8849204"
            />
          </div>
        </Card>

        {/* Save & Cancel Actions */}
        <div className="pt-2 flex items-center gap-3">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            icon={Save}
          >
            Save Medical Profile
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => navigate('/patient-dashboard')}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
};

export default MedicalInfoForm;
