# GEMINI Project Context: Paper-Q (Exam Paper & AI Copilot Portal)

> **Context Document for Gemini / AI Assistants**  
> This file provides complete project context, database architecture, API contracts, design specifications, and development rules for the **Paper-Q** project. Read this file first when answering questions or generating code.

---

## 1. Project Overview & Vision

**Paper-Q** is an academic Question Paper Management Portal and AI Copilot developed for JK Lakshmipat University (JKLU). It digitizes previous year question papers (PYQs) and integrates an intelligent assistant serving two distinct personas:

1. **Students (Study & Solve Mode)**:
   - Browse, search, and view question papers by institute, course, subject, and semester.
   - Access digitized individual questions and download original PDF copies.
   - Socratic AI hints that guide students without immediately revealing full answers.
   - Complete step-by-step solutions formatted with KaTeX/LaTeX math rendering.
   - Concept explanations and similar practice questions.

2. **Professors (Exam Studio & Architect Mode)**:
   - Recreate full balanced mock question papers matching real exam structures, mark weightage, and difficulty.
   - Generate question variations (e.g., modifying numerical parameters, context, or code snippets).
   - Tag questions by Bloom's Taxonomy and difficulty levels (`Easy`, `Medium`, `Hard`).
   - Automatically generate marking schemes and evaluation rubrics for grading.
   - Export mock papers to LaTeX (`.tex`), PDF, or Markdown.

---

## 2. Repository Structure

```
C:\PaperQ\
├── GEMINI.md                          # This project context file
├── README.md                          # Repository overview
├── .gitignore                         # Root git ignore rules
├── Q_add.sql                          # Root SQL patch script
├── database/                          # SQL schemas and seed data
│   ├── @script.sql                    # Base schema creation (6 core tables)
│   ├── 1script.sql                    # Initial schema draft with constraints
│   ├── details_add.sql                # Course & Subject inserts (BCA, B.Tech, BBA)
│   ├── Q_add.sql                      # Question paper header inserts
│   └── *_q.sql                        # Individual question seed files (Papers 1-8)
└── paper-portal/                      # Next.js 15 Web Application
    ├── package.json                   # Dependencies (Next.js, React, mysql2, Tailwind)
    ├── next.config.ts                 # Next.js configuration
    ├── tsconfig.json                  # TypeScript configuration
    ├── lib/
    │   └── db.ts                      # MySQL connection pool (mysql2/promise)
    ├── app/
    │   ├── layout.tsx                 # Root layout & font configuration
    │   ├── globals.css                # Global CSS & Tailwind styles
    │   ├── page.tsx                   # Main paper library & search page
    │   ├── api/
    │   │   ├── health/route.ts        # Database health check endpoint
    │   │   ├── papers/route.ts        # Fetch all papers with JOINs
    │   │   └── papers/[id]/questions/ # Fetch questions and subparts for a paper
    │   └── papers/[id]/page.tsx       # Paper detail view & question reader
    └── public/
        └── papers/                    # Original PDF exam papers
            ├── CS1135 Programming-II.pdf
            ├── Cs1227 Game Design And Development.pdf
            ├── IL1104 Accounting.pdf
            ├── linear algebra mid term 2.pdf
            ├── Ma1105; Consumer Behaviour & Brand Management In BFSI.pdf
            ├── Ma1106; Sales In Retail Banking & Insurance.pdf
            ├── Ma1127; Services Marketing.pdf
            └── Me2101 Industrial Safety Management.pdf
```

---

## 3. Database Schema & Architecture

The database is built on **MySQL 8.x** under database name `paper_Q`. It implements the official Chen-notation ER diagram with 6 core entities:

### Entity Relationship Model

```
[INSTITUTE] 1 ──── OFFERS ──── N [COURSE]
                                    │ 1
                                    │
                                 CONTAINS
                                    │
                                    │ N
                                    ▼
[QUESTION_PAPER] N ──── HAS ──── 1 [SUBJECT]
       │ 1
       │
    CONTAINS
       │
       │ N
       ▼
  [QUESTION] 1 ──── HAS ──── 0..N [SUB_PART]
```

### Table Definitions

1. **`INSTITUTE`**
   - `Institute_ID INT PRIMARY KEY AUTO_INCREMENT`
   - `Institute_Name VARCHAR(150) NOT NULL`

2. **`COURSE`**
   - `Course_ID INT PRIMARY KEY AUTO_INCREMENT`
   - `Course_Name VARCHAR(100) NOT NULL` (e.g., 'B.Tech', 'BCA', 'BBA')
   - `Duration INT NOT NULL` (in years)
   - `Institute_ID INT NOT NULL` (FK -> `INSTITUTE.Institute_ID`)

3. **`SUBJECT`**
   - `Subject_Code VARCHAR(20) PRIMARY KEY` (e.g., 'CS1135', 'AS1114')
   - `Subject_Name VARCHAR(150) NOT NULL`
   - `Credits INT NOT NULL`
   - `Course_ID INT NOT NULL` (FK -> `COURSE.Course_ID`)

4. **`QUESTION_PAPER`**
   - `Paper_ID INT PRIMARY KEY AUTO_INCREMENT`
   - `Academic_Year VARCHAR(9) NOT NULL` (e.g., '2023-24')
   - `Semester VARCHAR(30) NOT NULL` (e.g., 'II', 'III', 'V', 'VII (Backlog)')
   - `Examination_Type VARCHAR(50) NOT NULL` (e.g., 'End Term Exam', 'Mid Term II')
   - `Examination_Date DATE NULL`
   - `Maximum_Marks DECIMAL(5,2) NOT NULL`
   - `Duration INT NOT NULL` (in minutes)
   - `PDF_URL VARCHAR(255) NULL` *(Added in patch)*
   - `Subject_Code VARCHAR(20) NOT NULL` (FK -> `SUBJECT.Subject_Code`)
   - `Course_ID INT NOT NULL` (FK -> `COURSE.Course_ID`)

