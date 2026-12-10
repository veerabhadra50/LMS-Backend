/**
 * SM-LMS Full Course Seed Script
 * Inserts both curriculums with all modules and lessons
 * Run: node scripts/seed-courses.js
 */
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const sb = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const ADMIN_ID = '491e0cd8-bbb6-43d7-8b11-21c3cb6753ea';

// ============================================================
// CURRICULUM DATA
// ============================================================
const PROGRAMS = [

  // ──────────────────────────────────────────────────────────
  // PROGRAM 1: AI Software Development
  // ──────────────────────────────────────────────────────────
  {
    program: 'AI Software Development',
    modules: [
      {
        module: '1', name: 'Python & JavaScript',
        lessons: [
          { num: '1.1', title: 'Installation and Setup' },
          { num: '2.1', title: 'Programming Constructs (Syntax, Comments, Indentation)' },
          { num: '2.2', title: 'Variables, Data Types & Operators' },
          { num: '2.3', title: 'Strings' },
          { num: '2.4', title: 'Lists' },
          { num: '2.5', title: 'Tuples' },
          { num: '2.6', title: 'Dictionaries' },
          { num: '2.7', title: 'Sets' },
          { num: '2.8', title: 'Control Structures (if, elif, else, Loops)' },
          { num: '3.1', title: 'Functions' },
          { num: '3.2', title: 'Python Modules & Standard Library' },
          { num: '4.1', title: 'Exception Handling' },
          { num: '4.2', title: 'File Handling' },
          { num: '4.3', title: 'Object-Oriented Programming (OOP)' },
          { num: '5.1', title: 'Introduction to JavaScript and Environment Setup' },
          { num: '5.2', title: 'JavaScript Fundamentals' },
          { num: '5.3', title: 'Strings (JavaScript)' },
          { num: '5.4', title: 'Sets (JavaScript)' },
          { num: '5.5', title: 'Control Structures (JavaScript)' },
          { num: '5.6', title: 'Functions (JavaScript)' },
          { num: '5.7', title: 'JavaScript Standard Library' },
          { num: '5.8', title: 'Exception Handling (JavaScript)' },
          { num: '5.9', title: 'File Handling (JavaScript)' },
          { num: '5.10', title: 'Introduction to Object-Oriented Programming (OOP) – JS' },
          { num: '6.1', title: 'Git and GitHub' },
          { num: '7.1', title: 'Introduction to the Web, HTTP, REST APIs & JSON' },
        ],
      },
      {
        module: '2', name: 'Web UI & React.js',
        lessons: [
          { num: '1.1', title: 'Web UI Foundation – Theory' },
          { num: '2.1', title: 'React.js Fundamentals' },
          { num: '3.1', title: 'Next.js Fundamentals' },
        ],
      },
      {
        module: '3', name: 'Generative AI & Prompt Engineering',
        lessons: [
          { num: '3.1', title: 'How LLMs Work: Tokens, Context & Model Families' },
          { num: '3.2', title: 'Prompt Engineering Core: Zero-Shot, Few-Shot, Chain-of-Thought & System Prompts' },
          { num: '3.3', title: 'Advanced Prompting & Structured Outputs' },
          { num: '3.4', title: 'Building with LLM APIs (Paid + Local/Open-Source Models)' },
          { num: '3.5', title: 'Building AI Web Apps with Streamlit' },
        ],
      },
      {
        module: '4', name: 'RAG, Embeddings & Vector Search',
        lessons: [
          { num: '4.1', title: 'RAG Fundamentals' },
          { num: '4.2', title: 'RAG Evaluation (RAGAS)' },
        ],
      },
      {
        module: '5', name: 'Agentic AI – Tools, Reasoning & Multi-Agent Systems',
        lessons: [
          { num: '5.1', title: 'Agent Foundations: The Agent Loop & ReAct' },
          { num: '5.2', title: 'LangChain Fundamentals' },
          { num: '5.3', title: 'LangGraph Fundamentals' },
          { num: '5.4', title: 'Multi-Agent Orchestration' },
        ],
      },
      {
        module: '6', name: 'MCP & Production AI Frameworks (Code + No-Code)',
        lessons: [
          { num: '6.1', title: 'MCP Foundations' },
          { num: '6.2', title: 'Building MCP Servers' },
          { num: '6.3', title: 'Building MCP Clients' },
          { num: '6.4', title: 'FastAPI for MCP' },
          { num: '6.5', title: 'Streamlit UI + Full Project' },
          { num: '6.6', title: 'No-Code Automation with n8n' },
        ],
      },
      {
        module: '7', name: 'AI-Assisted Developer Workflow',
        lessons: [
          { num: '7.1', title: 'AI Pair Programming' },
        ],
      },
      {
        module: '8', name: 'Production MLOps & LLMOps',
        lessons: [
          { num: '8.1', title: 'Docker Foundations' },
          { num: '8.2', title: 'CI/CD with GitHub Actions' },
          { num: '8.3', title: 'Evaluation & Testing in Production' },
          { num: '8.4', title: 'Security, Guardrails & Responsible AI' },
          { num: '8.5', title: 'Cloud Deployment' },
        ],
      },
    ],
  },

  // ──────────────────────────────────────────────────────────
  // PROGRAM 2: AWS & Cloud Computing
  // ──────────────────────────────────────────────────────────
  {
    program: 'AWS & Cloud Computing',
    modules: [
      {
        module: '1', name: 'Programming Foundations – Python & JavaScript',
        lessons: [
          { num: '1.1', title: 'Installation and Setup' },
          { num: '2.1', title: 'Programming Constructs (Syntax, Comments, Indentation)' },
          { num: '2.2', title: 'Variables, Data Types & Operators' },
          { num: '2.3', title: 'Strings' },
          { num: '2.4', title: 'Lists' },
          { num: '2.5', title: 'Tuples' },
          { num: '2.6', title: 'Dictionaries' },
          { num: '2.7', title: 'Sets' },
          { num: '2.8', title: 'Control Structures (if, elif, else, Loops)' },
        ],
      },
      {
        module: '2', name: 'AWS Certified Cloud Practitioner',
        lessons: [
          { num: '2.1', title: 'Introduction to AWS' },
          { num: '2.2', title: 'Management, Application, Analytics & Machine Learning Services Overview' },
          { num: '2.3', title: 'AWS Pricing, Free Tier, Static Hosting & EC2' },
        ],
      },
      {
        module: '3', name: 'AWS Associate Core Knowledge',
        lessons: [
          { num: '3.1', title: 'Core Compute – Deep Dive' },
          { num: '3.2', title: 'Storage & Databases' },
          { num: '3.3', title: 'Networking & Content Delivery' },
          { num: '3.4', title: 'Infrastructure as Code (IaC)' },
          { num: 'A1',  title: 'Assignment 1: Shared Notes API on ECS with EFS' },
          { num: 'A2',  title: 'Assignment 2: Build a Custom VPC with Bastion Host and NAT Gateway on AWS' },
          { num: 'A3',  title: 'Assignment 3: Secure Multi-Tier Employee Portal' },
        ],
      },
      {
        module: '4', name: 'AWS Solutions Architect',
        lessons: [
          { num: '4.1', title: 'Architecture Design Principles & AWS Well-Architected Framework' },
          { num: '4.2', title: 'Networking Essentials: Route 53 & Advanced VPC' },
          { num: '4.3', title: 'Load Balancing (ELB, ALB & NLB)' },
          { num: '4.4', title: 'Auto Scaling & ElastiCache' },
          { num: '4.5', title: 'Data Security, Encryption on AWS & Serverless Architectures' },
        ],
      },
      {
        module: '5', name: 'AWS Developer',
        lessons: [
          { num: '5.1', title: 'AWS SDK & Developer Tooling: Cloud9, X-Ray' },
          { num: '5.2', title: 'Application Integration: SQS, SNS & DynamoDB' },
          { num: '5.3', title: 'DynamoDB & ElastiCache Programming' },
          { num: '5.4', title: 'Serverless Development: Lambda, Step Functions, SAM & CI/CD' },
        ],
      },
      {
        module: '6', name: 'AWS SysOps Administrator',
        lessons: [
          { num: '6.1', title: 'Operations Essentials: CloudTrail, CloudWatch, Route 53, Backup & Recovery' },
          { num: '6.2', title: 'EC2 Auto Scaling, ELB, ALB, NLB & ElastiCache Operations' },
          { num: '6.3', title: 'Security Operations: Encryption, KMS, Cognito & API Gateway' },
          { num: '6.4', title: 'Monitoring & Troubleshooting: EC2, ELB, RDS & Lambda' },
        ],
      },
      {
        module: '7', name: 'AWS AI Practitioner',
        lessons: [
          { num: '7.1', title: 'Introduction to AI on AWS: Infrastructure & Technology' },
          { num: '7.2', title: 'AI Use Cases, ML Development Lifecycle & Generative AI Optimisation' },
          { num: '7.3', title: 'Responsible AI, Security, Compliance & Governance' },
          { num: '7.4', title: 'Vector Databases, Embeddings & Model Evaluation/Optimisation' },
        ],
      },
    ],
  },
];

