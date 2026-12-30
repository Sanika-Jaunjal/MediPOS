import { useEffect, useState } from 'react';
import { Download, FileText, UploadCloud } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime, quickmedApi } from '../services/api';

export default function PrescriptionsPage() {
  const [list, setList] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [file, setFile] = useState(null);
  const [pharmacyId, setPharmacyId] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [patientNotes, setPatientNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = () => {
    quickmedApi.getPrescriptions().then((res) => setList(res?.data || [])).catch((e) => setError(e.message));
    quickmedApi.getPharmacies({ size: 50 }).then((res) => setPharmacies(res?.data?.content || [])).catch(() => {});
  };

  useEffect(() => { loadData(); }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) { setError('Please choose a prescription image or PDF file.'); return; }
    setUploading(true); setError(''); setSuccess('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (pharmacyId) fd.append('pharmacyId', pharmacyId);
      if (doctorName.trim()) fd.append('doctorName', doctorName.trim());
      if (patientNotes.trim()) fd.append('patientNotes', patientNotes.trim());
      await quickmedApi.uploadPrescription(fd);
      setSuccess('Prescription uploaded securely for pharmacist verification.');
      setFile(null); setDoctorName(''); setPatientNotes('');
      loadData();
    } catch (err) { setError(err.message); }
    finally { setUploading(false); }
  };

  const handleDownload = async (rx) => {
    try {
      const blob = await quickmedApi.fetchPrescriptionBlob(rx.id);
      window.open(URL.createObjectURL(blob), '_blank', 'noopener,noreferrer');
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Prescription Upload</h1>
        <p className="text-sm text-slate-500">Upload JPEG, PNG, WebP, or PDF prescriptions (max 5 MB).</p>
      </div>
      <form onSubmit={handleUpload} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <select value={pharmacyId} onChange={(e) => setPharmacyId(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
            <option value="">Assign Pharmacy (optional)</option>
            {pharmacies.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input type="text" value={doctorName} onChange={(e) => setDoctorName(e.target.value)} placeholder="Prescribing Doctor" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" />
          <input type="file" required accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="sm:col-span-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-xs" />
          <textarea rows={2} value={patientNotes} onChange={(e) => setPatientNotes(e.target.value)} placeholder="Notes for pharmacist..." className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" />
        </div>
        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
        {success && <p className="text-xs font-semibold text-emerald-700">{success}</p>}
        <button type="submit" disabled={uploading} className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-bold text-white disabled:opacity-60"><UploadCloud className="h-4 w-4" />{uploading ? 'Uploading...' : 'Submit Prescription'}</button>
      </form>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {list.map((rx) => (
          <div key={rx.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
            <div className="flex items-start justify-between gap-2"><div className="flex items-center gap-2 min-w-0"><FileText className="h-5 w-5 text-teal-600 shrink-0" /><span className="text-sm font-bold text-slate-900 truncate">{rx.originalFilename}</span></div><StatusBadge status={rx.status} /></div>
            <p className="text-xs text-slate-500">Uploaded {formatDateTime(rx.uploadedAt)}</p>
            {rx.verificationNotes && <p className="text-xs rounded-lg bg-slate-50 p-2 text-slate-700">Note: {rx.verificationNotes}</p>}
            <button type="button" onClick={() => handleDownload(rx)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline"><Download className="h-3.5 w-3.5" /> View File</button>
          </div>
        ))}
      </div>
    </div>
  );
}
