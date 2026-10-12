import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History,
  ShieldCheck,
  ShieldAlert,
  Calendar,
  User,
  Clock,
  ArrowLeft,
  RefreshCw,
  Loader2,
  FileText,
  Lock,
} from 'lucide-react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import PageHeader from '../components/common/PageHeader';
import { patientService } from '../services/patientService';
import { useAuth } from '../context/AuthContext';

export const AuditTrailScreen = () => {
  const navigate = useNavigate();
  const { currentRole, patientData } = useAuth();
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchAuditLogs = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await patientService.getAuditTrail();
      if (res?.success && Array.isArray(res.data)) {
        setAuditLogs(res.data);
      } else {
        setAuditLogs(patientData.auditTrail || []);
      }
    } catch (err) {
      console.warn('Could not fetch live audit trail:', err);
      setAuditLogs(patientData.auditTrail || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, []);

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-20 px-2 sm:px-0">
      <PageHeader
        title="Emergency Access Audit Trail"
        subtitle="Immutable server-recorded history of who accessed your health records"
        backTo="/patient-dashboard"
      />

      {/* Top Audit Statistics Card */}
      <Card className="p-4 border border-slate-200 bg-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-lifelink-50 text-lifelink-600 flex items-center justify-center shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Total Access Events
            </h3>
            <p className="text-xs text-slate-500">
              {auditLogs.length} logged emergency access attempt(s)
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          icon={loading ? Loader2 : RefreshCw}
          disabled={loading}
          onClick={fetchAuditLogs}
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </Card>

      {/* Privacy Guarantee Note */}
      <Card className="p-3.5 border border-lifelink-100 bg-lifelink-50/60 flex items-start gap-2.5 text-xs text-slate-600">
        <Lock className="w-4 h-4 text-lifelink-600 shrink-0 mt-0.5" />
        <p leading-relaxed>
          Every emergency QR scan creates a cryptographic audit entry containing the responder's identity, timestamp, and purpose. Patients cannot have their records accessed without an audit trail being generated.
        </p>
      </Card>

      {/* Audit Logs List */}
      <div className="space-y-3">
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-8 h-8 text-lifelink-600 animate-spin" />
            <p className="text-xs text-slate-500">Retrieving audit history from secure server...</p>
          </div>
        ) : auditLogs.length === 0 ? (
          <Card className="p-8 border border-dashed border-slate-300 text-center space-y-3 bg-white">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-slate-400" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800">No Access Events Recorded</h4>
              <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
                Your emergency health profile has not been scanned or accessed yet. Any future QR scans by doctors or paramedics will be recorded here immediately.
              </p>
            </div>
          </Card>
        ) : (
          auditLogs.map((log, index) => {
            const isGranted =
              log.accessType === 'ACCESS GRANTED' ||
              log.outcome === 'GRANTED' ||
              log.outcome === 'LIMITED_GRANTED';

            return (
              <Card
                key={log.id || log._id || index}
                className="p-4 border border-slate-200 bg-white space-y-2.5 hover:shadow-xs transition-shadow"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {log.accessorName || log.actorName || 'Emergency Responder'}
                      </span>
                      <Badge variant={isGranted ? 'green' : 'amber'} size="sm">
                        {isGranted ? 'Access Granted' : 'Access Denied'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium">
                      {log.accessorRole || log.actorRole || 'Verified Responder'}
                      {log.organization ? ` • ${log.organization}` : ''}
                    </p>
                  </div>

                  <span className="text-[10px] text-slate-400 font-mono shrink-0">
                    {log.timestamp || (log.createdAt ? new Date(log.createdAt).toLocaleString('en-IN') : 'Recent')}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                  <span>
                    <strong>Level:</strong> {log.accessLevel || 'Emergency Triage Summary'}
                  </span>
                  <span>
                    <strong>Reason:</strong> {log.reason || 'Emergency QR Resolution'}
                  </span>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Back to Dashboard */}
      <div className="pt-2">
        <Button
          variant="ghost"
          size="md"
          fullWidth
          icon={ArrowLeft}
          onClick={() => navigate('/patient-dashboard')}
        >
          Return to Dashboard
        </Button>
      </div>
    </div>
  );
};

export default AuditTrailScreen;
