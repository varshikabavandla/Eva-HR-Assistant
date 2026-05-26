export interface SampleResume {
  name: string;
  roleId: string;
  label: string;
  matchExpectation: string;
  experienceYears: number;
  text: string;
}

export const SAMPLE_RESUMES: SampleResume[] = [
  {
    name: "Sarah Jenkins",
    roleId: "aiml-backend",
    label: "Sarah Jenkins (High Match, Experienced)",
    matchExpectation: "Expected score: ~85-95% (Selection Flow)",
    experienceYears: 3,
    text: `SARAH JENKINS
Email: sarah.jenkins@techmail.in | Phone: +91 98765 43210 | Location: Gachibowli, Hyderabad, India

PROFESSIONAL SUMMARY
Highly motivated Software Engineer with 3 years of experience building scalable AI/ML solutions and production-ready Python backends. Expert in designing robust REST APIs using FastAPI and integrating frontend interfaces in React.js. Graduated from IIIT Hyderabad.

TECHNICAL SKILLS
- Languages & Frameworks: Python, FastAPI, React.js, Node.js, REST APIs
- AI & Machine Learning: NLP, Scikit-Learn, TensorFlow, LLMs, Vector Databases
- Databases & Infrastructure: PostgreSQL, Redis, Docker, AWS (S3, EC2, Lambda)
- Tooling: Git, CI/CD, Postman

PROFESSIONAL EXPERIENCE
AI/ML Backend Developer | NeuralFlow Technologies, Hyderabad | Jan 2024 - Present
- Architected and built machine learning backend services using Python and FastAPI, handling over 200k daily requests.
- Integrated sleek frontend dashboards with React.js to monitor live pipeline telemetry.
- Developed natural language processing (NLP) models to classify support tickets, improving response accuracy.
- Formulated Docker containers for multi-environment delivery and configured CI/CD deployment pipelines on AWS.

Backend Engineer | Apex Softworks, Hyderabad | Jul 2022 - Dec 2023
- Designed and optimized high-performance REST APIs powered by PostgreSQL database layers.
- Collaborated on developing data processing pipelines utilizing Pandas and Numpy.
- Implemented state tracking components on frontend React.js structures.

EDUCATION
B.Tech in Computer Science & Engineering | IIIT Hyderabad | 2018 - 2022
`
  },
  {
    name: "Karan Sharma",
    roleId: "aiml-backend",
    label: "Karan Sharma (Good Match, Tech Graduate)",
    matchExpectation: "Expected score: ~75% (Selection Flow)",
    experienceYears: 1,
    text: `KARAN SHARMA
Email: sharma.karan@jntuamail.in | Phone: +91 91234 56789 | Location: Secunderabad, Hyderabad, India

PROFESSIONAL SUMMARY
Passionate technology graduate from JNTUH with 1 year of hands-on experience in machine learning and Python development. Quick learner skilled in building backend microservices with FastAPI and frontend views in React.js. Looking to build state-of-the-art AI applications in Hyderabad.

CORE SKILLS
- Programming: Python, SQL, HTML/CSS, JavaScript (ES6)
- Libraries & Tools: FastAPI, React.js, PyTorch, Pandas, Scikit-learn, Git, Docker (Basic)
- Core Concepts: Machine Learning models, NLP basics, REST API routing

RELEVANT EXPERIENCE
Junior Developer | SmartByte Analytics, Hyderabad | Aug 2025 - Present
- Implemented server-side data extraction components and integrated machine learning classifiers.
- Designed endpoints with FastAPI to expose automated prediction arrays to web applications.
- Drafted responsive UI user routes using React.js and Tailwind CSS.

Machine Learning Intern | TechCrafters Studio | Jan 2025 - Jul 2025
- Devised Python text-summarization scripts using NLP frameworks.
- Assisted database structure setups using PostgreSQL.

EDUCATION
B.Tech in Information Technology | JNTUH (Jawaharlal Nehru Technological University Hyderabad) | Class of 2025
`
  },
  {
    name: "David Miller",
    roleId: "aiml-backend",
    label: "David Miller (Unrelated / Low Match)",
    matchExpectation: "Expected score: <45% (Enforces Rejection Flow)",
    experienceYears: 1,
    text: `DAVID MILLER
Email: miller.d99@personalmail.net | Phone: +1-555-0343 | Location: Seattle, WA, USA

PROFESSIONAL SUMMARY
IT Helpdesk assistant with general knowledge of installing computer systems, checking networks, and writing custom shell scripts. Enthusiastic about hardware technology but lacks software experience in machine learning or python frameworks.

SKILLS
- IT Hardware troubleshooting, printer integrations, local area networking
- Basic HTML/CSS, Microsoft Office Suite, Windows OS optimization, active directory
- Customer support call handling, ticketing systems

EXPERIENCE
IT Support Associate | Seattle Public Schools | Sep 2024 - Present
- Assisted staff members with configuring computer monitors and resolving active internet errors.
- Monitored ticket flow queues, resolving simple software resets.

EDUCATION
High School Diploma | Oak Creek Academy | 2023
`
  }
];
