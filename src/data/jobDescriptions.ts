import { JobDescription } from '../types';

export const PREDEFINED_JOBS: JobDescription[] = [
  {
    id: 'aiml-backend',
    title: 'AI/ML Backend Engineer',
    department: 'Engineering',
    experienceRequired: '1 - 3 Years',
    ctcRange: '8 - 14 LPA',
    experienceLevel: 'experienced',
    skillsRequired: [
      'Python',
      'FastAPI',
      'React.js',
      'Machine Learning',
      'Docker',
      'PostgreSQL',
      'AWS',
      'NLP',
      'REST APIs'
    ],
    description: 'TechNova Solutions is looking for an AI/ML Backend Engineer in Hyderabad, India. The candidate will design and build AI/ML backend services, manage database layers, and participate in deploying modern machine learning pipelines.',
    rules: [
      'Candidate must have 1-3 years experience in AI/ML or Backend Development.',
      'Candidate must have solid expertise in Python, FastAPI, and React.js.',
      'Candidate should be located within 100 km from Hyderabad, India.',
      'Preferred academic background includes IIT Hyderabad, IIIT Hyderabad, or JNTUH.'
    ]
  }
];
