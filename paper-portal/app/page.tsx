"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  FileText,
  Download,
  Filter,
  ArrowRight,
  RefreshCw,
  GraduationCap,
  Clock,
  Award,
  Layers,
  Database,
  AlertCircle,
  X,
  ExternalLink,
} from "lucide-react";
import { Paper } from "@/lib/types";

export default function Home() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [course, setCourse] = useState("All");
  const [semester, setSemester] = useState("All");
  const [institute, setInstitute] = useState("All");
  const [refreshIndex, setRefreshIndex] = useState(0);
  const [dbStatus, setDbStatus] = useState<"checking" | "connected" | "fallback">("checking");
  const [availableFilters, setAvailableFilters] = useState<{
    courses: string[];
    semesters: string[];
    institutes: string[];
  }>({
    courses: [],
    semesters: [],
    institutes: [],
  });

  // Health check to verify real database connection
  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => {
        if (data.status === "ok" && data.connected) {
          setDbStatus("connected");
        } else {
          setDbStatus("fallback");
        }
      })
      .catch(() => setDbStatus("fallback"));
  }, []);

  // Fetch papers from API with real query parameters
  useEffect(() => {
    let ignore = false;
    const controller = new AbortController();

    async function loadData() {
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (course !== "All") params.set("course", course);
        if (semester !== "All") params.set("semester", semester);
        if (institute !== "All") params.set("institute", institute);

        const response = await fetch(`/api/papers?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await response.json();

        if (ignore) return;

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to load question papers.");
        }

        setPapers(data.papers || []);
        if (data.filters) {
          setAvailableFilters({
            courses: data.filters.courses || [],
            semesters: data.filters.semesters || [],
            institutes: data.filters.institutes || [],
          });
        }
        setError("");
      } catch (err) {
        if (ignore) return;
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Error connecting to server");
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      ignore = true;
      controller.abort();
    };
  }, [search, course, semester, institute, refreshIndex]);

  // Keyboard shortcut: Cmd+K or Ctrl+K to focus search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        const searchInput = document.getElementById("search-papers-input");
        searchInput?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const hasActiveFilters = search !== "" || course !== "All" || semester !== "All" || institute !== "All";

  const handleResetFilters = () => {
    setSearch("");
    setCourse("All");
    setSemester("All");
    setInstitute("All");
  };

  const courseList = availableFilters.courses.length > 0 ? availableFilters.courses : ["BCA", "B.Tech", "BBA"];
  const semesterList =
    availableFilters.semesters.length > 0
      ? availableFilters.semesters
      : ["II", "III", "V", "V & VI", "VII (Backlog)"];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col antialiased">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md transition-all">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 py-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white font-black text-base shadow-sm group-hover:bg-indigo-700 transition duration-150">
              Q
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black tracking-tight text-slate-900">
                Paper<span className="text-indigo-600">Q</span>
              </span>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                JKLU Portal
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            {/* Database Status indicator */}
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                dbStatus === "connected"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : dbStatus === "checking"
                  ? "bg-slate-100 text-slate-600 border-slate-200"
                  : "bg-indigo-50 text-indigo-700 border-indigo-200"
              }`}
              title={
                dbStatus === "connected"
                  ? "Connected to local MySQL 8.x database"
                  : "Running in verified offline catalog mode"
              }
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  dbStatus === "connected"
                    ? "bg-emerald-500 animate-pulse"
                    : dbStatus === "checking"
                    ? "bg-slate-400"
                    : "bg-indigo-500"
                }`}
              />
              <Database className="w-3.5 h-3.5 hidden sm:inline" />
              <span className="font-semibold">
                {dbStatus === "connected" ? "MySQL: Online" : "Catalog Ready"}
              </span>
            </div>

            <Link
              href="/papers/1"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-sm transition active:scale-95"
            >
              <span>Sample Paper 1</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section with Search */}
      <section className="relative overflow-hidden bg-slate-950 px-4 sm:px-6 py-12 sm:py-16 text-white border-b border-slate-900">
        <div className="absolute inset-0 bg-[radial-gradient(#312e81_1px,transparent_1px)] [background-size:20px_20px] opacity-25 pointer-events-none" />

        <div className="relative mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-300 mb-4 backdrop-blur-sm animate-fade-in">
            <GraduationCap className="w-3.5 h-3.5 text-indigo-400" />
            <span>JK Lakshmipat University · Exam Paper Archive & AI Copilot</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight animate-fade-in">
            Previous Year Question Papers. <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-indigo-300 via-indigo-100 to-indigo-300 bg-clip-text text-transparent">
              Digitized & AI-Assisted.
            </span>
          </h1>

          <p className="mt-3.5 text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed animate-fade-in">
            Explore university exam papers by course, subject, and semester. View digitized questions, step-by-step LaTeX derivations, or original PDF copies.
          </p>

          {/* Search Bar with Cmd+K */}
          <div className="mt-7 relative max-w-2xl mx-auto animate-slide-up">
            <div className="relative flex items-center">
              <Search className="absolute left-4 h-5 w-5 text-slate-400 pointer-events-none" />
              <input
                id="search-papers-input"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by subject, code (e.g. CS1135), course, semester..."
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/95 pl-12 pr-28 py-3.5 text-sm sm:text-base text-white placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 shadow-2xl transition duration-150"
              />
              <div className="absolute right-3 flex items-center gap-1.5">
                {search && (
                  <button
                    onClick={() => setSearch("")}
                    aria-label="Clear search input"
                    className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border border-slate-700 bg-slate-800/90 px-2 py-1 text-[11px] font-mono text-slate-400">
                  ⌘K
                </kbd>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area: Filters + Grid */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 flex-1 w-full">
        {/* Filter Toolbar Container */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4">
          {/* Quick Course Filter Chips */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-indigo-600" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Course Filter:
              </span>
            </div>

            <div className="inline-flex rounded-xl bg-slate-100 p-1 gap-1 text-xs font-semibold">
              <button
                onClick={() => setCourse("All")}
                className={`px-3 py-1.5 rounded-lg transition duration-150 ${
                  course === "All"
                    ? "bg-white text-indigo-700 shadow-sm font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All Courses
              </button>
              {courseList.map((c) => (
                <button
                  key={c}
                  onClick={() => setCourse(c)}
                  className={`px-3 py-1.5 rounded-lg transition duration-150 ${
                    course === c
                      ? "bg-white text-indigo-700 shadow-sm font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Granular Dropdowns & Reset */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-xl">
              {/* Semester Select */}
              <div>
                <label htmlFor="semester-select" className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Semester
                </label>
                <select
                  id="semester-select"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition"
                >
                  <option value="All">All Semesters</option>
                  {semesterList.map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>

              {/* Institute Select */}
              <div>
                <label htmlFor="institute-select" className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Institute
                </label>
                <select
                  id="institute-select"
                  value={institute}
                  onChange={(e) => setInstitute(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition"
                >
                  <option value="All">All Institutes</option>
                  {(availableFilters.institutes.length > 0
                    ? availableFilters.institutes
                    : ["Institute of Engineering and Technology", "Institute of Management"]
                  ).map((inst) => (
                    <option key={inst} value={inst}>
                      {inst}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {hasActiveFilters && (
              <button
                onClick={handleResetFilters}
                className="sm:self-end inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition active:scale-95"
              >
                <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Papers Count & Status */}
        <div className="mb-4 flex items-center justify-between">
          <p className="text-xs sm:text-sm font-semibold text-slate-600">
            Showing <strong className="text-slate-900">{papers.length}</strong> question papers
          </p>
        </div>

        {/* Loading Skeletons */}
        {loading && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 animate-fade-in">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4 animate-pulse"
              >
                <div className="flex justify-between items-center">
                  <div className="h-6 w-20 rounded-md bg-slate-200" />
                  <div className="h-5 w-16 rounded-md bg-slate-100" />
                </div>
                <div className="space-y-2 py-1">
                  <div className="h-6 w-3/4 rounded-md bg-slate-200" />
                  <div className="h-4 w-1/2 rounded-md bg-slate-100" />
                </div>
                <div className="grid grid-cols-2 gap-2 py-3 border-y border-slate-100">
                  <div className="h-4 rounded bg-slate-100" />
                  <div className="h-4 rounded bg-slate-100" />
                  <div className="h-4 rounded bg-slate-100" />
                  <div className="h-4 rounded bg-slate-100" />
                </div>
                <div className="pt-2 space-y-2">
                  <div className="h-9 w-full rounded-xl bg-slate-200" />
                  <div className="flex gap-2">
                    <div className="h-8 flex-1 rounded-lg bg-slate-100" />
                    <div className="h-8 flex-1 rounded-lg bg-slate-100" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-700 animate-fade-in">
            <AlertCircle className="w-8 h-8 mx-auto text-red-500 mb-2" />
            <h3 className="font-bold text-base">Failed to load question papers</h3>
            <p className="text-sm mt-1 text-red-600">{error}</p>
            <button
              onClick={() => {
                setLoading(true);
                setRefreshIndex((i) => i + 1);
              }}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && papers.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center animate-fade-in">
            <FileText className="w-12 h-12 mx-auto text-slate-400 mb-3" />
            <h3 className="text-lg font-bold text-slate-800">No question papers found</h3>
            <p className="mt-1 text-sm text-slate-500 max-w-sm mx-auto">
              We couldn&apos;t find any papers matching your current filters. Try resetting the filters or modifying your search.
            </p>
            {hasActiveFilters && (
              <button
                onClick={handleResetFilters}
                className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-sm transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Clear All Filters</span>
              </button>
            )}
          </div>
        )}

        {/* Papers Grid */}
        {!loading && !error && papers.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {papers.map((paper) => (
              <article
                key={paper.Paper_ID}
                className="card-hover group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm hover:border-indigo-300"
              >
                {/* Card Top: Code + Academic Year */}
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                    {paper.Subject_Code}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
                    {paper.Academic_Year}
                  </span>
                </div>

                {/* Subject Title */}
                <h2 className="mt-3.5 text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition leading-snug line-clamp-2">
                  {paper.Subject_Name}
                </h2>

                {/* Institute */}
                <p className="mt-1 text-xs text-slate-500 line-clamp-1">{paper.Institute_Name}</p>

                {/* Meta Attributes Grid */}
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600 border-y border-slate-100 py-3">
                  <div className="flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">
                      Course: <strong>{paper.Course_Name}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">
                      Sem: <strong>{paper.Semester}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{paper.Duration} mins</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{paper.Maximum_Marks} marks</span>
                  </div>
                </div>

                {/* Exam Type Pill */}
                <div className="mt-3">
                  <span className="inline-block text-[11px] font-semibold text-slate-600 bg-slate-50 px-2.5 py-0.5 rounded border border-slate-200">
                    {paper.Examination_Type}
                  </span>
                </div>

                {/* Card Actions: View Questions & PDF */}
                <div className="mt-5 pt-3 border-t border-slate-100 flex flex-col gap-2 mt-auto">
                  {/* Primary CTA: View Questions */}
                  <Link
                    href={`/papers/${paper.Paper_ID}`}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 shadow-sm transition group/btn"
                  >
                    <FileText className="w-4 h-4 text-indigo-200" />
                    <span>View Questions</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-auto group-hover/btn:translate-x-1 transition duration-150" />
                  </Link>

                  {/* Secondary Actions: View or Download PDF */}
                  {paper.PDF_URL ? (
                    <div className="flex gap-2">
                      <a
                        href={paper.PDF_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                        <span>View PDF</span>
                      </a>
                      <a
                        href={paper.PDF_URL}
                        download
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition"
                      >
                        <Download className="w-3.5 h-3.5 text-slate-500" />
                        <span>Download</span>
                      </a>
                    </div>
                  ) : (
                    <p className="rounded-lg bg-amber-50 px-3 py-2 text-center text-xs font-medium text-amber-800 border border-amber-200">
                      PDF not linked yet
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 py-6 text-center text-xs text-slate-500 mt-auto">
        <p className="font-semibold text-slate-600">PaperQ · Academic Previous Year Question Paper Management Portal & AI Copilot</p>
        <p className="mt-1 text-slate-400">JK Lakshmipat University · Department of Computer Science & Engineering</p>
      </footer>
    </div>
  );
}
