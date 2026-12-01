export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { resolvePdfUrl, FALLBACK_PAPERS } from "@/lib/paperUtils";
import { Paper } from "@/lib/types";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim().toLowerCase() || "";
  const course = searchParams.get("course")?.trim() || "";
  const semester = searchParams.get("semester")?.trim() || "";
  const institute = searchParams.get("institute")?.trim() || "";

  try {
    // 1. Check if PDF_URL column exists in the database
    let hasPdfUrlColumn = false;
    try {
      const [colRows] = await db.execute(
        "SHOW COLUMNS FROM QUESTION_PAPER LIKE 'PDF_URL'"
      );
      hasPdfUrlColumn = Array.isArray(colRows) && (colRows as unknown[]).length > 0;
    } catch {
      hasPdfUrlColumn = false;
    }

    // 2. Build parameterized query
    const selectFields = `
      qp.Paper_ID,
      qp.Academic_Year,
      qp.Semester,
      qp.Examination_Type,
      qp.Examination_Date,
      qp.Maximum_Marks,
      qp.Duration,
      ${hasPdfUrlColumn ? "qp.PDF_URL," : "NULL AS PDF_URL,"}
      s.Subject_Code,
      s.Subject_Name,
      c.Course_Name,
      i.Institute_Name
    `;

    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (course && course !== "All") {
      conditions.push("c.Course_Name = ?");
      params.push(course);
    }

    if (semester && semester !== "All") {
      conditions.push("qp.Semester = ?");
      params.push(semester);
    }

    if (institute && institute !== "All") {
      conditions.push("i.Institute_Name = ?");
      params.push(institute);
    }

    if (search) {
      const wildcard = `%${search}%`;
      conditions.push(
        "(LOWER(s.Subject_Name) LIKE ? OR LOWER(s.Subject_Code) LIKE ? OR LOWER(c.Course_Name) LIKE ? OR LOWER(qp.Academic_Year) LIKE ? OR LOWER(qp.Examination_Type) LIKE ?)"
      );
      params.push(wildcard, wildcard, wildcard, wildcard, wildcard);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const sql = `
      SELECT ${selectFields}
      FROM QUESTION_PAPER AS qp
      JOIN SUBJECT AS s ON qp.Subject_Code = s.Subject_Code
      JOIN COURSE AS c ON qp.Course_ID = c.Course_ID
      JOIN INSTITUTE AS i ON c.Institute_ID = i.Institute_ID
      ${whereClause}
      ORDER BY qp.Academic_Year DESC, s.Subject_Name ASC
    `;

    const [rows] = await db.execute(sql, params);
    const rawPapers = rows as Paper[];

    // Ensure PDF URLs are resolved against static files if null in DB
    const papers: Paper[] = rawPapers.map((p) => ({
      ...p,
      PDF_URL: resolvePdfUrl(p.Subject_Code, p.PDF_URL),
    }));

    // Extract unique filter lists for UI chips
    const [allMetaRows] = await db.query(`
      SELECT DISTINCT c.Course_Name, qp.Semester, i.Institute_Name
      FROM QUESTION_PAPER qp
      JOIN COURSE c ON qp.Course_ID = c.Course_ID
      JOIN INSTITUTE i ON c.Institute_ID = i.Institute_ID
    `);

    const metaList = allMetaRows as { Course_Name: string; Semester: string; Institute_Name: string }[];
    const courses = [...new Set(metaList.map((m) => m.Course_Name))].filter(Boolean).sort();
    const semesters = [...new Set(metaList.map((m) => m.Semester))].filter(Boolean).sort();
    const institutes = [...new Set(metaList.map((m) => m.Institute_Name))].filter(Boolean).sort();

    return NextResponse.json({
      success: true,
      count: papers.length,
      papers,
      filters: {
        courses,
        semesters,
        institutes,
      },
      source: "database",
    });
  } catch (error) {
    console.warn("Database unavailable, falling back to verified seed papers:", error);

    // Fallback: Filter fallback papers safely in-memory so UI remains 100% functional
    let filtered = FALLBACK_PAPERS;
    if (course && course !== "All") {
      filtered = filtered.filter((p) => p.Course_Name === course);
    }
    if (semester && semester !== "All") {
      filtered = filtered.filter((p) => p.Semester === semester);
    }
    if (institute && institute !== "All") {
      filtered = filtered.filter((p) => p.Institute_Name === institute);
    }
    if (search) {
      filtered = filtered.filter((p) =>
        [p.Subject_Name, p.Subject_Code, p.Course_Name, p.Academic_Year, p.Examination_Type].some((val) =>
          val.toLowerCase().includes(search)
        )
      );
    }

    const courses = [...new Set(FALLBACK_PAPERS.map((p) => p.Course_Name))].sort();
    const semesters = [...new Set(FALLBACK_PAPERS.map((p) => p.Semester))].sort();
    const institutes = [...new Set(FALLBACK_PAPERS.map((p) => p.Institute_Name))].sort();

    return NextResponse.json({
      success: true,
      count: filtered.length,
      papers: filtered,
      filters: {
        courses,
        semesters,
        institutes,
      },
      source: "fallback",
      dbStatus: "offline_or_not_configured",
    });
  }
}
