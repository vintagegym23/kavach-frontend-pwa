import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';

const ISSUE_TYPES = [
  'Breath Analyzer not working',
  'Popilon connector issue',
  'DD Machine unavailable',
  'Network issue',
  'Device malfunction',
  'Other',
];

const TicketsPage: React.FC = () => {
  const navigate = useNavigate();
  const [issueType, setIssueType] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const location = sessionStorage.getItem('checkpostName') || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueType) {
      setError('Please select an issue type.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await api.createTicket({ issue_type: issueType, description, location });
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to raise ticket. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center p-6">
        <span className="material-symbols-outlined text-green-400 text-[64px] mb-4">check_circle</span>
        <h2 className="text-xl font-bold mb-2">Ticket Raised</h2>
        <p className="text-gray-400 text-sm text-center mb-6">
          Your issue has been reported. Admin will review and respond shortly.
        </p>
        <button
          onClick={() => navigate(-1)}
          className="px-6 py-2 rounded-lg bg-blue-600 text-white font-semibold"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="sticky top-0 z-30 flex items-center gap-3 p-4 bg-gray-900 border-b border-gray-800">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center justify-center w-9 h-9 rounded-full hover:bg-gray-800"
        >
          <span className="material-symbols-outlined text-[22px]">arrow_back</span>
        </button>
        <h1 className="text-lg font-bold">Raise a Ticket</h1>
      </header>

      <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-4">
        <p className="text-gray-400 text-sm">
          Report a technical issue at your checkpost. Admin will be notified immediately.
        </p>

        {/* Issue Type */}
        <div>
          <label className="block text-xs text-gray-400 mb-1">Issue Type *</label>
          <select
            value={issueType}
            onChange={(e) => setIssueType(e.target.value)}
            className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-700 focus:outline-none focus:border-blue-500"
          >
            <option value="">Select issue type...</option>
            {ISSUE_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs text-gray-400 mb-1">Description (Optional)</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="Describe the issue in more detail..."
            className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-700 focus:outline-none focus:border-blue-500 resize-none"
          />
        </div>

        {error && (
          <p className="text-red-400 text-sm">{error}</p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-lg bg-blue-600 text-white font-bold text-sm disabled:opacity-50"
        >
          {submitting ? 'Submitting...' : 'Submit Ticket'}
        </button>
      </form>
    </div>
  );
};

export default TicketsPage;
