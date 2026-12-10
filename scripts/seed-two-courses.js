/**
 * Seeds 2 top-level courses with all topics and placeholder module items
 * Run AFTER restructure-schema.sql is applied
 */
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { autoRefreshToken:false, persistSession:false }});
const ADMIN_ID = '491e0cd8-bbb6-43d7-8b11-21c3cb6753ea';

const COURSES = [
  {
    title: 'AI Software Development',
    description: 'Complete AI developer program covering Python, JavaScript, React, Generative AI, RAG, Agentic AI, MCP, and MLOps.',
    topics: [
      { num:'1', name:'Python & JavaScript', lessons:[
        {n:'1.1',t:'Installation and Setup'},{n:'2.1',t:'Programming Constructs'},{n:'2.2',t:'Variables, Data Types & Operators'},
        {n:'2.3',t:'Strings'},{n:'2.4',t:'Lists'},{n:'2.5',t:'Tuples'},{n:'2.6',t:'Dictionaries'},{n:'2.7',t:'Sets'},
        {n:'2.8',t:'Control Structures'},{n:'3.1',t:'Functions'},{n:'3.2',t:'Python Modules & Standard Library'},
        {n:'4.1',t:'Exception Handling'},{n:'4.2',t:'File Handling'},{n:'4.3',t:'OOP'},
        {n:'5.1',t:'JS Environment Setup'},{n:'5.2',t:'JS Fundamentals'},{n:'5.3',t:'Strings (JS)'},
        {n:'5.4',t:'Sets (JS)'},{n:'5.5',t:'Control Structures (JS)'},{n:'5.6',t:'Functions (JS)'},
        {n:'5.7',t:'JS Standard Library'},{n:'5.8',t:'Exception Handling (JS)'},{n:'5.9',t:'File Handling (JS)'},
        {n:'5.10',t:'OOP (JS)'},{n:'6.1',t:'Git and GitHub'},{n:'7.1',t:'Web, HTTP, REST APIs & JSON'},
      ]},
      { num:'2', name:'Web UI & React.js', lessons:[
        {n:'1.1',t:'Web UI Foundation – Theory'},{n:'2.1',t:'React.js Fundamentals'},{n:'3.1',t:'Next.js Fundamentals'},
      ]},
      { num:'3', name:'Generative AI & Prompt Engineering', lessons:[
        {n:'3.1',t:'How LLMs Work: Tokens, Context & Model Families'},
        {n:'3.2',t:'Prompt Engineering Core: Zero-Shot, Few-Shot, CoT & System Prompts'},
        {n:'3.3',t:'Advanced Prompting & Structured Outputs'},
        {n:'3.4',t:'Building with LLM APIs (Paid + Local/Open-Source)'},
        {n:'3.5',t:'Building AI Web Apps with Streamlit'},
      ]},
      { num:'4', name:'RAG, Embeddings & Vector Search', lessons:[
        {n:'4.1',t:'RAG Fundamentals'},{n:'4.2',t:'RAG Evaluation (RAGAS)'},
      ]},
      { num:'5', name:'Agentic AI – Tools, Reasoning & Multi-Agent Systems', lessons:[
        {n:'5.1',t:'Agent Foundations: The Agent Loop & ReAct'},{n:'5.2',t:'LangChain Fundamentals'},
        {n:'5.3',t:'LangGraph Fundamentals'},{n:'5.4',t:'Multi-Agent Orchestration'},
      ]},
      { num:'6', name:'MCP & Production AI Frameworks', lessons:[
        {n:'6.1',t:'MCP Foundations'},{n:'6.2',t:'Building MCP Servers'},{n:'6.3',t:'Building MCP Clients'},
        {n:'6.4',t:'FastAPI for MCP'},{n:'6.5',t:'Streamlit UI + Full Project'},{n:'6.6',t:'No-Code Automation with n8n'},
      ]},
      { num:'7', name:'AI-Assisted Developer Workflow', lessons:[{n:'7.1',t:'AI Pair Programming'}]},
      { num:'8', name:'Production MLOps & LLMOps', lessons:[
        {n:'8.1',t:'Docker Foundations'},{n:'8.2',t:'CI/CD with GitHub Actions'},
        {n:'8.3',t:'Evaluation & Testing in Production'},{n:'8.4',t:'Security, Guardrails & Responsible AI'},
        {n:'8.5',t:'Cloud Deployment'},
      ]},
    ],
  },
  {
    title: 'AWS & Cloud Computing',
    description: 'Complete AWS certification track covering Cloud Practitioner, Solutions Architect, Developer, SysOps, and AI Practitioner.',
    topics: [
      { num:'1', name:'Programming Foundations – Python & JavaScript', lessons:[
        {n:'1.1',t:'Installation and Setup'},{n:'2.1',t:'Programming Constructs'},{n:'2.2',t:'Variables, Data Types & Operators'},
        {n:'2.3',t:'Strings'},{n:'2.4',t:'Lists'},{n:'2.5',t:'Tuples'},{n:'2.6',t:'Dictionaries'},
        {n:'2.7',t:'Sets'},{n:'2.8',t:'Control Structures'},
      ]},
      { num:'2', name:'AWS Certified Cloud Practitioner', lessons:[
        {n:'2.1',t:'Introduction to AWS'},
        {n:'2.2',t:'Management, Analytics & ML Services Overview'},
        {n:'2.3',t:'AWS Pricing, Free Tier, Static Hosting & EC2'},
      ]},
      { num:'3', name:'AWS Associate Core Knowledge', lessons:[
        {n:'3.1',t:'Core Compute – Deep Dive'},{n:'3.2',t:'Storage & Databases'},
        {n:'3.3',t:'Networking & Content Delivery'},{n:'3.4',t:'Infrastructure as Code (IaC)'},
        {n:'A1',t:'Assignment: Shared Notes API on ECS with EFS'},
        {n:'A2',t:'Assignment: Custom VPC with Bastion Host & NAT Gateway'},
        {n:'A3',t:'Assignment: Secure Multi-Tier Employee Portal'},
      ]},
      { num:'4', name:'AWS Solutions Architect', lessons:[
        {n:'4.1',t:'Architecture Design Principles & Well-Architected Framework'},
        {n:'4.2',t:'Networking: Route 53 & Advanced VPC'},
        {n:'4.3',t:'Load Balancing (ELB, ALB & NLB)'},
        {n:'4.4',t:'Auto Scaling & ElastiCache'},
        {n:'4.5',t:'Data Security, Encryption & Serverless Architectures'},
      ]},
      { num:'5', name:'AWS Developer', lessons:[
        {n:'5.1',t:'AWS SDK & Developer Tooling: Cloud9, X-Ray'},
        {n:'5.2',t:'Application Integration: SQS, SNS & DynamoDB'},
        {n:'5.3',t:'DynamoDB & ElastiCache Programming'},
        {n:'5.4',t:'Serverless: Lambda, Step Functions, SAM & CI/CD'},
      ]},
      { num:'6', name:'AWS SysOps Administrator', lessons:[
        {n:'6.1',t:'CloudTrail, CloudWatch, Route 53, Backup & Recovery'},
        {n:'6.2',t:'EC2 Auto Scaling, ELB, ALB, NLB & ElastiCache'},
        {n:'6.3',t:'Security: Encryption, KMS, Cognito & API Gateway'},
        {n:'6.4',t:'Monitoring & Troubleshooting: EC2, ELB, RDS & Lambda'},
      ]},
      { num:'7', name:'AWS AI Practitioner', lessons:[
        {n:'7.1',t:'Introduction to AI on AWS: Infrastructure & Technology'},
        {n:'7.2',t:'AI Use Cases, ML Lifecycle & Generative AI Optimisation'},
        {n:'7.3',t:'Responsible AI, Security, Compliance & Governance'},
        {n:'7.4',t:'Vector Databases, Embeddings & Model Evaluation'},
      ]},
    ],
  },
];

