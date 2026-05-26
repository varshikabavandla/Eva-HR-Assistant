/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { PREDEFINED_JOBS } from '../data/jobDescriptions';
import { SAMPLE_RESUMES, SampleResume } from '../data/sampleResumes';
import { Briefcase, Upload, FileText, ChevronRight, Wand2, Sparkles, AlertCircle } from 'lucide-react';
import { JobDescription } from '../types';

interface ResumeUploadProps {
  onEvaluationComplete: (candidateInfo: any, jobId: string) => void;
}

export default function ResumeUpload({ onEvaluationComplete }: ResumeUploadProps) {
  const [selectedJobId, setSelectedJobId] = useState<string>(PREDEFINED_JOBS[0].id);
  const [resumeText, setResumeText] = useState<string>('');
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedJob = PREDEFINED_JOBS.find((j) => j.id === selectedJobId) as JobDescription;

  const handleApplySample = (sample: SampleResume) => {
    setResumeText(sample.text);
    setPdfBase64(null);
    setUploadedFileName(null);
    setErrorMessage(null);
  };

  const processEvaluation = async () => {
    if (!pdfBase64 && !resumeText.trim()) {
      setErrorMessage('Please paste or upload a resume to proceed.');
      return;
    }

    setIsEvaluating(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/screen-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          resumeText: pdfBase64 ? '' : resumeText, 
          pdfBase64: pdfBase64 || '',
          jobId: selectedJobId 
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Evaluation request failed.');
      }

      onEvaluationComplete(data, selectedJobId);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Connecting to evaluation engine timed out. Confirm the system key configuration.');
    } finally {
      setIsEvaluating(false);
    }
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      handleFile(file);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    const reader = new FileReader();
    setErrorMessage(null);

    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      setUploadedFileName(file.name);
      reader.onload = (event) => {
        if (event.target?.result) {
          setPdfBase64(event.target.result as string);
          setResumeText(`[PDF CONTENT LOCKED - ${file.name}]`);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setUploadedFileName(null);
      setPdfBase64(null);
      reader.onload = (event) => {
        if (event.target?.result) {
          setResumeText(event.target.result as string);
        }
      };
      reader.readAsText(file);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Introduction Banner */}
      <div className="bg-gradient-to-r from-indigo-50 to-violet-50 rounded-2xl p-6 border border-indigo-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-indigo-100/60 text-indigo-800 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3 h-3" /> Auto-Evaluation Active
          </span>
          <h2 className="text-xl font-semibold text-gray-900 font-sans tracking-tight">
            Eva Recruitment Screener
          </h2>
          <p className="text-sm text-gray-600 leading-relaxed max-w-xl">
            Select a target Job Description, choose a pre-loaded profile or upload a candidate’s resume, and watch Eva execute immediate screening to evaluate matching scores and transition workflows.
          </p>
        </div>
        <div className="flex gap-2">
          {PREDEFINED_JOBS.map((j) => (
             <button
               key={j.id}
               onClick={() => {
                 setSelectedJobId(j.id);
                 // Reset text to invite fresh paste/selection
                 setResumeText('');
                 setErrorMessage(null);
               }}
               className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                 selectedJobId === j.id
                   ? 'bg-indigo-600 text-white shadow-sm'
                   : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
               }`}
             >
               {j.title.split(' ')[0]}
             </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Side: JD info */}
        <div className="lg:col-span-5 space-y-6">
          <div className="border border-gray-100 bg-white rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono text-gray-400 uppercase tracking-widest block">
                  Selected Target Role
                </span>
                <h3 className="text-lg font-semibold text-indigo-900 mt-1">
                  {selectedJob.title}
                </h3>
                <p className="text-xs text-gray-500 font-medium">
                  {selectedJob.department} • offered range: {selectedJob.ctcRange}
                </p>
              </div>
              <span className="bg-indigo-50 text-indigo-700 text-xs px-2.5 py-1 rounded-full font-medium capitalize">
                {selectedJob.experienceLevel}
              </span>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed italic border-l-2 border-indigo-200 pl-3 py-1">
              &ldquo;{selectedJob.description}&rdquo;
            </p>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-gray-700 block">Required Skillset Matrix:</span>
              <div className="flex flex-wrap gap-1.5">
                {selectedJob.skillsRequired.map((skill, index) => (
                  <span
                    key={index}
                    className="bg-gray-50 border border-gray-200 text-gray-700 text-[11px] px-2 py-0.5 rounded-md"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-gray-100 pt-4">
              <span className="text-xs font-semibold text-gray-700 block">Vetting & Compliance Rules:</span>
              <ul className="space-y-1.5">
                {selectedJob.rules.map((rule, idx) => (
                  <li key={idx} className="text-xs text-gray-500 flex items-start gap-1.5">
                    <span className="text-indigo-600 mt-0.5">•</span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Quick-Inject Samples */}
          <div className="border border-gray-100 bg-white rounded-2xl p-6 shadow-sm">
            <h4 className="text-xs font-mono text-gray-400 uppercase tracking-widest mb-3">
              Fast Testing Sandbox
            </h4>
            <p className="text-xs text-gray-500 mb-4">
              Inject a pre-made resume to check rejection/selection flow instantly:
            </p>
            <div className="space-y-2.5">
              {SAMPLE_RESUMES.filter((r) => r.roleId === selectedJobId).map((sample, idx) => (
                <button
                  key={idx}
                  onClick={() => handleApplySample(sample)}
                  className="w-full text-left text-xs p-3 rounded-xl border border-gray-200 bg-gray-50/50 hover:bg-indigo-50/30 hover:border-indigo-200 transition-all flex items-center justify-between group"
                >
                  <div className="space-y-0.5">
                    <span className="font-semibold text-gray-800 block group-hover:text-indigo-900">
                      {sample.label}
                    </span>
                    <span className="text-[10px] text-gray-500 block">
                      {sample.matchExpectation}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: Resume input area */}
        <div className="lg:col-span-7 space-y-6">
          <div className="border border-gray-100 bg-white rounded-2xl p-6 shadow-sm flex flex-col space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-gray-400 uppercase tracking-widest">
                Resume Content Box
              </span>
              <button
                onClick={triggerFileInput}
                className="text-xs text-indigo-600 font-medium hover:text-indigo-700 flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100/80 px-2.5 py-1 rounded-lg transition-all"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload PDF Resume
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileInputChange}
                accept=".pdf,.txt"
                className="hidden"
              />
            </div>

            {/* Drag and Drop Zone */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`relative border-2 border-dashed rounded-xl transition-all ${
                dragActive
                  ? 'border-indigo-500 bg-indigo-50/10 text-indigo-800'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              {uploadedFileName ? (
                <div className="w-full h-80 flex flex-col items-center justify-center p-6 text-center space-y-4 animate-fade-in bg-indigo-50/5">
                  <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl border border-indigo-100 shadow-sm relative">
                    <FileText className="w-12 h-12" />
                    <span className="absolute -top-1 -right-1 bg-indigo-600 text-white text-[9px] font-mono font-bold uppercase py-0.5 px-1.5 rounded-full ring-2 ring-white">PDF</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900">{uploadedFileName}</h4>
                    <p className="text-xs text-gray-500 font-mono mt-1">Ready for Intelligent Recruiting Screen</p>
                  </div>
                  <button
                    onClick={() => {
                      setPdfBase64(null);
                      setUploadedFileName(null);
                      setResumeText('');
                    }}
                    className="text-xs text-red-650 hover:text-red-700 bg-red-50 hover:bg-red-100/60 px-3.5 py-1.5 rounded-xl transition-all font-medium"
                  >
                    Remove Uploaded PDF
                  </button>
                </div>
              ) : (
                <>
                  <textarea
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    placeholder="Paste Candidate Resume Text here or drag-and-drop a .pdf resume directly onto this space."
                    className="w-full h-80 p-4 text-xs font-mono border-0 focus:ring-0 focus:outline-none resize-none bg-transparent placeholder-gray-400 text-gray-800"
                  />
                  {resumeText.length === 0 && (
                    <div 
                      onClick={triggerFileInput}
                      className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center p-6 space-y-2 cursor-pointer"
                    >
                      <FileText className="w-8 h-8 text-gray-300" />
                      <p className="text-xs font-sans text-gray-500">
                        Drag and drop your candidate’s <strong className="text-indigo-600">.pdf resume</strong> to load text
                      </p>
                      <p className="text-[10px] text-gray-400 font-mono">
                        (Supported formats: PDF, Text)
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>

            {errorMessage && (
              <div className="bg-red-50 text-red-700 text-xs px-4 py-3 rounded-xl border border-red-100 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              onClick={processEvaluation}
              disabled={isEvaluating || (!pdfBase64 && !resumeText.trim())}
              className={`w-full py-3.5 rounded-xl text-xs font-medium text-white shadow-sm flex items-center justify-center gap-2 transition-all ${
                isEvaluating || (!pdfBase64 && !resumeText.trim())
                  ? 'bg-gray-300 cursor-not-allowed opacity-80'
                  : 'bg-indigo-600 hover:bg-indigo-700 font-semibold'
              }`}
            >
              {isEvaluating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Eva extracting & evaluating... Expect parsed scorecard in 5-8 seconds
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" />
                  Trigger Resume Evaluation Screen (Evaluate matching score)
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
