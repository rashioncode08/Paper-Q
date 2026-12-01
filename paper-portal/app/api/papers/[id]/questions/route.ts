export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import db from "@/lib/db";
import { resolvePdfUrl, FALLBACK_PAPERS, FALLBACK_QUESTIONS } from "@/lib/paperUtils";
import { Paper, Question, SubPart } from "@/lib/types";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const paperId = Number(id);

    if (!Number.isInteger(paperId) || paperId < 1) {
      return NextResponse.json(
        { success: false, message: "Invalid paper ID." },
        { status: 400 }
      );
    }

    try {
      // 1. Check if PDF_URL exists in QUESTION_PAPER
      let hasPdfUrlColumn = false;
      try {
        const [colRows] = await db.execute(
          "SHOW COLUMNS FROM QUESTION_PAPER LIKE 'PDF_URL'"
        );
        hasPdfUrlColumn = Array.isArray(colRows) && (colRows as unknown[]).length > 0;
      } catch {
        hasPdfUrlColumn = false;
      }

      // 2. Fetch Paper Metadata
      const [paperRows] = await db.execute(
        `SELECT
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
        FROM QUESTION_PAPER AS qp
        JOIN SUBJECT AS s ON qp.Subject_Code = s.Subject_Code
        JOIN COURSE AS c ON qp.Course_ID = c.Course_ID
        JOIN INSTITUTE AS i ON c.Institute_ID = i.Institute_ID
        WHERE qp.Paper_ID = ?`,
        [paperId]
      );

      const paperList = paperRows as Paper[];
      if (paperList.length === 0) {
        return NextResponse.json(
          { success: false, message: "Paper not found." },
          { status: 404 }
        );
      }

      const paper = {
        ...paperList[0],
        PDF_URL: resolvePdfUrl(paperList[0].Subject_Code, paperList[0].PDF_URL),
      };

      // 3. Fetch Questions
      const [questionRows] = await db.execute(
        `SELECT Paper_ID, Question_Number, Question_Text, Marks, Difficulty_Level
         FROM QUESTION
         WHERE Paper_ID = ?
         ORDER BY Question_Number ASC`,
        [paperId]
      );

      // 4. Fetch Sub Parts
      const [subPartRows] = await db.execute(
        `SELECT Paper_ID, Question_Number, Sub_Part_Number, Sub_Part_Text, Marks
         FROM SUB_PART
         WHERE Paper_ID = ?
         ORDER BY Question_Number ASC, Sub_Part_Number ASC`,
        [paperId]
      );

      const questions = (questionRows as Question[]).map((q) => {
        const relatedParts = (subPartRows as (SubPart & { Paper_ID: number; Question_Number: number })[]).filter(
          (sp) => sp.Paper_ID === q.Paper_ID && sp.Question_Number === q.Question_Number
        );

        // Assign difficulty level if null
        const diff = q.Difficulty_Level || (Number(q.Marks) <= 2 ? "Easy" : Number(q.Marks) <= 5 ? "Medium" : "Hard");

        return {
          ...q,
          Difficulty_Level: diff as "Easy" | "Medium" | "Hard",
          subParts: relatedParts.map(({ Sub_Part_Number, Sub_Part_Text, Marks }) => ({
            Sub_Part_Number,
            Sub_Part_Text,
            Marks,
          })),
        };
      });

      return NextResponse.json({
        success: true,
        paperId,
        paper,
        count: questions.length,
        questions,
        source: "database",
      });
    } catch (dbError) {
      console.warn(`Database query for paper ${paperId} failed, using verified fallback:`, dbError);

      const fallbackPaper = FALLBACK_PAPERS.find((p) => p.Paper_ID === paperId);
      if (!fallbackPaper) {
        return NextResponse.json(
          { success: false, message: `Paper ID ${paperId} not found.` },
          { status: 404 }
        );
      }

      const fallbackQuestions = FALLBACK_QUESTIONS[paperId] || [];

      return NextResponse.json({
        success: true,
        paperId,
        paper: fallbackPaper,
        count: fallbackQuestions.length,
        questions: fallbackQuestions,
        source: "fallback",
      });
    }
  } catch (error) {
    console.error("Failed to process question request:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error fetching questions." },
      { status: 500 }
    );
  }
}