// ============================================================
// SEED FUNCTION
// ============================================================
async function seed() {
  console.log('\n🌱 SM-LMS Course Seeder\n' + '━'.repeat(50));

  let totalCourses = 0;
  let totalLessons = 0;

  for (const program of PROGRAMS) {
    console.log(`\n📦 Program: ${program.program}`);
    let moduleOrder = 0;

    for (const mod of program.modules) {
      moduleOrder++;

      // Create course row (one course = one module)
      const { data: course, error: courseErr } = await sb
        .from('courses')
        .insert({
          title:         `${program.program} — Module ${mod.module}: ${mod.name}`,
          description:   `Module ${mod.module} of the ${program.program} program. Covers: ${mod.lessons.map(l => l.title).slice(0, 3).join(', ')}${mod.lessons.length > 3 ? '...' : ''}`,
          created_by:    ADMIN_ID,
          is_published:  true,
          program_name:  program.program,
          module_number: mod.module,
          module_name:   mod.name,
          sort_order:    moduleOrder,
        })
        .select('id')
        .single();

      if (courseErr) {
        console.log(`  ❌ Module ${mod.module}: ${courseErr.message}`);
        continue;
      }

      totalCourses++;
      console.log(`  ✅ Module ${mod.module}: ${mod.name} (${mod.lessons.length} lessons)`);

      // Insert lessons as course_materials
      let lessonOrder = 0;
      for (const lesson of mod.lessons) {
        lessonOrder++;
        const { error: matErr } = await sb.from('course_materials').insert({
          course_id:     course.id,
          title:         `${lesson.num} — ${lesson.title}`,
          material_type: 'video',
          s3_key:        `placeholder/${program.program.replace(/\s+/g,'-').toLowerCase()}/module-${mod.module}/lesson-${lesson.num}.mp4`,
          sort_order:    lessonOrder,
          upload_status: 'pending',
          uploaded_by:   ADMIN_ID,
          lesson_number: lesson.num,
          topic_name:    lesson.title,
        });

        if (matErr) {
          console.log(`     ❌ Lesson ${lesson.num}: ${matErr.message}`);
        } else {
          totalLessons++;
        }
      }
    }
  }

  console.log('\n' + '━'.repeat(50));
  console.log(`✅ SEEDING COMPLETE`);
  console.log(`   Programs : ${PROGRAMS.length}`);
  console.log(`   Modules  : ${totalCourses}`);
  console.log(`   Lessons  : ${totalLessons}`);
  console.log('━'.repeat(50) + '\n');
}

seed().catch(console.error);
