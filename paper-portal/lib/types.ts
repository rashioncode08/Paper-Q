export interface Paper {
  Paper_ID: number;
  Academic_Year: string;
  Semester: string;
  Examination_Type: string;
  Examination_Date: string | null;
  Maximum_Marks: string | number;
  Duration: number;
  PDF_URL: string | null;
  Subject_Code: string;
  Subject_Name: string;
  Course_Name: string;
  Institute_Name: string;
}

export interface SubPart {
  Paper_ID?: number;
  Question_Number?: number;
  Sub_Part_Number: string;
  Sub_Part_Text: string;
  Marks: string | number;
}

export interface Question {
  Paper_ID: number;
  Question_Number: number;
  Question_Text: string;
  Marks: string | number;
  Difficulty_Level: "Easy" | "Medium" | "Hard" | null;
  subParts: SubPart[];
}

export type AIAction =
  | "solve"
  | "hint"
  | "explain"
  | "similar"
  | "recreate_paper"
  | "variant"
  | "rubric"
  | "export_latex";

export interface AIRequestBody {
  action: AIAction;
  questionNumber?: number;
  questionText?: string;
  marks?: number | string;
  subjectName?: string;
  subjectCode?: string;
  courseName?: string;
  academicYear?: string;
  semester?: string;
  customPrompt?: string;
  paperId?: number;
}

export interface AIResponseBody {
  success: boolean;
  action: AIAction;
  result: string;
  title: string;
  format?: "markdown" | "latex" | "plain";
  error?: string;
}
