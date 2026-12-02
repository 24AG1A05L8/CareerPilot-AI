import { GoogleGenAI, Type } from '@google/genai';

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Please set GEMINI_API_KEY in Settings > Secrets.'
    ) as Error & { status?: number };
    err.status = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientCapacityError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429') || msg.includes('high demand');
}

async function generateWithFallback(
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  const ai = getAiClient();
  try {
    return await ai.models.generateContent({ model: PRIMARY_MODEL, ...params });
  } catch (firstErr) {
    if (!isTransientCapacityError(firstErr)) throw firstErr;
    await new Promise((r) => setTimeout(r, 500));
    try {
      return await ai.models.generateContent({ model: FALLBACK_MODEL, ...params });
    } catch (fallbackErr) {
      if (isTransientCapacityError(fallbackErr)) {
        await new Promise((r) => setTimeout(r, 700));
        try {
          return await ai.models.generateContent({ model: FALLBACK_MODEL, ...params });
        } catch {
          const busyErr = new Error(
            'Gemini AI models are temporarily experiencing high demand. Please retry in a few seconds.'
          ) as Error & { status?: number };
          busyErr.status = 503;
          throw busyErr;
        }
      }
      throw firstErr;
    }
  }
}

function parseJsonResponse<T>(rawText: string | undefined, fallbackMsg: string): T {
  if (!rawText) {
    throw new Error(fallbackMsg);
  }
  return JSON.parse(rawText.trim()) as T;
}

