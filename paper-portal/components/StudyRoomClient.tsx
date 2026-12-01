"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  FileText,
  Sparkles,
  Download,
  Copy,
  Check,
  RotateCcw,
  GraduationCap,
  Briefcase,
  HelpCircle,
  Lightbulb,
  FileCode,
  Layers,
  Send,
  AlertCircle,
  Loader2,
  Clock,
  Award,
  ExternalLink,
} from "lucide-react";
import { Paper, Question, AIAction, AIResponseBody } from "@/lib/types";
import { LatexRenderer } from "@/components/LatexRenderer";

interface StudyRoomClientProps {
  paper: Paper;
  questions: Question[];
}

export function StudyRoomClient({ paper, questions }: StudyRoomClientProps) {
  // View mode: 'questions' or 'pdf'
  const [viewMode, setViewMode] = useState<"questions" | "pdf">("questions");

  // Selected question for AI copilot context
  const [selectedQuestionIndex, setSelectedQuestionIndex] = useState<number>(0);

  // Copilot state
  const [persona, setPersona] = useState<"student" | "professor">("student");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState<AIResponseBody | null>(null);
  const [aiError, setAiError] = useState<string>("");
  const [customPrompt, setCustomPrompt] = useState<string>("");

  // UI Feedback
  const [copiedQuestionId, setCopiedQuestionId] = useState<number | null>(null);
  const [copiedAiResponse, setCopiedAiResponse] = useState<boolean>(false);

  const selectedQuestion = questions[selectedQuestionIndex] || questions[0];

  // Real action handler for all AI copilot buttons
  const executeAiAction = async (action: AIAction, overridePrompt?: string) => {
    setIsAiLoading(true);
    setAiError("");

    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          questionNumber: selectedQuestion ? selectedQuestion.Question_Number : 1,
          questionText: selectedQuestion ? selectedQuestion.Question_Text : "Overview of exam paper",
          marks: selectedQuestion ? selectedQuestion.Marks : paper.Maximum_Marks,
          subjectName: paper.Subject_Name,
          subjectCode: paper.Subject_Code,
          courseName: paper.Course_Name,
          academicYear: paper.Academic_Year,
          semester: paper.Semester,
          paperId: paper.Paper_ID,
          customPrompt: overridePrompt !== undefined ? overridePrompt : customPrompt,
        }),
      });

      const data: AIResponseBody = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to process AI request");
      }

      setAiResponse(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Error contacting AI assistant");
    } finally {
      setIsAiLoading(false);
    }
  };

  // Copy question text to clipboard
  const handleCopyQuestion = (q: Question) => {
    const textToCopy = `Question ${q.Question_Number} (${q.Marks} Marks):\n${q.Question_Text}${
      q.subParts.length > 0
        ? "\n" + q.subParts.map((sp) => `(${sp.Sub_Part_Number}) ${sp.Sub_Part_Text} [${sp.Marks}m]`).join("\n")
        : ""
    }`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedQuestionId(q.Question_Number);
    setTimeout(() => setCopiedQuestionId(null), 2000);
  };

  // Copy AI response to clipboard
  const handleCopyAiResponse = () => {
    if (!aiResponse) return;
    navigator.clipboard.writeText(aiResponse.result);
    setCopiedAiResponse(true);
    setTimeout(() => setCopiedAiResponse(false), 2000);
  };

  // Real download for generated paper or rubric
  const handleDownloadAiResult = () => {
    if (!aiResponse) return;
    const isLatex = aiResponse.format === "latex" || aiResponse.action === "export_latex";
    const extension = isLatex ? "tex" : "md";
    const mimeType = isLatex ? "text/x-tex" : "text/markdown";
    const blob = new Blob([aiResponse.result], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${paper.Subject_Code}_${aiResponse.action}_${Date.now()}.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 flex flex-col antialiased">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md transition-all">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition active:scale-95"
            >
              <span>← Back to all papers</span>
            </Link>
            <div className="h-4 w-px bg-slate-200 hidden sm:block" />
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500">
              <span>{paper.Course_Name}</span>
              <span>•</span>
              <span className="font-mono text-indigo-700 font-bold">{paper.Subject_Code}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* View Mode Switcher */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
              <button
                onClick={() => setViewMode("questions")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition duration-150 ${
                  viewMode === "questions"
                    ? "bg-white text-indigo-700 shadow-sm font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Questions</span>
              </button>
              <button
                onClick={() => setViewMode("pdf")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition duration-150 ${
                  viewMode === "pdf"
                    ? "bg-white text-indigo-700 shadow-sm font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Original PDF</span>
              </button>
            </div>

            {paper.PDF_URL && (
              <a
                href={paper.PDF_URL}
                download
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition active:scale-95 shadow-sm"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>Download PDF</span>
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Split Screen Container */}
      <div className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Questions Stream or PDF Viewer (7 Cols) */}
        <section className="lg:col-span-7 flex flex-col space-y-5 animate-fade-in">
          {/* Paper Metadata Banner Card */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white p-5 sm:p-6 shadow-md border border-slate-800">
            <div className="absolute right-0 top-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                {paper.Subject_Code}
              </span>
              <span className="text-xs text-slate-300 bg-white/10 px-2.5 py-1 rounded-md backdrop-blur-sm">
                {paper.Academic_Year} · Semester {paper.Semester}
              </span>
            </div>

            <h1 className="relative mt-3 text-xl sm:text-2xl font-black tracking-tight leading-snug">
              {paper.Subject_Name}
            </h1>
            <p className="relative mt-1 text-xs text-slate-400">{paper.Institute_Name}</p>

            <div className="relative mt-4 pt-3.5 border-t border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-indigo-400" />
                <span>
                  Duration: <strong>{paper.Duration} mins</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-indigo-400" />
                <span>
                  Max Marks: <strong>{paper.Maximum_Marks}</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-400" />
                <span>
                  Exam: <strong>{paper.Examination_Type}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* VIEW MODE: PDF Viewer */}
          {viewMode === "pdf" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex-1 flex flex-col min-h-[620px] animate-fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <span>PDF Document Viewer</span>
                </span>
                {paper.PDF_URL && (
                  <a
                    href={paper.PDF_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    <span>Open in new tab</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {paper.PDF_URL ? (
                <div className="mt-4 flex-1 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <iframe
                    src={paper.PDF_URL}
                    className="w-full h-full min-h-[650px]"
                    title={`${paper.Subject_Name} PDF`}
                  />
                </div>
              ) : (
                <div className="my-auto py-16 text-center text-slate-500">
                  <AlertCircle className="w-10 h-10 mx-auto text-amber-500 mb-2" />
                  <p className="font-bold text-sm text-slate-800">PDF not linked yet</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Please use the Questions View to study digitized questions.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* VIEW MODE: Questions Stream */}
          {viewMode === "questions" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Digitized Questions ({questions.length})
                </h2>
                <span className="text-xs text-slate-500">Click any question to focus in AI Copilot</span>
              </div>

              {questions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
                  <HelpCircle className="w-8 h-8 mx-auto text-slate-400 mb-2" />
                  <p className="font-semibold text-sm">No digitized questions found for this paper.</p>
                </div>
              ) : (
                questions.map((q, idx) => {
                  const isSelected = selectedQuestionIndex === idx;
                  const difficultyColor =
                    q.Difficulty_Level === "Easy"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : q.Difficulty_Level === "Hard"
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-amber-50 text-amber-700 border-amber-200";

                  return (
                    <article
                      key={q.Question_Number}
                      onClick={() => setSelectedQuestionIndex(idx)}
                      className={`card-hover cursor-pointer rounded-2xl border bg-white p-5 shadow-sm transition-all duration-200 ${
                        isSelected
                          ? "border-indigo-600 ring-2 ring-indigo-500/15 shadow-md"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {/* Question Header */}
                      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                              isSelected ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {q.Question_Number}
                          </span>
                          <span className="font-bold text-sm text-slate-900">
                            Question {q.Question_Number}
                          </span>
                          {isSelected && (
                            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 border border-indigo-100">
                              Active in Copilot
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold border ${difficultyColor}`}
                          >
                            {q.Difficulty_Level || "Medium"}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                            {q.Marks} Marks
                          </span>
                        </div>
                      </div>

                      {/* Question Body */}
                      <div className="pt-3">
                        <LatexRenderer content={q.Question_Text} />

                        {/* Nested Sub-parts */}
                        {q.subParts && q.subParts.length > 0 && (
                          <div className="mt-4 space-y-2.5 pl-3 border-l-2 border-indigo-200">
                            {q.subParts.map((sp) => (
                              <div
                                key={sp.Sub_Part_Number}
                                className="rounded-xl bg-slate-50/80 p-3 border border-slate-100 text-xs"
                              >
                                <div className="flex items-center justify-between font-semibold text-slate-800 mb-1">
                                  <span>Part ({sp.Sub_Part_Number})</span>
                                  <span className="rounded bg-white px-1.5 py-0.5 text-slate-500 font-mono text-[11px] border border-slate-200">
                                    {sp.Marks} marks
                                  </span>
                                </div>
                                <LatexRenderer content={sp.Sub_Part_Text} className="text-slate-600 mt-1" />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Question Action Buttons */}
                      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedQuestionIndex(idx);
                              executeAiAction("solve");
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold transition active:scale-95"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Solve with AI</span>
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedQuestionIndex(idx);
                              executeAiAction("hint");
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold transition active:scale-95"
                          >
                            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                            <span>Socratic Hint</span>
                          </button>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyQuestion(q);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition"
                          title="Copy question text"
                        >
                          {copiedQuestionId === q.Question_Number ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-600 font-semibold">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Dual-Persona AI Copilot (5 Cols) */}
        <aside className="lg:col-span-5 flex flex-col space-y-4 animate-fade-in">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col space-y-4">
            {/* Copilot Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
                  <Sparkles className="w-4 h-4" />
                </div>
                <h2 className="font-bold text-sm text-slate-900">PaperQ AI Copilot</h2>
              </div>

              {/* Persona Segmented Switcher */}
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
                <button
                  onClick={() => setPersona("student")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition duration-150 ${
                    persona === "student"
                      ? "bg-white text-indigo-700 shadow-sm font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Student</span>
                </button>
                <button
                  onClick={() => setPersona("professor")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition duration-150 ${
                    persona === "professor"
                      ? "bg-white text-indigo-700 shadow-sm font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Professor</span>
                </button>
              </div>
            </div>

            {/* Context Badge: Active Question */}
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 border border-slate-200 text-xs">
              <span className="text-slate-600">
                Target: <strong>Question {selectedQuestion?.Question_Number || 1}</strong> ({selectedQuestion?.Marks || 5} marks)
              </span>
              <span className="font-mono text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                {paper.Subject_Code}
              </span>
            </div>

            {/* Mode-Specific Action Triggers */}
            {persona === "student" ? (
              /* STUDENT STUDY ACTIONS */
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => executeAiAction("solve")}
                  disabled={isAiLoading}
                  className="card-hover flex items-center gap-2 rounded-xl bg-indigo-600 p-2.5 text-left text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50 transition shadow-sm active:scale-95"
                >
                  <Sparkles className="w-4 h-4 text-indigo-200 shrink-0" />
                  <div>
                    <p className="leading-tight">Step-by-Step</p>
                    <p className="text-[10px] font-normal text-indigo-200">Full derivation</p>
                  </div>
                </button>

                <button
                  onClick={() => executeAiAction("hint")}
                  disabled={isAiLoading}
                  className="card-hover flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition active:scale-95"
                >
                  <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
                  <div>
                    <p className="leading-tight">Socratic Hint</p>
                    <p className="text-[10px] font-normal text-slate-500">Clues & formula</p>
                  </div>
                </button>

                <button
                  onClick={() => executeAiAction("explain")}
                  disabled={isAiLoading}
                  className="card-hover flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition active:scale-95"
                >
                  <BookOpen className="w-4 h-4 text-blue-500 shrink-0" />
                  <div>
                    <p className="leading-tight">Explain Concept</p>
                    <p className="text-[10px] font-normal text-slate-500">Theory & pitfalls</p>
                  </div>
                </button>

                <button
                  onClick={() => executeAiAction("similar")}
                  disabled={isAiLoading}
                  className="card-hover flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition active:scale-95"
                >
                  <RotateCcw className="w-4 h-4 text-emerald-500 shrink-0" />
                  <div>
                    <p className="leading-tight">Practice Similar</p>
                    <p className="text-[10px] font-normal text-slate-500">Self-test problem</p>
                  </div>
                </button>
              </div>
            ) : (
              /* PROFESSOR EXAM STUDIO ACTIONS */
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => executeAiAction("recreate_paper")}
                  disabled={isAiLoading}
                  className="card-hover flex items-center gap-2 rounded-xl bg-indigo-600 p-2.5 text-left text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50 transition shadow-sm active:scale-95"
                >
                  <RotateCcw className="w-4 h-4 text-indigo-200 shrink-0" />
                  <div>
                    <p className="leading-tight">Recreate Mock</p>
                    <p className="text-[10px] font-normal text-indigo-200">Balanced exam</p>
                  </div>
                </button>

                <button
                  onClick={() => executeAiAction("variant")}
                  disabled={isAiLoading}
                  className="card-hover flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition active:scale-95"
                >
                  <Sparkles className="w-4 h-4 text-purple-500 shrink-0" />
                  <div>
                    <p className="leading-tight">Question Variant</p>
                    <p className="text-[10px] font-normal text-slate-500">Change context</p>
                  </div>
                </button>

                <button
                  onClick={() => executeAiAction("rubric")}
                  disabled={isAiLoading}
                  className="card-hover flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition active:scale-95"
                >
                  <Award className="w-4 h-4 text-amber-500 shrink-0" />
                  <div>
                    <p className="leading-tight">Grading Rubric</p>
                    <p className="text-[10px] font-normal text-slate-500">Marking scheme</p>
                  </div>
                </button>

                <button
                  onClick={() => executeAiAction("export_latex")}
                  disabled={isAiLoading}
                  className="card-hover flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition active:scale-95"
                >
                  <FileCode className="w-4 h-4 text-emerald-500 shrink-0" />
                  <div>
                    <p className="leading-tight">LaTeX (.tex)</p>
                    <p className="text-[10px] font-normal text-slate-500">Printable source</p>
                  </div>
                </button>
              </div>
            )}

            {/* Custom Prompt Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (customPrompt.trim()) {
                  executeAiAction(persona === "student" ? "solve" : "variant");
                }
              }}
              className="relative flex items-center"
            >
              <input
                type="text"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder={
                  persona === "student"
                    ? "Ask a specific question or doubt..."
                    : "Instructions (e.g. adjust difficulty to Hard)..."
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-3.5 pr-10 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition"
              />
              <button
                type="submit"
                disabled={isAiLoading || !customPrompt.trim()}
                aria-label="Send query to AI Copilot"
                className="absolute right-1.5 p-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 transition active:scale-90"
              >
                {isAiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              </button>
            </form>

            {/* AI Error Alert */}
            {aiError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 flex items-start gap-2 animate-fade-in">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <p>{aiError}</p>
              </div>
            )}

            {/* Copilot Loading State */}
            {isAiLoading && (
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-6 text-center text-xs text-indigo-700 space-y-2 animate-fade-in">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-indigo-600" />
                <p className="font-bold">Analyzing with PaperQ Copilot...</p>
                <p className="text-[11px] text-indigo-500">Formatting KaTeX equations & academic derivations</p>
              </div>
            )}

            {/* Copilot Results Box */}
            {aiResponse && !isAiLoading && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 flex flex-col max-h-[500px] animate-fade-in">
                {/* Result Header */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-xs font-bold text-slate-800 line-clamp-1">{aiResponse.title}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={handleCopyAiResponse}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition active:scale-95 shadow-sm"
                      title="Copy result"
                    >
                      {copiedAiResponse ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-600">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-slate-500" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={handleDownloadAiResult}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition active:scale-95 shadow-sm"
                      title="Download as file"
                    >
                      <Download className="w-3 h-3 text-slate-500" />
                      <span>Save</span>
                    </button>

                    <button
                      onClick={() => setAiResponse(null)}
                      className="p-1 rounded text-slate-400 hover:text-slate-600 transition"
                      title="Dismiss"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Rendered Result */}
                <div className="custom-scrollbar overflow-y-auto pr-1 text-xs text-slate-800 space-y-2">
                  <LatexRenderer content={aiResponse.result} />
                </div>
              </div>
            )}

            {/* Default Placeholder when no AI action is triggered yet */}
            {!aiResponse && !isAiLoading && (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400 animate-fade-in">
                <Sparkles className="w-6 h-6 mx-auto text-slate-300 mb-2" />
                <p className="font-semibold text-slate-600">AI Copilot is Ready</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {persona === "student"
                    ? "Click 'Step-by-Step' or 'Socratic Hint' to analyze Question " +
                      (selectedQuestion?.Question_Number || 1)
                    : "Select 'Recreate Mock' or 'Grading Rubric' to architect exams."}
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
