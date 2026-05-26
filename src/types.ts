/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface JobDescription {
  id: string;
  title: string;
  department: string;
  experienceRequired: string;
  ctcRange: string;
  description: string;
  skillsRequired: string[];
  rules: string[]; // Predefined HR rules for this position
  experienceLevel: 'fresher' | 'experienced';
}

export interface CandidateInfo {
  name: string;
  email: string;
  experienceYears: number;
  experienceLevel: 'fresher' | 'experienced';
  matchedSkills: string[];
  skillGaps: string[];
  score: number;
  summary: string;
}

export interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  timestamp: string;
}

export type ScreeningStage = 'upload' | 'screening' | 'relocation' | 'hybrid' | 'ctc' | 'completed';

export interface ScreeningSession {
  stage: ScreeningStage;
  candidateInfo: CandidateInfo | null;
  selectedJobId: string;
  willingToRelocate: boolean | null;
  comfortableWithHybrid: boolean | null;
  comfortableWithCTC: boolean | null;
  finalStatus: 'Shortlisted' | 'Under HR Review' | 'Not Proceeding Further' | null;
  rejectionReason: string | null;
}