export async function runCareerDiscovery(payload: {
  profile: unknown;
  answers: Record<string, string>;
}) {
  const response = await generateWithFallback({
    contents: `Analyze this student's profile and career discovery quiz answers to recommend the top 3 compatible tech/career paths.
Profile: ${JSON.stringify(payload.profile)}
Assessment Answers: ${JSON.stringify(payload.answers)}
Provide realistic, actionable career guidance without exaggerating guarantees.`,
    config: {
      systemInstruction:
        'You are CareerOS Career Discovery Advisor. Return concise, structured JSON career recommendations tailored to college students.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          strengthsIdentified: { type: Type.ARRAY, items: { type: Type.STRING } },
          workStyleProfile: { type: Type.STRING },
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                compatibilityScore: { type: Type.INTEGER },
                whyItMatches: { type: Type.STRING },
                requiredTechnicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                requiredSoftSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                beginnerFocus: { type: Type.STRING },
                intermediateFocus: { type: Type.STRING },
                advancedFocus: { type: Type.STRING },
                exampleRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
                suggestedProject: { type: Type.STRING },
                estimatedPrepTime: { type: Type.STRING },
                industryOutlook: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  return parseJsonResponse(response.text, 'Failed to parse career discovery output.');
}

export async function generatePersonalizedRoadmap(payload: {
  targetCareer: string;
  profile: unknown;
  dailyHours?: number;
}) {
  const response = await generateWithFallback({
    contents: `Create a practical 6-to-8 stage personalized career roadmap for a student targeting "${payload.targetCareer}" studying ${payload.dailyHours ?? 2} hours/day.
Include 1-2 reputable official documentation or free course resources per stage (with official URLs where known).
Student Profile: ${JSON.stringify(payload.profile)}`,
    config: {
      systemInstruction:
        'You are CareerOS Roadmap Architect. Generate progressive stages from fundamentals to projects, portfolio, and interview readiness.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          targetCareer: { type: Type.STRING },
          overview: { type: Type.STRING },
          stages: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stageNumber: { type: Type.INTEGER },
                title: { type: Type.STRING },
                objective: { type: Type.STRING },
                skills: { type: Type.ARRAY, items: { type: Type.STRING } },
                topics: { type: Type.ARRAY, items: { type: Type.STRING } },
                resources: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      type: { type: Type.STRING },
                      url: { type: Type.STRING },
                    },
                  },
                },
                tasks: { type: Type.ARRAY, items: { type: Type.STRING } },
                projectSuggestion: { type: Type.STRING },
                estimatedDuration: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  return parseJsonResponse(response.text, 'Failed to generate personalized roadmap.');
}

export async function runLearningAssistant(payload: {
  mode: string;
  topic: string;
  difficulty: string;
  inputText?: string;
  weakAreas?: string[];
  dailyHours?: number;
}) {
  const response = await generateWithFallback({
    contents: `Mode: ${payload.mode}
Topic: ${payload.topic}
Difficulty: ${payload.difficulty}
Daily Available Hours: ${payload.dailyHours ?? 2}
Known Weak Areas: ${JSON.stringify(payload.weakAreas ?? [])}
Additional Input / Code / Notes: ${payload.inputText ?? 'None'}

Instructions by mode:
- tutor: Clear explanation + key takeaways + follow-up check question.
- eli5: Explain in simple beginner-friendly analogies without jargon.
- code_explainer: Explain the provided code step by step and identify any bugs or improvements.
- practice_questions: Generate 4 open-ended practice problems with hints.
- quiz: Generate 4 multiple-choice questions with 4 options each, correctIndex (0-3), and explanation.
- study_plan: Generate a structured 7-day daily study plan.
- weak_areas: Diagnose weak areas and give targeted remediation exercises.
- flashcards: Generate 5 concise Q&A revision flashcards.
- summarizer: Summarize the provided notes into structured bullet points and key definitions.`,
    config: {
      systemInstruction:
        'You are CareerOS AI Learning Tutor. Adapt depth strictly to the requested difficulty level and return structured JSON.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          explanation: { type: Type.STRING },
          keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          quizQuestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
            },
          },
          flashcards: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                front: { type: Type.STRING },
                back: { type: Type.STRING },
              },
            },
          },
          studyPlanDays: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                day: { type: Type.STRING },
                focus: { type: Type.STRING },
                task: { type: Type.STRING },
                duration: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  return parseJsonResponse(response.text, 'Failed to generate learning response.');
}

export async function runSkillGapPlan(payload: {
  targetCareer: string;
  targetRole: string;
  currentSkills: unknown[];
  jobDescription?: string;
  localAnalysis: unknown;
}) {
  const response = await generateWithFallback({
    contents: `Target Career: ${payload.targetCareer}
Target Job Role: ${payload.targetRole}
Self-Reported Current Skills: ${JSON.stringify(payload.currentSkills)}
Optional Job Description: ${payload.jobDescription || 'Not provided'}
Deterministic Gap Summary: ${JSON.stringify(payload.localAnalysis)}
Generate a prioritized action plan, recommended learning resources, practice tasks, and 2 projects to close the highest-priority gaps. Remember self-reported skill levels are user-entered and not independently verified.`,
    config: {
      systemInstruction:
        'You are CareerOS Skill Gap Coach. Provide concrete, prioritized remediation steps in JSON.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          executiveSummary: { type: Type.STRING },
          extractedJobSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          priorityPlan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                skill: { type: Type.STRING },
                priority: { type: Type.STRING },
                estimatedHours: { type: Type.STRING },
                practiceTask: { type: Type.STRING },
                resourceSuggestion: { type: Type.STRING },
              },
            },
          },
          recommendedProjects: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                skillsCovered: { type: Type.ARRAY, items: { type: Type.STRING } },
                outcome: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  return parseJsonResponse(response.text, 'Failed to generate skill gap action plan.');
}

export async function runProjectAssistant(payload: {
  action: 'idea_generator' | 'project_mentor' | 'docs_generator' | 'project_review';
  careerGoal: string;
  skillLevel: string;
  techPreferences: string;
  projectDetails?: unknown;
  question?: string;
}) {
  const response = await generateWithFallback({
    contents: `Action: ${payload.action}
Career Goal: ${payload.careerGoal}
Skill Level: ${payload.skillLevel}
Tech Preferences: ${payload.techPreferences}
Submitted Project Details: ${JSON.stringify(payload.projectDetails ?? {})}
Question / Prompt: ${payload.question ?? 'N/A'}

Important rule: Only evaluate the submitted project description, tech stack, and user-provided details. Never claim to have read private GitHub repository code.`,
    config: {
      systemInstruction:
        'You are CareerOS Project Architect & Mentor. Return structured JSON for project ideas, README documentation, mentorship answers, or honest project reviews.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          markdownContent: { type: Type.STRING },
          ideas: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                problemStatement: { type: Type.STRING },
                proposedSolution: { type: Type.STRING },
                features: { type: Type.ARRAY, items: { type: Type.STRING } },
                techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
                developmentPhases: { type: Type.ARRAY, items: { type: Type.STRING } },
                databaseSuggestion: { type: Type.STRING },
                expectedOutcome: { type: Type.STRING },
              },
            },
          },
          reviewStrengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          reviewImprovements: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    },
  });

  return parseJsonResponse(response.text, 'Failed to run project assistant.');
}

export async function runApplicationAssistant(payload: {
  opportunity: unknown;
  profile: unknown;
  customQuestion?: string;
}) {
  const response = await generateWithFallback({
    contents: `Analyze this opportunity and prepare tailored application materials grounded strictly in the student's actual profile and projects.
Opportunity: ${JSON.stringify(payload.opportunity)}
Student Profile: ${JSON.stringify(payload.profile)}
Specific Application Question: ${payload.customQuestion || 'Why are you a strong fit for this role?'}`,
    config: {
      systemInstruction:
        'You are CareerOS Application Assistant. Never invent fake credentials or claim guaranteed acceptance.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          roleBreakdown: { type: Type.STRING },
          keySkillsNeeded: { type: Type.ARRAY, items: { type: Type.STRING } },
          resumeTailoringTips: { type: Type.ARRAY, items: { type: Type.STRING } },
          applicationAnswerDraft: { type: Type.STRING },
          coverLetterDraft: { type: Type.STRING },
        },
      },
    },
  });

  return parseJsonResponse(response.text, 'Failed to generate application assistant output.');
}

