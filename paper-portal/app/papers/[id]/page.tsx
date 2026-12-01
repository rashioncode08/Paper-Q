export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import db from "@/lib/db";
import { resolvePdfUrl, FALLBACK_PAPERS, FALLBACK_QUESTIONS } from "@/lib/paperUtils";
import { Paper, Question, SubPart } from "@/lib/types";
import { StudyRoomClient } from "@/components/StudyRoomClient";

export default async function PaperQuestionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const paperId = Number(id);

  if (!Number.isInteger(paperId) || paperId < 1) {
    notFound();
  }

  let paper: Paper | undefined;
  let questions: Question[] = [];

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

    // 2. Fetch paper joined with subject, course, institute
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
       FROM QUESTION_PAPER qp
       JOIN SUBJECT s ON qp.Subject_Code = s.Subject_Code
       JOIN COURSE c ON qp.Course_ID = c.Course_ID
       JOIN INSTITUTE i ON c.Institute_ID = i.Institute_ID
       WHERE qp.Paper_ID = ?`,
      [paperId]
    );

    const papers = paperRows as Paper[];
    if (papers.length > 0) {
      paper = {
        ...papers[0],
        PDF_URL: resolvePdfUrl(papers[0].Subject_Code, papers[0].PDF_URL),
      };

      // 3. Fetch questions
      const [questionRows] = await db.execute(
        `SELECT Paper_ID, Question_Number, Question_Text, Marks, Difficulty_Level
         FROM QUESTION
         WHERE Paper_ID = ?
         ORDER BY Question_Number ASC`,
        [paperId]
      );

      // 4. Fetch subparts
      const [subPartRows] = await db.execute(
        `SELECT Paper_ID, Question_Number, Sub_Part_Number, Sub_Part_Text, Marks
         FROM SUB_PART
         WHERE Paper_ID = ?
         ORDER BY Question_Number ASC, Sub_Part_Number ASC`,
        [paperId]
      );

      const rawQuestions = questionRows as Question[];
      const subParts = subPartRows as (SubPart & { Paper_ID: number; Question_Number: number })[];

      questions = rawQuestions.map((q) => {
        const relatedParts = subParts.filter(
          (sp) => sp.Paper_ID === q.Paper_ID && sp.Question_Number === q.Question_Number
        );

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
    }
  } catch (dbError) {
    console.warn(`Database connection unavailable for Paper ID ${paperId}, loading verified fallback:`, dbError);
  }

  // Graceful fallback to verified seed data if DB was offline
  if (!paper) {
    paper = FALLBACK_PAPERS.find((p) => p.Paper_ID === paperId);
    if (!paper) {
      notFound();
    }
    questions = FALLBACK_QUESTIONS[paperId] || [];
  }

  return <StudyRoomClient paper={paper} questions={questions} />;
}
