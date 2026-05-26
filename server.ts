import { createRequire } from "module";
import express, { Request, Response } from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { PREDEFINED_JOBS } from "./src/data/jobDescriptions";

const require = createRequire(import.meta.url);
const pdf = require("pdf-parse");

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "20mb" })); // Increase limit for larger Base64 PDF uploads

// Lazy-initialized Gemini API client to prevent startup crash if GEMINI_API_KEY is unset
let aiClient: GoogleGenAI | null = null;
function getGeminiAI(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is required. Please set it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// 1. Resume Screen API Endpoint
app.post("/api/screen-resume", async (req: Request, res: Response): Promise<void> => {
  try {
    const { resumeText, pdfBase64, jobId } = req.body;

    if (!jobId) {
       res.status(400).json({ error: "Missing jobId." });
       return;
    }

    let extractedText = resumeText || "";

    if (pdfBase64) {
      try {
        const cleanedBase64 = pdfBase64.replace(/^data:application\/pdf;base64,/, "");
        const pdfBuffer = Buffer.from(cleanedBase64, "base64");
        const pdfUint8Array = new Uint8Array(pdfBuffer);
        
        if (pdf && typeof pdf.PDFParse === "function") {
          // Use modern Mehmet Kozan pdf-parse (class-based)
          const parser = new pdf.PDFParse(pdfUint8Array);
          const parsedRes = await parser.getText();
          extractedText = parsedRes.text;
        } else {
          // Fallback to standard/older functional pdf-parse
          let pdfParser = pdf;
          if (typeof pdfParser !== "function" && pdfParser) {
            if (typeof (pdfParser as any).default === "function") {
              pdfParser = (pdfParser as any).default;
            } else if (typeof (pdfParser as any).pdf === "function") {
              pdfParser = (pdfParser as any).pdf;
            }
          }

          if (typeof pdfParser !== "function") {
            throw new Error("The pdf-parse library loaded but no executable function was found.");
          }

          const parsedPdf = await pdfParser(pdfBuffer);
          extractedText = parsedPdf.text;
        }
      } catch (pdfErr: any) {
        console.error("PDF Parsing error:", pdfErr);
        res.status(400).json({ error: `Failed to extract text from your PDF file: ${pdfErr.message}` });
        return;
      }
    }

    if (!extractedText || !extractedText.trim()) {
       res.status(400).json({ error: "Please upload a PDF resume or provide resume text to evaluate." });
       return;
    }

    const job = PREDEFINED_JOBS.find((j) => j.id === jobId);
    if (!job) {
       res.status(404).json({ error: "Predefined job not found." });
       return;
    }

    const ai = getGeminiAI();

    const evaluationPrompt = `
You are an expert HR Recruiting specialist. Evaluate the candidate's resume text against the predefined Job Description (JD) and HR Rules below.

--- JOB TITLE ---
${job.title}

--- DEPARTMENT ---
${job.department}

--- CTC RANGE OFFERED ---
${job.ctcRange}

--- REQUISITE SKILLS ---
${job.skillsRequired.join(", ")}

--- SYSTEM HIGHEST-PRIORITY HR RULES ---
${job.rules.join("\n")}

--- CANDIDATE RESUME ---
${extractedText}

--- EVALUATION GUIDELINES ---
1. Analyze the candidate's name and email. If not found, use logical defaults.
2. Carefully calculate total years of work experience from work history.
3. Classify experienceLevel:
   - 'fresher': if they have 0-1 years of experience, or they are clearly starting out/applying for entry level.
   - 'experienced': if they have 2+ years of experience.
4. Cross-match candidate's skills with Requisite Skills. List exact matching skills under matchedSkills.
5. Identify required skills that are completely absent, naming them under skillGaps.
6. Calculate an objective matching score out of 100 based on core requirements and rule adherence.
   - Set a realistic score based strictly on content. If they have very high skill matching, score accordingly.
   - If they match less than 30% of skills, enforce a score below 50.
7. Generate a professional summary highlighting their match potential.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: evaluationPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            email: { type: Type.STRING },
            experienceYears: { type: Type.NUMBER },
            experienceLevel: { type: Type.STRING, description: "Must be exactly 'fresher' or 'experienced'" },
            matchedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            skillGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
            score: { type: Type.INTEGER, description: "Matching score between 0 and 100" },
            summary: { type: Type.STRING }
          },
          required: ["name", "email", "experienceYears", "experienceLevel", "matchedSkills", "skillGaps", "score", "summary"]
        }
      }
    });

    if (!response.text) {
      throw new Error("Could not parse response from Gemini evaluation model.");
    }

    const parsedResult = JSON.parse(response.text.trim());
    res.json(parsedResult);
  } catch (error: any) {
    console.error("Screening Failure:", error);
    res.status(500).json({ error: error.message || "An internal error occurred during evaluation." });
  }
});

// 2. Interactive Recruiter Chat API Endpoint
app.post("/api/recruiter-chat", async (req: Request, res: Response): Promise<void> => {
  try {
    const { messages, candidateInfo, jobId, currentStage } = req.body;

    if (!candidateInfo || !jobId || !currentStage) {
       res.status(400).json({ error: "Missing candidateInfo, jobId or currentStage." });
       return;
    }

    const job = PREDEFINED_JOBS.find((j) => j.id === jobId);
    if (!job) {
       res.status(404).json({ error: "Predefined job description not found." });
       return;
    }

    const ai = getGeminiAI();

    // Prepare conversational history context
    const conversationHistoryText = messages && messages.length > 0
      ? messages.map((m: any) => `${m.role === "assistant" ? "Eva (AI Recruiter)" : candidateInfo.name}: ${m.text}`).join("\n")
      : "No conversation history yet.";

    const dialogPrompt = `
You are Eva, a professional, human-like AI Recruitment Assistant at the company. You are conducting an interactive, natural screening interview with ${candidateInfo.name} for the position of "${job.title}".

Candidate Details:
- Name: ${candidateInfo.name}
- Email: ${candidateInfo.email}
- Match Score: ${candidateInfo.score}%
- Experience Classification: ${candidateInfo.experienceLevel} (${candidateInfo.experienceYears} Years)
- Identified Skills: ${candidateInfo.matchedSkills.join(", ")}

Predefined CTC Offered for this role: ${job.ctcRange}

Current Interview Stage: ${currentStage}

Conversation History so far:
${conversationHistoryText}

=== TARGET SYSTEM HR LAWS & STAGES ===
Your task is to analyze the candidate's last message, classify their response intent, transition the stage if appropriate, and synthesize the next warm, highly conversational response.

1. Stage 'relocation':
   - Goal: Ask the candidate: "Are you willing to relocate for this role?"
   - Rule/Intent parsing:
     - If user last response clearly agreed/consented to relocate:
       - detectedAnswer = "yes"
       - nextStage = "ctc" (SKIP 'hybrid' because relocation was accepted!)
     - If user last response declined/cannot relocate:
       - detectedAnswer = "no"
       - nextStage = "hybrid" (Ask the hybrid option next!)
     - If user asked a clarifying question or was vague:
       - detectedAnswer = "unclear"
       - nextStage = "relocation" (Explain details and politely re-ask)

2. Stage 'hybrid':
   - Goal: Ask: "Are you comfortable with a hybrid work model where you need to attend the office one day per week and work remotely for the remaining period?"
   - Rule/Intent parsing:
     - If user last response said Yes or No to hybrid:
       - detectedAnswer = "yes" or "no"
       - nextStage = "ctc" (Proceed to package validation)
     - If vague:
       - detectedAnswer = "unclear"
       - nextStage = "hybrid" (Clarify and re-ask)

3. Stage 'ctc':
   - Goal: Ask compensation expectation validation dynamically:
     - For Experienced candidates: "Based on your experience, are you comfortable with the offered CTC range? [Range: ${job.ctcRange}]"
     - For Freshers/lower experience: "Are you okay with the proposed CTC for this role? [Proposed Range: ${job.ctcRange}]"
   - Rule/Intent parsing:
     - If user last response agreed or disagreed to CTC bracket:
       - detectedAnswer = "yes" or "no"
       - nextStage = "completed"
     - If vague:
       - detectedAnswer = "unclear"
       - nextStage = "ctc" (Confirm and re-ask)

4. Stage 'completed':
   - Goal: Bring closure politely. No more questions. Offer a warm final response.

=== RESPONSE SPECIFICATION ===
Generate a natural, professional reply that sounds like an empathetic, human HR partner. Keep response concisely focused on the current stage rules. Do not list multiple questions. Access user answers politely. Return a structured JSON containing:
- a highly realistic "responseText"
- his parsed binary intent ("detectedAnswer": "yes" | "no" | "unclear")
- the recommended "nextStage" based on transitions
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: dialogPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            responseText: { type: Type.STRING, description: "Warm, respectful, ChatGPT-style next assistant dialogue text." },
            detectedAnswer: { type: Type.STRING, description: "Must be 'yes', 'no', or 'unclear'" },
            nextStage: { type: Type.STRING, description: "The next stage: 'relocation', 'hybrid', 'ctc', or 'completed'" }
          },
          required: ["responseText", "detectedAnswer", "nextStage"]
        }
      }
    });

    if (!response.text) {
      throw new Error("Chat model did not output expected response.");
    }

    const parsedResult = JSON.parse(response.text.trim());
    res.json(parsedResult);
  } catch (error: any) {
    console.error("Chat Error:", error);
    res.status(500).json({ error: error.message || "An internal error occurred during chat processing." });
  }
});


// Bootstrapping the application delivery pathways
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Recruitment server active at http://localhost:${PORT}`);
  });
}

startServer();
