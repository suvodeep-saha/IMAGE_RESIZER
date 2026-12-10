import {
  Target,
  AlertTriangle,
  Lightbulb,
  Layers,
  Sparkles,
  TrendingUp,
  Rocket,
} from 'lucide-react';

const TECH_STACK = [
  { category: 'Frontend', items: ['React.js 18', 'Vite', 'Tailwind CSS', 'JavaScript (ES6+)', 'Lucide React'] },
  { category: 'Cloud & Serverless', items: ['Amazon S3 (Private Buckets)', 'AWS Lambda (Python 3.12)', 'Pillow Imaging Library', 'Amazon CloudFront CDN', 'AWS IAM & API Gateway'] },
];

const KEY_FEATURES = [
  'Drag-and-drop & file browser upload supporting JPG, JPEG, and PNG (up to 5 MB)',
  'Secure pre-signed S3 upload architecture with zero exposed AWS secret keys',
  'Automatic aspect-ratio-preserving resize (max 800 × 800 px) with JPEG Q85 & PNG optimization',
  'Real-time upload progress bar and live Lambda completion polling',
  'Side-by-side and interactive slider before-and-after image comparison',
  'Exact byte-size savings calculation and one-click optimized image download',
];

const SERVERLESS_BENEFITS = [
  {
    title: 'Zero Server Maintenance',
    detail: 'No EC2 virtual machines to patch, monitor, or scale manually.',
  },
  {
    title: 'Automatic Scaling',
    detail: 'AWS Lambda scales seamlessly from 1 image upload to thousands concurrently.',
  },
  {
    title: 'Pay-Per-Execution Cost',
    detail: 'Compute charges apply only for the milliseconds Lambda runs—idle time costs nothing.',
  },
  {
    title: 'High Availability & Edge Speed',
    detail: 'S3 provides 99.999999999% durability and CloudFront caches assets globally.',
  },
];

const FUTURE_IMPROVEMENTS = [
  'User-selectable preset dimensions (e.g., thumbnail 150×150, medium 800×800, HD 1280×1280)',
  'WebP and AVIF next-gen format conversion for even greater compression',
  'Batch multi-image upload queue with ZIP archive download',
  'Automatic S3 Lifecycle expiration rules to clean up temporary uploaded files after 24 hours',
];

export default function ProjectInfo() {
  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 border border-blue-200">
          <Layers className="h-3.5 w-3.5" />
          Academic Documentation
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Project Information
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Comprehensive overview of the objectives, problem statement, proposed serverless solution,
          technology stack, and future roadmap for the Serverless Image Resizer Using AWS.
        </p>
      </div>

      {/* Objective, Problem Statement, Proposed Solution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Target className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">Project Objective</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            To design and implement a secure, scalable, and cost-efficient web application that
            automatically resizes and optimizes uploaded images using AWS serverless technologies,
            demonstrating practical cloud engineering principles.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">Problem Statement</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Unoptimized high-resolution images slow down websites, waste bandwidth, and degrade user
            experience. Traditional image-processing backends require always-on servers that sit
            idle most of the time, increasing hosting costs and operational complexity.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Lightbulb className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">Proposed Solution</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Use a React frontend paired with short-lived S3 pre-signed URLs so uploads go directly
            to a private S3 bucket. S3 events trigger AWS Lambda (Python 3.12 + Pillow) to resize
            and compress images on demand, serving results securely via Amazon CloudFront.
          </p>
        </div>
      </div>

      {/* Technologies Used & Key Features */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-slate-900">Technologies Used</h2>
          <div className="mt-4 space-y-5">
            {TECH_STACK.map((group) => (
              <div key={group.category}>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {group.category}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {group.items.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">Key Features</h2>
          </div>
          <ul className="mt-4 space-y-2.5">
            {KEY_FEATURES.map((feature) => (
              <li key={feature} className="flex items-start gap-2.5 text-sm text-slate-600">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Benefits & Future Improvements */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-bold text-slate-900">Benefits of Serverless Architecture</h2>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {SERVERLESS_BENEFITS.map((item) => (
              <div key={item.title} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <h3 className="text-xs font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="flex items-center gap-2">
            <Rocket className="h-5 w-5 text-violet-600" />
            <h2 className="text-lg font-bold text-slate-900">Future Improvements</h2>
          </div>
          <ul className="mt-4 space-y-3">
            {FUTURE_IMPROVEMENTS.map((item, idx) => (
              <li
                key={item}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm text-slate-600"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-violet-100 text-xs font-bold text-violet-700">
                  {idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
