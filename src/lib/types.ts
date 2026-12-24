export type Difficulty = "Easy" | "Medium" | "Hard";
export type Language = "cpp" | "python" | "java" | "javascript";
export type VideoType = "mp4" | "youtube" | "url" | null;

export interface QuestionExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface TestCase {
  input: string;
  expected: string;
  isHidden?: boolean;
}

export interface VideoChapter {
  time: number; // seconds
  label: string;
  description: string;
}

export interface CodeMap {
  cpp: string;
  python: string;
  java: string;
  javascript: string;
}

export interface Question {
  id: number;
  slug: string;
  title: string;
  company: string;
  companyColor: string;
  difficulty: Difficulty;
  topics: string[];
  acceptance: number;
  dateAsked: string;
  description: string;
  constraints: string[];
  examples: QuestionExample[];
  testCases: TestCase[];
  starterCode: CodeMap;
  solutionNotes: string;
  solutionCode: CodeMap;
  videoType: VideoType;
  videoUrl: string | null;
  videoChapters: VideoChapter[];
  isSolved: boolean;
  isBookmarked: boolean;
  createdAt: string;
}

/** What the question list needs. Statements and solutions stay on the protected problem pages. */
export type QuestionSummary = Pick<
  Question,
  | "id"
  | "slug"
  | "title"
  | "company"
  | "companyColor"
  | "difficulty"
  | "topics"
  | "dateAsked"
  | "isSolved"
  | "isBookmarked"
> & { hasVideo: boolean };

export interface Mcq {
  id: number;
  question: string;
  codeSnippet: string | null;
  options: string[];
  correctIndex: number;
  explanation: string;
  company: string;
  topic: string;
  difficulty: Difficulty;
  dateAsked: string;
  isBookmarked: boolean;
  createdAt: string;
}

export type RoundType = "OA" | "Technical" | "System Design" | "HR";
export type EventStatus = "Upcoming" | "Completed" | "Shortlisted" | "Missed";

export interface CalendarEvent {
  id: number;
  company: string;
  companyColor: string;
  role: string;
  roundType: RoundType;
  eventDate: string; // YYYY-MM-DD
  eventTime: string;
  platform: string;
  durationMins: number;
  status: EventStatus;
  notes: string;
  createdAt: string;
}

export interface Submission {
  id: number;
  questionId: number;
  language: Language;
  code: string;
  status: string;
  passedCount: number;
  totalCount: number;
  runtimeMs: number;
  createdAt: string;
}

export interface TestRunResult {
  index: number;
  input: string;
  expected: string;
  actual: string;
  passed: boolean;
  isHidden?: boolean;
  stderr?: string;
  runtimeMs: number;
}

export interface ExecutionResponse {
  engine: "piston" | "judge0" | "local-js" | "local-python";
  status: "Accepted" | "Wrong Answer" | "Runtime Error" | "Compile Error";
  passedCount: number;
  totalCount: number;
  runtimeMs: number;
  results: TestRunResult[];
  error?: string;
}
