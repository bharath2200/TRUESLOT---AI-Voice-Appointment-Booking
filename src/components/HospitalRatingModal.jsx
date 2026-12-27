import React, { useState } from 'react';
import {
  X,
  Star,
  Building2,
  Stethoscope,
  Calendar,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { useBooking } from '../context/BookingContext';
import { getReadableSlotDate } from './AppointmentReceiptModal';

const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

export default function HospitalRatingModal() {
  const { pendingRatingPrompt, setPendingRatingPrompt, hospitals, submitHospitalRating } = useBooking();
  const [stars, setStars] = useState(0);
  const [hoveredStar, setHoveredStar] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!pendingRatingPrompt?.appointment) return null;

  const { appointment, nextDoctor } = pendingRatingPrompt;
  const hospitalName = appointment.hospitalName || appointment.clinicName || 'Partner Hospital';
  const hospId = appointment.hospitalId || appointment.clinicId;
  const matchedHospital = (hospitals || []).find(
    (h) =>
      (hospId && (h.hospitalId === hospId || h.clinicId === hospId)) ||
      (hospitalName && h.name?.toLowerCase() === hospitalName.toLowerCase())
  );

  const previousRating = matchedHospital?.rating ?? 5.0;
  const previousReviewCount = matchedHospital?.totalReviews || 0;
  const activeStars = hoveredStar || stars;
  const visitDate = getReadableSlotDate(appointment);

  const handleClose = () => {
    setStars(0);
    setHoveredStar(0);
    setReviewText('');
    setError('');
    setPendingRatingPrompt(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (stars < 1 || stars > 5) {
      setError('Please select a star rating from 1 to 5 to continue.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await submitHospitalRating(appointment.appointmentId, stars, reviewText);
      setStars(0);
      setHoveredStar(0);
      setReviewText('');
    } catch (err) {
      setError(err?.message || 'Unable to save your rating. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-md overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-lg rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-2xl text-slate-900 font-sans">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-amber-50 via-white to-emerald-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
              <Star className="w-5 h-5 fill-current" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 truncate">
                Rate Your Previous Hospital Visit
              </h3>
              <p className="text-[11px] text-amber-800 font-semibold flex items-center gap-1">
                <Lock className="w-3 h-3 shrink-0" />
                <span>Required before booking your next appointment</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition shrink-0"
            title="Cancel booking"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Previous Hospital & Rating Summary Card */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Building2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Completed Visit Hospital
                  </span>
                  <p className="text-sm font-bold text-slate-900 truncate">{hospitalName}</p>
                </div>
              </div>

              {/* Previous Hospital Rating Pill */}
              <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-right shrink-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">
                  Previous Hospital Rating
                </span>
                <div className="flex items-center justify-end gap-1 text-amber-600 font-extrabold text-sm">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span>{previousRating}</span>
                  <span className="text-[10px] font-medium text-slate-500">
                    ({previousReviewCount} {previousReviewCount === 1 ? 'review' : 'reviews'})
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2.5 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
              <div className="flex items-center gap-1.5">
                <Stethoscope className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate font-semibold text-slate-800">{appointment.doctorName}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                <span className="truncate">
                  {visitDate} • {appointment.slotTime}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Star Picker */}
          <div className="text-center space-y-2.5">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
              How was your experience at {hospitalName}? *
            </label>

            <div className="flex items-center justify-center gap-2 py-1">
              {[1, 2, 3, 4, 5].map((value) => {
                const filled = value <= activeStars;
                return (
                  <button
                    key={value}
                    type="button"
                    onMouseEnter={() => setHoveredStar(value)}
                    onMouseLeave={() => setHoveredStar(0)}
                    onClick={() => {
                      setStars(value);
                      setError('');
                    }}
                    className={`p-2 rounded-2xl border transition-all transform hover:scale-110 ${
                      filled
                        ? 'bg-amber-50 border-amber-300 text-amber-500 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-300 hover:border-amber-200 hover:text-amber-300'
                    }`}
                    aria-label={`Rate ${value} out of 5 stars`}
                  >
                    <Star className={`w-7 h-7 ${filled ? 'fill-current' : ''}`} />
                  </button>
                );
              })}
            </div>

            <p className="text-xs font-bold text-amber-700 min-h-[18px]">
              {activeStars > 0
                ? `${activeStars} / 5 — ${RATING_LABELS[activeStars]}`
                : 'Tap a star (1 to 5) to rate your completed visit'}
            </p>
          </div>

          {/* Optional Feedback Note */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Share brief feedback (Optional)
            </label>
            <textarea
              rows={2}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Cleanliness, doctor consultation, wait time..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Mandatory Submit Button (no skip allowed) */}
          <button
            type="submit"
            disabled={submitting || stars < 1}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {nextDoctor ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Saving Rating...'
                    : `Submit Rating & Continue Booking ${nextDoctor.name}`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? 'Saving Rating...' : 'Submit Hospital Rating'}</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