const ITEM_TYPES = [
  { type: 'ppt',     suffix: 'PPT & Study Materials' },
  { type: 'video',   suffix: 'Video / Live Class Recording' },
  { type: 'project', suffix: 'Project / Assignment' },
];

async function seed() {
  console.log('\n🌱 Seeding 2 Courses with Topics & Module Items\n' + '━'.repeat(55));

  // Clear old data
  await sb.from('module_items').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await sb.from('topics').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await sb.from('courses').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  console.log('🗑  Cleared old data\n');

  for (const course of COURSES) {
    const { data: c, error: ce } = await sb.from('courses')
      .insert({ title: course.title, description: course.description, created_by: ADMIN_ID, is_published: true })
      .select().single();
    if (ce) { console.log('❌ Course:', ce.message); continue; }
    console.log(`\n📘 Course: ${c.title} (${c.id})`);

    for (let ti = 0; ti < course.topics.length; ti++) {
      const topic = course.topics[ti];
      const { data: t, error: te } = await sb.from('topics')
        .insert({ course_id: c.id, title: topic.name, topic_number: topic.num, sort_order: ti + 1, created_by: ADMIN_ID })
        .select().single();
      if (te) { console.log(`  ❌ Topic ${topic.num}:`, te.message); continue; }
      console.log(`  📂 Topic ${topic.num}: ${topic.name}`);

      // For each lesson, create 3 items: PPT → Video → Project
      let itemOrder = 0;
      for (const lesson of topic.lessons) {
        for (const itemDef of ITEM_TYPES) {
          itemOrder++;
          const { error: ie } = await sb.from('module_items').insert({
            topic_id:     t.id,
            item_number:  lesson.n,
            item_type:    itemDef.type,
            title:        `${lesson.n} ${itemDef.suffix} – ${lesson.t}`,
            sort_order:   itemOrder,
            upload_status:'pending',
            uploaded_by:  ADMIN_ID,
          });
          if (ie) console.log(`    ❌ Item ${lesson.n} ${itemDef.type}:`, ie.message);
        }
      }
      console.log(`     ✅ ${topic.lessons.length} lessons × 3 items = ${topic.lessons.length * 3} module items`);
    }
  }

  // Final count
  const { count: cc } = await sb.from('courses').select('*', { count:'exact', head:true });
  const { count: tc } = await sb.from('topics').select('*', { count:'exact', head:true });
  const { count: ic } = await sb.from('module_items').select('*', { count:'exact', head:true });
  console.log('\n' + '━'.repeat(55));
  console.log('✅ DONE');
  console.log('   Courses      :', cc);
  console.log('   Topics       :', tc);
  console.log('   Module Items :', ic);
  console.log('━'.repeat(55) + '\n');
}

seed().catch(console.error);
