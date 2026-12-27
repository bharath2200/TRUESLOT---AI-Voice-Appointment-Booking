import React, { useState, useEffect, useRef } from 'react';
import { Phone, PhoneOff, PhoneCall, Volume2, CheckCircle2, XCircle, Clock, ShieldCheck, Receipt } from 'lucide-react';
import { useBooking } from '../context/BookingContext';
import { useLanguage } from '../context/LanguageContext';

export default function AiCallSimulatorModal() {
  const {
    activeAiCall,
    setActiveAiCall,
    confirmAppointment,
    declineAppointment,
    playRingtone,
    setActiveReceiptAppointment,
    appointments,
  } = useBooking();
  const { lang, t } = useLanguage();
  const [callState, setCallState] = useState('ringing'); // 'ringing', 'connected', 'confirmed', 'declined'
  const [callDuration, setCallDuration] = useState(0);
  const [transcriptStep, setTranscriptStep] = useState(0);
  const autoOpenTimerRef = useRef(null);

  useEffect(() => {
    if (!activeAiCall) return;
    setCallState('ringing');
    setCallDuration(0);
    setTranscriptStep(0);

    // Auto-repeat ring tone twice
    playRingtone();
    const ringInterval = setInterval(() => {
      if (callState === 'ringing') {
        playRingtone();
      }
    }, 2500);

    return () => clearInterval(ringInterval);
  }, [activeAiCall]);

  useEffect(() => {
    let timer;
    if (callState === 'connected') {
      timer = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [callState]);

  useEffect(() => {
    return () => {
      if (autoOpenTimerRef.current) {
        clearTimeout(autoOpenTimerRef.current);
      }
    };
  }, []);

  if (!activeAiCall) return null;

  const { appointment } = activeAiCall;
  const liveAppointment =
    appointments.find((a) => a.appointmentId === appointment.appointmentId) || appointment;
  const isTelugu = appointment.preferredLanguage === 'te' || lang === 'te';
  const callId = activeAiCall.outperoCallId || appointment.aiConfirmation?.providerCallId || 'op_live_auto';

  const handleAnswer = () => {
    setCallState('connected');
    setTranscriptStep(1);

    // Simulate voice speech synthesis if available
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const hospitalDisplay = appointment.hospitalName || appointment.clinicName;
        const speechText = isTelugu
          ? `నమస్కారం ${appointment.patientName} గారు. మీరు ${hospitalDisplay} వద్ద డాక్టర్ ${appointment.doctorName} తో అపాయింట్‌మెంట్ బుక్ చేశారు. అపాయింట్‌మెంట్‌ను నిర్ధారించడానికి 1 నొక్కండి.`
          : `Hello ${appointment.patientName}, TRUESLOT AI calling from ${hospitalDisplay} to confirm your appointment with Dr. ${appointment.doctorName}. Press 1 to confirm.`;
        const utterance = new SpeechSynthesisUtterance(speechText);
        utterance.rate = 0.95;
        window.speechSynthesis.speak(utterance);
      }
    } catch {
      // Speech synthesis unsupported or blocked
    }
  };

  const handleViewReceipt = () => {
    if (autoOpenTimerRef.current) {
      clearTimeout(autoOpenTimerRef.current);
    }
    const confirmedSnapshot = {
      ...liveAppointment,
      status: 'confirmed',
    };
    setActiveAiCall(null);
    setActiveReceiptAppointment(confirmedSnapshot);
  };

  const handleConfirm = () => {
    setCallState('confirmed');
    confirmAppointment(appointment.appointmentId);
    if (autoOpenTimerRef.current) {
      clearTimeout(autoOpenTimerRef.current);
    }
    autoOpenTimerRef.current = setTimeout(() => {
      setActiveAiCall(null);
      setActiveReceiptAppointment({
        ...liveAppointment,
        status: 'confirmed',
      });
    }, 2400);
  };

  const handleDecline = () => {
    setCallState('declined');
    declineAppointment(appointment.appointmentId);
    if (autoOpenTimerRef.current) {
      clearTimeout(autoOpenTimerRef.current);
    }
    autoOpenTimerRef.current = setTimeout(() => {
      setActiveAiCall(null);
    }, 2200);
  };

  const handleDismiss = () => {
    if (autoOpenTimerRef.current) {
      clearTimeout(autoOpenTimerRef.current);
    }
    setActiveAiCall(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn font-sans">
      <div className="relative w-full max-w-md rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-2xl">
        {/* Top Status Bar of Phone */}
        <div className="bg-slate-50 px-6 py-3 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span className="flex items-center gap-1.5 font-medium text-emerald-700">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
            </span>
            Outpero AI Telecaller Engine
          </span>
          <span className="text-slate-500 font-mono text-[11px]">
            {callState === 'connected' ? `00:${callDuration < 10 ? `0${callDuration}` : callDuration}` : 'Live Key Active'}
          </span>
        </div>

        {/* Call Header */}
        <div className="p-6 text-center bg-gradient-to-b from-slate-50/50 to-white">
          <div className="mx-auto mb-4 w-20 h-20 rounded-full flex items-center justify-center bg-emerald-50 border-2 border-emerald-300 shadow-sm">
            {callState === 'ringing' ? (
              <PhoneCall className="w-9 h-9 text-emerald-600 animate-bounce" />
            ) : callState === 'connected' ? (
              <Volume2 className="w-9 h-9 text-teal-600 animate-pulse" />
            ) : callState === 'confirmed' ? (
              <CheckCircle2 className="w-10 h-10 text-emerald-600 animate-scale" />
            ) : (
              <XCircle className="w-10 h-10 text-rose-600" />
            )}
          </div>

          <h3 className="text-lg font-bold text-slate-900 tracking-wide">
            TRUESLOT AI Receptionist
          </h3>
          <p className="text-xs text-emerald-700 font-medium mt-0.5">
            Powered by Outpero AI • Automated Voice Call
          </p>

          <div className="mt-3 py-1.5 px-3 rounded-full bg-slate-50 border border-slate-200 inline-flex items-center gap-2 text-xs text-slate-700">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Calling: <span className="font-semibold text-slate-900">{appointment.patientPhone}</span> ({appointment.patientName})
          </div>

          {/* Appointment Preview Box */}
          <div className="mt-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-left text-xs space-y-1.5">
            <div className="flex justify-between text-slate-600">
              <span className="text-slate-500">Doctor:</span>
              <span className="font-semibold text-slate-900">{appointment.doctorName}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span className="text-slate-500">Hospital:</span>
              <span className="font-semibold text-slate-900">{appointment.hospitalName || appointment.clinicName}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span className="text-slate-500">Slot:</span>
              <span className="font-semibold text-emerald-700">
                {appointment.slotDate}{appointment.calendarDate ? ` (${appointment.calendarDate})` : ''} at {appointment.slotTime}
              </span>
            </div>
            <div className="flex justify-between text-slate-600 pt-1 border-t border-slate-200/80">
              <span className="text-slate-500">Outpero Call ID:</span>
              <span className="font-mono text-[10px] text-teal-700">{callId}</span>
            </div>
          </div>
        </div>

        {/* Live Audio / Transcript Simulation */}
        <div className="px-6 py-4 bg-slate-50/80 border-t border-b border-slate-200">
          <div className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1.5 flex items-center justify-between">
            <span>AI Voice Speech Script ({isTelugu ? 'తెలుగు' : 'English'})</span>
            {callState === 'connected' && (
              <span className="flex items-center gap-1 text-emerald-600 font-medium">
                <span className="inline-block w-1 h-3 bg-emerald-600 animate-pulse"></span>
                <span className="inline-block w-1 h-4 bg-emerald-600 animate-pulse delay-75"></span>
                <span className="inline-block w-1 h-2 bg-emerald-600 animate-pulse delay-150"></span>
                Speaking
              </span>
            )}
          </div>

          <div className="min-h-[90px] p-3.5 rounded-xl bg-white border border-slate-200 text-xs leading-relaxed text-slate-700 shadow-xs">
            {callState === 'ringing' && (
              <p className="text-slate-500 italic flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500 animate-spin" />
                Phone is ringing... Click &apos;Answer Call&apos; to connect to Outpero AI receptionist.
              </p>
            )}

            {callState === 'connected' && (
              <div className="space-y-2">
                {isTelugu ? (
                  <p>
                    &ldquo;నమస్కారం <strong className="text-emerald-800">{appointment.patientName}</strong> గారు! 
                    మీరు <strong>{appointment.hospitalName || appointment.clinicName}</strong> వద్ద <strong>{appointment.doctorName}</strong> తో 
                    <strong> {appointment.slotDate} ({appointment.slotTime})</strong> కు అపాయింట్‌మెంట్ బుక్ చేసుకున్నారు. 
                    దీనిని ధృవీకరించడానికి దయచేసి <strong>1 నొక్కండి</strong>, రద్దు చేయడానికి <strong>2 నొక్కండి</strong>.&rdquo;
                  </p>
                ) : (
                  <p>
                    &ldquo;Hello <strong className="text-emerald-800">{appointment.patientName}</strong>! 
                    TRUESLOT AI calling via Outpero from <strong>{appointment.hospitalName || appointment.clinicName}</strong> to confirm your doctor visit with 
                    <strong> {appointment.doctorName}</strong> on <strong>{appointment.slotDate} at {appointment.slotTime}</strong>. 
                    Press <strong>1 to confirm</strong> your visit, or press <strong>2 to decline</strong>.&rdquo;
                  </p>
                )}
              </div>
            )}

            {callState === 'confirmed' && (
              <div className="text-emerald-700 font-medium flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />
                <span>
                  {isTelugu 
                    ? "ధన్యవాదాలు! మీ అపాయింట్‌మెంట్ విజయవంతంగా నిర్ధారించబడింది. SMS & WhatsApp సందేశం పంపబడింది."
                    : "Thank you! Your appointment has been successfully confirmed. SMS & WhatsApp details sent."}
                </span>
              </div>
            )}

            {callState === 'declined' && (
              <div className="text-rose-700 font-medium flex items-center gap-2">
                <XCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
                <span>
                  {isTelugu 
                    ? "మీ అపాయింట్‌మెంట్ రద్దు చేయబడింది. స్లాట్ విడుదల చేయబడింది."
                    : "Your appointment has been cancelled. The held slot has been released back to the clinic."}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Action Controls / Keypad */}
        <div className="p-6 bg-white flex flex-col gap-3">
          {callState === 'ringing' && (
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleAnswer}
                className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all transform active:scale-95"
              >
                <Phone className="w-5 h-5" />
                {t('answer_call')}
              </button>
              <button
                onClick={handleDecline}
                className="py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold flex items-center justify-center gap-2 transition-all transform active:scale-95"
              >
                <PhoneOff className="w-5 h-5" />
                {t('decline_call')}
              </button>
            </div>
          )}

          {callState === 'connected' && (
            <div className="space-y-2">
              <button
                onClick={handleConfirm}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all transform active:scale-95"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>{isTelugu ? 'కీబోర్డ్ 1: అపాయింట్‌మెంట్‌ను నిర్ధారించండి' : 'Press 1: Confirm Appointment'}</span>
              </button>

              <button
                onClick={handleDecline}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 border border-slate-300 transition-all"
              >
                <PhoneOff className="w-4 h-4 text-rose-600" />
                <span>{isTelugu ? 'కీబోర్డ్ 2: రద్దు / తిరస్కరించండి' : 'Press 2: Decline / Cancel Hold'}</span>
              </button>
            </div>
          )}

          {callState === 'confirmed' && (
            <div className="space-y-2">
              <button
                onClick={handleViewReceipt}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all"
              >
                <Receipt className="w-4 h-4" />
                <span>View &amp; Save Hospital Pass / Receipt</span>
              </button>
              <button
                onClick={handleDismiss}
                className="w-full py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs border border-slate-300 transition-all"
              >
                Close Window
              </button>
            </div>
          )}

          {callState === 'declined' && (
            <button
              onClick={handleDismiss}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs border border-slate-300 transition-all"
            >
              Close Window
            </button>
          )}

          <div className="text-center text-[11px] text-slate-500">
            Outpero AI Telecalling Engine • Live Key Configured
          </div>
        </div>
      </div>
    </div>
  );
}
