/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import ResumeUpload from './components/ResumeUpload';
import { PREDEFINED_JOBS } from './data/jobDescriptions';
import { CandidateInfo, ChatMessage, ScreeningStage } from './types';
import { 
  FileText, 
  MapPin, 
  DollarSign, 
  Briefcase, 
  ChevronLeft, 
  CheckCircle, 
  XCircle, 
  HelpCircle, 
  History, 
  Send, 
  Sparkles, 
  User, 
  AlertCircle 
} from 'lucide-react';

export default function App() {
  const [stage, setStage] = useState<ScreeningStage>('upload');
  const [selectedJobId, setSelectedJobId] = useState<string>(PREDEFINED_JOBS[0].id);
  const [candidateInfo, setCandidateInfo] = useState<CandidateInfo | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  
  // Specific stage parameters tracking for final decisions
  const [willingToRelocate, setWillingToRelocate] = useState<boolean | null>(null);
  const [comfortableWithHybrid, setComfortableWithHybrid] = useState<boolean | null>(null);
  const [comfortableWithCTC, setComfortableWithCTC] = useState<boolean | null>(null);
  const [finalStatus, setFinalStatus] = useState<'Shortlisted' | 'Under HR Review' | 'Not Proceeding Further' | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const activeJob = PREDEFINED_JOBS.find((j) => j.id === selectedJobId) || PREDEFINED_JOBS[0];

  // Auto-scroll chat area whenever message logs expand
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleEvaluationComplete = (info: CandidateInfo, jobId: string) => {
    setSelectedJobId(jobId);
    setCandidateInfo(info);
    
    const initialMessages: ChatMessage[] = [];
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (info.score < 50) {
      // Rejection Flow immediately
      setStage('completed');
      setFinalStatus('Not Proceeding Further');
      initialMessages.push({
        id: 'msg-init',
        role: 'assistant',
        text: `We appreciate your interest in this role. Based on the current job requirements, your profile was not shortlisted for this position.`,
        timestamp,
      });
      setChatMessages(initialMessages);
    } else {
      // Selection Flow: Start chatting
      setStage('relocation');
      initialMessages.push({
        id: 'msg-init',
        role: 'assistant',
        text: `Hi ${info.name || 'Candidate'}, I am Eva, your AI Recruiting Assistant. I have finished reviewing your resume and calculated a match rating of ${info.score}%! Let's complete some quick screening questions to finalize your application. \n\nAre you willing to relocate for this role?`,
        timestamp,
      });
      setChatMessages(initialMessages);
    }
  };

  const handleSendText = async (textToSend: string) => {
    if (!textToSend.trim() || isTyping || !candidateInfo) return;

    const userTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `msg-user-${Date.now()}`,
      role: 'user',
      text: textToSend,
      timestamp: userTimestamp,
    };

    const updatedMessages = [...chatMessages, userMsg];
    setChatMessages(updatedMessages);
    setInputValue('');
    setIsTyping(true);

    try {
      const response = await fetch('/api/recruiter-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages,
          candidateInfo,
          jobId: selectedJobId,
          currentStage: stage,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to sync message with Eva backend.');
      }

      // Read AI insights from backend parsing
      const detected = data.detectedAnswer?.toLowerCase(); // 'yes' | 'no' | 'unclear'
      const ServerNextStage = data.nextStage as ScreeningStage;

      // Update local state indicators based on stage
      if (stage === 'relocation') {
        if (detected === 'yes') {
          setWillingToRelocate(true);
        } else if (detected === 'no') {
          setWillingToRelocate(false);
        }
      } else if (stage === 'hybrid') {
        if (detected === 'yes') {
          setComfortableWithHybrid(true);
        } else if (detected === 'no') {
          setComfortableWithHybrid(false);
        }
      } else if (stage === 'ctc') {
        if (detected === 'yes') {
          setComfortableWithCTC(true);
        } else if (detected === 'no') {
          setComfortableWithCTC(false);
        }
      }

      // Advance stage
      setStage(ServerNextStage);

      // Add Assistant response
      const assistantTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const assistantMsg: ChatMessage = {
        id: `msg-asst-${Date.now()}`,
        role: 'assistant',
        text: data.responseText,
        timestamp: assistantTimestamp,
      };

      setChatMessages((prev) => [...prev, assistantMsg]);

      // If transition lands on complete, calculate the ultimate status
      if (ServerNextStage === 'completed') {
        determineFinalStatus({
          relocate: stage === 'relocation' ? (detected === 'yes') : willingToRelocate,
          hybrid: stage === 'hybrid' ? (detected === 'yes') : comfortableWithHybrid,
          ctc: stage === 'ctc' ? (detected === 'yes') : comfortableWithCTC,
        });
      }

    } catch (err: any) {
      console.error(err);
      // Fallback response if network disconnects
      const fallbackMsg: ChatMessage = {
        id: `msg-fallback-${Date.now()}`,
        role: 'assistant',
        text: `Understood! Let me lock that into our HR record. We will proceed to evaluation details immediately.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages((prev) => [...prev, fallbackMsg]);
      setStage('completed');
      determineFinalStatus({
        relocate: willingToRelocate ?? true,
        hybrid: comfortableWithHybrid ?? true,
        ctc: comfortableWithCTC ?? true,
      });
    } finally {
      setIsTyping(false);
    }
  };

  const determineFinalStatus = (answers: { relocate: boolean | null; hybrid: boolean | null; ctc: boolean | null }) => {
    const { relocate, hybrid, ctc } = answers;

    // Strict recruitment guidelines logic:
    // 1. If candidate refuses both relocation and hybrid model -> We cannot place them.
    if (relocate === false && hybrid === false) {
      setFinalStatus('Not Proceeding Further');
      return;
    }

    // 2. If candidate is comfortable with relocation (or hybrid) AND accepts Offered CTC range -> Fully Shortlisted.
    if ((relocate === true || hybrid === true) && ctc === true) {
      setFinalStatus('Shortlisted');
      return;
    }

    // 3. If candidate agrees to presence, but seeks higher/uncompromised CTC -> Under HR Review for custom package clearance.
    if ((relocate === true || hybrid === true) && ctc === false) {
      setFinalStatus('Under HR Review');
      return;
    }

    // Default fallback
    setFinalStatus('Under HR Review');
  };

  const handleQuickOption = (decision: 'yes' | 'no') => {
    if (stage === 'relocation') {
      const respText = decision === 'yes' ? "Yes, I am happy to relocate for this role." : "No, I currently cannot relocate.";
      handleSendText(respText);
    } else if (stage === 'hybrid') {
      const respText = decision === 'yes' ? "Yes, I am comfortable with a hybrid model of 1 day in-office per week." : "No, I am not comfortable with the hybrid option.";
      handleSendText(respText);
    } else if (stage === 'ctc') {
      const respText = decision === 'yes' ? "Yes, the proposed compensation bracket works perfectly for me." : "No, I would need a different CTC range.";
      handleSendText(respText);
    }
  };

  const handleRestart = () => {
    setStage('upload');
    setCandidateInfo(null);
    setChatMessages([]);
    setWillingToRelocate(null);
    setComfortableWithHybrid(null);
    setComfortableWithCTC(null);
    setFinalStatus(null);
  };

  return (
    <div className="min-h-screen bg-gray-50/50 flex flex-col font-sans">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {stage === 'upload' ? (
          <ResumeUpload onEvaluationComplete={handleEvaluationComplete} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-fade-in">
            
            {/* Left Panel: The Scorecard & Precalculated Insights */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Back to upload trigger button */}
              <button
                onClick={handleRestart}
                className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-indigo-600 transition-colors font-medium bg-white px-3 py-1.5 rounded-lg border border-gray-100 shadow-sm"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Discard & Upload Another Resume
              </button>

              {/* Match Card */}
              <div className="border border-gray-100 bg-white rounded-2xl p-6 shadow-sm space-y-6">
                
                {/* Header detail */}
                <div className="flex items-center justify-between border-b border-gray-50 pb-4">
                  <div>
                    <span className="text-[10px] font-mono text-gray-400 uppercase tracking-widest block">
                      Screening Outcome Scorecard
                    </span>
                    <h3 className="text-lg font-bold text-gray-900 mt-0.5">
                      {candidateInfo?.name || 'Applicant'}
                    </h3>
                    <p className="text-xs text-indigo-600 font-medium font-sans">
                      Target Job: {activeJob.title}
                    </p>
                  </div>
                  
                  {/* Circular Score Gauge */}
                  <div className="relative w-16 h-16 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        cx="32"
                        cy="32"
                        r="26"
                        className="stroke-gray-100 fill-none"
                        strokeWidth="3.5"
                      />
                      <circle
                        cx="32"
                        cy="32"
                        r="26"
                        className={`fill-none transition-all duration-1000 ${
                          (candidateInfo?.score ?? 0) >= 50
                            ? 'stroke-indigo-600'
                            : 'stroke-red-500'
                        }`}
                        strokeWidth="4"
                        strokeDasharray={2 * Math.PI * 26}
                        strokeDashoffset={2 * Math.PI * 26 * (1 - (candidateInfo?.score ?? 0) / 100)}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className={`absolute text-sm font-bold font-mono ${
                      (candidateInfo?.score ?? 0) >= 50 ? 'text-indigo-900' : 'text-red-600'
                    }`}>
                      {candidateInfo?.score}%
                    </span>
                  </div>
                </div>

                {/* Candidate Core Metadata Indicators */}
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-100/50">
                    <span className="text-gray-400 block font-mono text-[10px] uppercase">
                      Experience level
                    </span>
                    <span className="font-semibold text-gray-800 capitalize block mt-0.5">
                      {candidateInfo?.experienceLevel}
                    </span>
                  </div>
                  <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-100/50">
                    <span className="text-gray-400 block font-mono text-[10px] uppercase">
                      Calculated History
                    </span>
                    <span className="font-semibold text-gray-800 block mt-0.5">
                      {candidateInfo?.experienceYears} {candidateInfo?.experienceYears === 1 ? 'Year' : 'Years'}
                    </span>
                  </div>
                </div>

                {/* AI Screening Assessment summary text */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-gray-700 block">
                    AI Screening Highlights:
                  </span>
                  <p className="text-xs text-gray-600 leading-relaxed bg-indigo-50/30 p-3 rounded-xl border border-indigo-100/30">
                    {candidateInfo?.summary}
                  </p>
                </div>

                {/* Alignment Skills matrix with clear indicators */}
                <div className="space-y-4 border-t border-gray-100 pt-4">
                  <div>
                    <span className="text-xs font-semibold text-gray-800 flex items-center gap-1.5 mb-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                      Matched Target Skills:
                    </span>
                    {candidateInfo?.matchedSkills && candidateInfo.matchedSkills.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {candidateInfo.matchedSkills.map((skill, index) => (
                          <span
                            key={index}
                            className="bg-green-50 text-green-700 text-[10px] px-2 py-0.5 rounded-md font-medium border border-green-100 flex items-center gap-0.5"
                          >
                            + {skill}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[11px] text-gray-400 italic block">None explicitly highlighted in the resume.</span>
                    )}
                  </div>

                  <div>
                    <span className="text-xs font-semibold text-gray-800 flex items-center gap-1.5 mb-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                      Identified Skill Gaps:
                    </span>
                    {candidateInfo?.skillGaps && candidateInfo.skillGaps.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {candidateInfo.skillGaps.map((gap, index) => (
                          <span
                            key={index}
                            className="bg-amber-50 text-amber-800 text-[10px] px-2 py-0.5 rounded-md border border-amber-100 flex items-center gap-0.5"
                          >
                            • {gap}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[11px] text-green-600 font-medium block">✓ All requisites matched beautifully!</span>
                    )}
                  </div>
                </div>

                {/* Email details */}
                <div className="border-t border-gray-50 pt-4 text-[11px] text-gray-400 flex items-center justify-between">
                  <span>Candidate Email:</span>
                  <span className="font-mono text-gray-600 font-semibold">{candidateInfo?.email || 'N/A'}</span>
                </div>
              </div>

              {/* Predefined rules validation card showing compliance mapping */}
              <div className="border border-gray-100 bg-white rounded-2xl p-6 shadow-sm space-y-4">
                <span className="text-xs font-mono text-gray-400 uppercase tracking-widest block">
                  HR Rule Validation Compliance
                </span>
                
                <div className="space-y-3 font-sans">
                  {/* Rule 1: The screening score gate */}
                  <div className="flex items-start justify-between text-xs p-2 rounded-xl bg-gray-50/50">
                    <span className="text-gray-600 block pl-1">
                      Rule Gate: Screening score &ge; 50%
                    </span>
                    {(candidateInfo?.score ?? 0) >= 50 ? (
                      <span className="text-green-600 bg-green-50 px-2 py-0.5 rounded-md font-semibold font-mono flex items-center gap-1 shrink-0">
                        <CheckCircle className="w-3 h-3" /> Met
                      </span>
                    ) : (
                      <span className="text-red-600 bg-red-50 px-2 py-0.5 rounded-md font-semibold font-mono flex items-center gap-1 shrink-0">
                        <XCircle className="w-3 h-3" /> Failed
                      </span>
                    )}
                  </div>

                  {/* Rule 2: Experience classification indicator */}
                  <div className="flex items-start justify-between text-xs p-2 rounded-xl bg-gray-50/50">
                    <span className="text-gray-600 block pl-1">
                      Minimum Work Check
                    </span>
                    <span className="text-indigo-600 font-medium bg-indigo-50 px-2 py-0.5 rounded-md font-mono shrink-0">
                      Evaluated: {candidateInfo?.experienceYears} Yrs
                    </span>
                  </div>

                  {/* Rule 3: Dynamic Relocation state */}
                  <div className="flex items-start justify-between text-xs p-2 rounded-xl bg-gray-50/50">
                    <span className="text-gray-600 block pl-1">
                      Relocation Acceptance
                    </span>
                    {willingToRelocate === null ? (
                      <span className="text-gray-400 bg-gray-100/80 px-2 py-0.5 rounded-md font-mono shrink-0">Pending</span>
                    ) : willingToRelocate ? (
                      <span className="text-green-600 bg-green-50 px-2 py-0.5 rounded-md font-mono flex items-center gap-0.5 shrink-0">✓ Agreed</span>
                    ) : (
                      <span className="text-red-500 bg-red-50 px-2 py-0.5 rounded-md font-mono flex items-center gap-0.5 shrink-0">✗ Declined</span>
                    )}
                  </div>

                  {/* Rule 4: Dynamic Hybrid work model */}
                  {willingToRelocate === false && (
                    <div className="flex items-start justify-between text-xs p-2 rounded-xl bg-gray-100/50 border border-indigo-100/50">
                      <span className="text-gray-600 block pl-1">
                        Hybrid Alternative Check (1 day/week)
                      </span>
                      {comfortableWithHybrid === null ? (
                        <span className="text-gray-400 bg-gray-100/80 px-2 py-0.5 rounded-md font-mono shrink-0">Pending</span>
                      ) : comfortableWithHybrid ? (
                        <span className="text-green-600 bg-green-50 px-2 py-0.5 rounded-md font-mono flex items-center gap-0.5 shrink-0">✓ Yes</span>
                      ) : (
                        <span className="text-red-500 bg-red-50 px-2 py-0.5 rounded-md font-mono flex items-center gap-0.5 shrink-0">✗ No</span>
                      )}
                    </div>
                  )}

                  {/* Rule 5: CTC check */}
                  <div className="flex items-start justify-between text-xs p-2 rounded-xl bg-gray-50/50">
                    <span className="text-gray-600 block pl-1">
                      Proposed Compensation Alignment
                    </span>
                    {comfortableWithCTC === null ? (
                      <span className="text-gray-400 bg-gray-100/80 px-2 py-0.5 rounded-md font-mono shrink-0">Pending</span>
                    ) : comfortableWithCTC ? (
                      <span className="text-green-600 bg-green-50 px-2 py-0.5 rounded-md font-mono flex items-center gap-0.5 shrink-0">✓ Agreed</span>
                    ) : (
                      <span className="text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md font-mono flex items-center gap-0.5 shrink-0">Requires Neg.</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Panel: The Interactive Rekruting Conversational Chat Console */}
            <div className="lg:col-span-7 flex flex-col h-[700px] border border-gray-100 bg-white rounded-3xl shadow-sm overflow-hidden">
              
              {/* Recruiter Identity Banner */}
              <div className="bg-gradient-to-r from-gray-900 to-indigo-950 p-4 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center font-bold text-sm tracking-wide shadow-inner ring-2 ring-indigo-300">
                      EVA
                    </div>
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-slate-900"></span>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold tracking-tight">
                      Eva — AI Recruiter Partner
                    </h4>
                    <span className="text-[10px] text-indigo-300 font-mono tracking-wider">
                      Automated Candidate Screening Active
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs bg-white/10 px-2.5 py-1 rounded-full font-mono text-white flex items-center gap-1.5">
                    Stage: <span className="text-indigo-300 font-semibold uppercase">{stage}</span>
                  </span>
                </div>
              </div>

              {/* Chat log body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/30">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 max-w-[85%] ${
                      msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-semibold ${
                      msg.role === 'assistant' 
                        ? 'bg-indigo-600 text-white' 
                        : 'bg-indigo-50 text-indigo-700'
                    }`}>
                      {msg.role === 'assistant' ? 'Eva' : 'You'}
                    </div>

                    <div className="space-y-1">
                      <div className={`p-3.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line shadow-sm border ${
                        msg.role === 'assistant'
                          ? 'bg-white text-gray-800 border-gray-100 rounded-tl-none'
                          : 'bg-indigo-600 text-white border-transparent rounded-tr-none'
                      }`}>
                        {msg.text}
                      </div>
                      <span className={`text-[9px] text-gray-400 block ${
                        msg.role === 'user' ? 'text-right' : ''
                      }`}>
                        {msg.timestamp}
                      </span>
                    </div>
                  </div>
                ))}
                
                {isTyping && (
                  <div className="flex items-center gap-2.5 text-gray-400 bg-white border border-gray-50 px-4 py-3 rounded-2xl w-fit max-w-[60%]">
                    <span className="text-xs font-sans">Eva is processing your response...</span>
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce"></span>
                      <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                      <span className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                    </div>
                  </div>
                )}
                
                <div ref={messagesEndRef} />
              </div>

              {/* Ultimate Recruitment Verdict (Visible when screening resolves) */}
              {stage === 'completed' && finalStatus && (
                <div className="bg-gradient-to-r from-gray-51 to-slate-50 p-6 border-t border-gray-100 flex flex-col md:flex-row items-center justify-between gap-4 animate-fade-in">
                  <div className="flex items-center gap-3">
                    {finalStatus === 'Shortlisted' ? (
                      <div className="bg-green-100 text-green-700 p-2.5 rounded-2xl border border-green-200">
                        <CheckCircle className="w-6 h-6" />
                      </div>
                    ) : finalStatus === 'Under HR Review' ? (
                      <div className="bg-amber-100 text-amber-700 p-2.5 rounded-2xl border border-amber-200">
                        <HelpCircle className="w-6 h-6" />
                      </div>
                    ) : (
                      <div className="bg-red-100 text-red-700 p-2.5 rounded-2xl border border-red-200">
                        <XCircle className="w-6 h-6" />
                      </div>
                    )}
                    <div>
                      <span className="text-[10px] font-mono text-gray-400 uppercase tracking-widest block">
                        Eva Automated Screening Result
                      </span>
                      <h4 className="text-sm font-bold text-gray-900 mt-0.5">
                        Verdict: <span className={
                          finalStatus === 'Shortlisted' ? 'text-green-700' :
                          finalStatus === 'Under HR Review' ? 'text-amber-700' : 'text-red-700'
                        }>{finalStatus}</span>
                      </h4>
                      <p className="text-[10px] text-gray-500 leading-tight">
                        {finalStatus === 'Shortlisted' ? 'Perfect parameter fit. System marked for interview scheduling.' :
                         finalStatus === 'Under HR Review' ? 'Met partial specs. Marked for custom recruiter review and contact.' :
                         'Declined. Does not meet requirements or core conditions.'}
                      </p>
                    </div>
                  </div>
                  
                  <button
                    onClick={handleRestart}
                    className="bg-gray-900 text-white font-medium hover:bg-slate-800 text-xs px-4 py-2.5 rounded-xl shadow-sm transition-all whitespace-nowrap shrink-0"
                  >
                    Reset & Screen Another
                  </button>
                </div>
              )}

              {/* Dialog controls and Natural text Input form */}
              {stage !== 'completed' && (
                <div className="border-t border-gray-100 p-4 space-y-4 bg-white">
                  
                  {/* Context-aware Quick Selection options */}
                  <div className="flex items-center justify-between gap-3 bg-gray-50/50 p-2.5 rounded-2xl border border-dashed border-gray-200/60">
                    <span className="text-[10px] font-mono text-gray-500 tracking-wider">
                      Quick Responses:
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleQuickOption('yes')}
                        disabled={isTyping}
                        className="bg-white border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/25 px-3 py-1.5 rounded-xl text-xs font-semibold text-indigo-700 shadow-sm transition-all disabled:opacity-50 flex items-center gap-1"
                      >
                        <CheckCircle className="w-3.5 h-3.5 text-indigo-600" /> Yes / Comfortable
                      </button>
                      <button
                        onClick={() => handleQuickOption('no')}
                        disabled={isTyping}
                        className="bg-white border border-gray-200 hover:border-red-300 hover:bg-red-50/25 px-3 py-1.5 rounded-xl text-xs font-semibold text-red-700 shadow-sm transition-all disabled:opacity-50 flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5 text-red-500" /> No / Unwilling
                      </button>
                    </div>
                  </div>

                  {/* Standard text submit field */}
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendText(inputValue);
                    }}
                    className="flex gap-2.5"
                  >
                    <input
                      type="text"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      placeholder={isTyping ? "Please wait..." : "Type custom clarifying question or reply..."}
                      disabled={isTyping}
                      className="flex-1 text-xs border border-gray-200 rounded-xl px-4 py-3 bg-gray-50/30 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white text-gray-800 placeholder-gray-400 transition-all font-sans"
                    />
                    <button
                      type="submit"
                      disabled={isTyping || !inputValue.trim()}
                      className="bg-indigo-600 p-3 rounded-xl text-white shadow-sm hover:bg-indigo-700 transition-all disabled:bg-gray-200 disabled:cursor-not-allowed group shrink-0"
                    >
                      <Send className="w-4 h-4 group-hover:scale-105 transition-transform" />
                    </button>
                  </form>
                </div>
              )}

            </div>

          </div>
        )}
      </main>
    </div>
  );
}