export async function runResumeAnalyzer(payload: {
  resumeText?: string;
  resumeData?: unknown;
  jobDescription?: string;
  pdfBase64?: string;
}) {
  const promptText = `Analyze this student resume for clarity, formatting structure, quantified impact, grammar, missing sections, and keyword alignment.
${payload.jobDescription ? `Target Job Description:\n${payload.jobDescription}\n` : ''}
${payload.resumeText ? `Resume Text:\n${payload.resumeText}\n` : ''}
${payload.resumeData ? `Structured Resume JSON:\n${JSON.stringify(payload.resumeData)}\n` : ''}
Provide an explainable quality score (0-100) and concrete rewrite suggestions. Explicitly note that no tool can guarantee ATS selection or employment.`;

  const contents = payload.pdfBase64
    ? {
        parts: [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: payload.pdfBase64,
            },
          },
          { text: promptText },
        ],
      }
    : promptText;

  const response = await generateWithFallback({
    contents,
    config: {
      systemInstruction:
        'You are CareerOS Resume Reviewer. Return objective, actionable JSON feedback without guaranteeing ATS or job placement.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          qualityScore: { type: Type.INTEGER },
          scoreExplanation: { type: Type.STRING },
          formattingFeedback: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingSections: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          skillSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          strongerBullets: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                original: { type: Type.STRING },
                improved: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
            },
          },
          customizationTips: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    },
  });

  return parseJsonResponse(response.text, 'Failed to analyze resume.');
}

export async function runInterviewTurn(payload: {
  action: 'next_question' | 'evaluate_answer' | 'final_report';
  role: string;
  experienceLevel: string;
  category: string;
  difficulty: string;
  questionIndex: number;
  totalQuestions: number;
  history: { question: string; answer: string; score?: number }[];
  currentQuestion?: string;
  currentAnswer?: string;
}) {
  const response = await generateWithFallback({
    contents: `Action: ${payload.action}
Role: ${payload.role} | Experience: ${payload.experienceLevel} | Category: ${payload.category} | Difficulty: ${payload.difficulty}
Question ${payload.questionIndex} of ${payload.totalQuestions}
Prior History: ${JSON.stringify(payload.history)}
Current Question: ${payload.currentQuestion ?? ''}
Student Answer: ${payload.currentAnswer ?? ''}

Note on evaluation: Score only observable response features (technical accuracy, relevance, structure, clarity, specificity). Never claim to measure hidden personality traits or inner confidence from text alone.`,
    config: {
      systemInstruction:
        'You are CareerOS Interview Coach. Ask one focused question at a time, evaluate answers transparently, and generate constructive reports.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          focusArea: { type: Type.STRING },
          score: { type: Type.INTEGER },
          communicationScore: { type: Type.INTEGER },
          technicalScore: { type: Type.INTEGER },
          relevanceScore: { type: Type.INTEGER },
          structureScore: { type: Type.INTEGER },
          observableClarityNote: { type: Type.STRING },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvedAnswer: { type: Type.STRING },
          practiceTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
          summaryFeedback: { type: Type.STRING },
        },
      },
    },
  });

  return parseJsonResponse(response.text, 'Failed to process interview turn.');
}

export async function runCareerAgentChat(payload: {
  message: string;
  conversation: { role: 'user' | 'assistant'; text: string }[];
  studentContext: unknown;
}) {
  const response = await generateWithFallback({
    contents: `Student Live CareerOS Context:
${JSON.stringify(payload.studentContext)}

Recent Conversation:
${JSON.stringify(payload.conversation.slice(-8))}

Current User Request:
${payload.message}`,
    config: {
      systemInstruction:
        'You are "CareerOS AI – Your Personal Career Agent". Be friendly, crisp, practical, and grounded strictly in the student context provided (profile, skills, roadmap, projects, resume, saved opportunities, interviews). Return structured JSON with a clear answer, 2–4 actionable next steps, and optional quick focus tags.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          actionableSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestedModuleRoute: { type: Type.STRING },
          suggestedModuleLabel: { type: Type.STRING },
        },
      },
    },
  });

  return parseJsonResponse(response.text, 'Failed to generate CareerOS AI Agent response.');
}