5. **`QUESTION`**
   - `Paper_ID INT NOT NULL` (FK -> `QUESTION_PAPER.Paper_ID` ON DELETE CASCADE)
   - `Question_Number INT NOT NULL`
   - `Question_Text TEXT NOT NULL`
   - `Marks DECIMAL(5,2) NOT NULL`
   - `Difficulty_Level VARCHAR(20) NULL` ('Easy', 'Medium', 'Hard')
   - *PRIMARY KEY*: `(Paper_ID, Question_Number)`

6. **`SUB_PART`**
   - `Paper_ID INT NOT NULL`
   - `Question_Number INT NOT NULL`
   - `Sub_Part_Number VARCHAR(10) NOT NULL` (e.g., 'a', 'b', 'c', '1', '2')
   - `Sub_Part_Text TEXT NOT NULL`
   - `Marks DECIMAL(5,2) NOT NULL`
   - *FOREIGN KEY*: `(Paper_ID, Question_Number)` REFERENCES `QUESTION(Paper_ID, Question_Number)` ON DELETE CASCADE
   - *PRIMARY KEY*: `(Paper_ID, Question_Number, Sub_Part_Number)`

### Crucial Database Notes
- **Missing `PDF_URL` Resolution**: `QUESTION_PAPER` requires `PDF_URL VARCHAR(255)` to link original PDFs in `/public/papers/`.
- **Composite Indexes**: Use `(Course_ID, Semester, Academic_Year)` for paper queries and `(Paper_ID, Question_Number)` for subpart joins.

---

## 4. Current Backend & API Specifications

Database client configuration is located at `paper-portal/lib/db.ts`:
- Uses `mysql2/promise` with connection pooling (`connectionLimit: 10`).
- Environment variables: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`.

### Active Endpoints

#### 1. `GET /api/papers`
Returns all available question papers joined with course, institute, and subject metadata.
- **Response Format**:
  ```json
  {
    "success": true,
    "count": 8,
    "papers": [
      {
        "Paper_ID": 1,
        "Academic_Year": "2023-24",
        "Semester": "III",
        "Examination_Type": "Final Exam",
        "Examination_Date": "2023-12-14",
        "Maximum_Marks": "30.00",
        "Duration": 120,
        "PDF_URL": "/papers/CS1135 Programming-II.pdf",
        "Subject_Code": "CS1135",
        "Subject_Name": "Programming-II",
        "Course_Name": "BCA",
        "Institute_Name": "Institute of Engineering and Technology"
      }
    ]
  }
  ```

#### 2. `GET /api/papers/[id]/questions`
Returns all questions and nested sub-parts for a specific paper.
- **Response Format**:
  ```json
  {
    "success": true,
    "paperId": 1,
    "count": 7,
    "questions": [
      {
        "Paper_ID": 1,
        "Question_Number": 1,
        "Question_Text": "Explain the stages of building a C program...",
        "Marks": "2.00",
        "Difficulty_Level": null,
        "subParts": []
      }
    ]
  }
  ```

---

## 5. UI/UX Design System & Frontend Blueprint

### Theme: "Academic Modern" (Linear / Perplexity Style)
- **Palette**: Slate canvas (`#F8FAFC` light / `#0B0F19` dark), crisp white cards (`#FFFFFF`), primary indigo (`#6366F1`), emerald success/marks (`#10B981`), amber warning/hint (`#F59E0B`).
- **Typography**: Inter / Geist for UI sans-serif, JetBrains Mono for codes/marks, KaTeX for LaTeX equations.
- **Components**: shadcn/ui (Command, Tabs, Badge, Card, Sheet, Accordion).

### Layout & Key Screens
1. **Homepage (`/`)**:
   - Command search bar (`Cmd+K`) supporting instant filtering across courses, semesters, and subjects.
   - Filter chips for Institute (Engineering, Management, Design) and Course (B.Tech, BCA, BBA).
   - High-density paper cards displaying code badges, exam metadata, and dual buttons ("Study Room" vs "Download PDF").

2. **Split-Screen Study Room (`/papers/[id]`)**:
   - **Left Panel (60%)**: Digitized Question Stream with KaTeX math rendering, difficulty pills, marks indicators, and toggleable original PDF reader view.
   - **Right Panel (40%)**: Dual-Persona AI Assistant with an instant switcher:
     - **Student Mode**: Socratic Hint (progressive clues without answers), Step-by-Step LaTeX derivation, Concept breakdown.
     - **Professor Mode**: "Recreate Similar Mock Paper", "Generate Question Variant", Bloom's Taxonomy adjustment, rubric generator, export to `.tex` / PDF.

---

## 6. Guidelines for Gemini / Future Agent Development

When developing or modifying code for Paper-Q, always follow these rules:

1. **Database Integrity**: Never write queries assuming `PDF_URL` exists without verifying the column migration. Always use parameterized queries (`db.execute(sql, [params])`) to prevent SQL injection.
2. **Next.js 15 Conventions**:
   - Params in dynamic routes are asynchronous: `const { id } = await params;` or `context.params`.
   - Keep Server Components for initial static/dynamic data fetching and Client Components (`"use client"`) for interactive state (search, filters, AI copilot chat).
3. **Mathematical Expressions**: Always format formulas using LaTeX syntax `$inline$` or `$$display$$` and ensure KaTeX compatibility.
4. **Performance**: Replace client-side array filtering on `/` with server-side SQL query parameters (`?course=...&search=...`) as dataset scales.
