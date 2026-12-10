import {
  Cloud,
  Cpu,
  Zap,
  Image as ImageIcon,
  Database,
  Globe,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';
import { AWS_CONFIG } from '../config/awsConfig';

const CONCEPTS_DEMONSTRATED = [
  {
    title: 'Cloud Computing',
    description:
      'Leveraging managed AWS infrastructure in the ap-south-1 (Mumbai) region instead of local hardware.',
    icon: Cloud,
  },
  {
    title: 'Serverless Architecture',
    description:
      'Executing image resizing code on AWS Lambda without provisioning, patching, or maintaining servers.',
    icon: Cpu,
  },
  {
    title: 'Event-Driven Processing',
    description:
      'Triggering compute automatically from Amazon S3 ObjectCreated events the instant a file is uploaded.',
    icon: Zap,
  },
  {
    title: 'Image Optimization',
    description:
      'Using Python 3.12 and Pillow to enforce 800 × 800 px bounds, preserve aspect ratio, and reduce payload size.',
    icon: ImageIcon,
  },
  {
    title: 'Object Storage',
    description:
      'Separating raw uploads and processed outputs into private Amazon S3 buckets with IAM access policies.',
    icon: Database,
  },
  {
    title: 'Content Delivery Network',
    description:
      'Serving optimized assets globally through Amazon CloudFront with low latency and private origin access.',
    icon: Globe,
  },
];

export default function AboutProject() {
  return (
    <section className="space-y-8">
      {/* Academic Overview Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          <GraduationCap className="h-3.5 w-3.5" />
          BCA Academic Project
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          About This Project
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          <strong>Serverless Image Resizer Using AWS</strong> is a Bachelor of Computer Applications
          (BCA) academic project designed to demonstrate real-world, production-style cloud
          architecture. Every upload performed on this website connects directly to live AWS cloud
          resources—combining a modern React frontend with secure, event-driven backend automation.
        </p>
      </div>

      {/* 6 Core Cloud Concepts Grid */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <h2 className="text-xl font-bold text-slate-900">Core Concepts Demonstrated</h2>
        <p className="mt-1 text-sm text-slate-500">
          Key cloud engineering and software design principles showcased in this implementation.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CONCEPTS_DEMONSTRATED.map((concept) => {
            const Icon = concept.icon;
            return (
              <div
                key={concept.title}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-5 transition-colors hover:border-indigo-200 hover:bg-indigo-50/20"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900">{concept.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {concept.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* AWS Infrastructure Reference Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          <h2 className="text-xl font-bold text-slate-900">Connected AWS Infrastructure</h2>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Public resource identifiers integrated into this demonstration (all S3 buckets remain
          strictly private).
        </p>

        <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
          <dl className="divide-y divide-slate-200 text-sm">
            <div className="grid grid-cols-1 gap-1 bg-slate-50/60 px-4 py-3 sm:grid-cols-3 sm:gap-4">
              <dt className="font-semibold text-slate-700">AWS Region</dt>
              <dd className="font-mono text-xs text-slate-800 sm:col-span-2 sm:text-sm">
                {AWS_CONFIG.region} (Mumbai)
              </dd>
            </div>
            <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
              <dt className="font-semibold text-slate-700">Input S3 Bucket (Private)</dt>
              <dd className="font-mono text-xs text-slate-800 sm:col-span-2 sm:text-sm">
                {AWS_CONFIG.inputBucketDisplay}
              </dd>
            </div>
            <div className="grid grid-cols-1 gap-1 bg-slate-50/60 px-4 py-3 sm:grid-cols-3 sm:gap-4">
              <dt className="font-semibold text-slate-700">Output S3 Bucket (Private)</dt>
              <dd className="font-mono text-xs text-slate-800 sm:col-span-2 sm:text-sm">
                {AWS_CONFIG.outputBucketDisplay}
              </dd>
            </div>
            <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-3 sm:gap-4">
              <dt className="font-semibold text-slate-700">AWS Lambda Function</dt>
              <dd className="font-mono text-xs text-slate-800 sm:col-span-2 sm:text-sm">
                {AWS_CONFIG.lambdaFunctionDisplay} (Python 3.12 + Pillow)
              </dd>
            </div>
            <div className="grid grid-cols-1 gap-1 bg-slate-50/60 px-4 py-3 sm:grid-cols-3 sm:gap-4">
              <dt className="font-semibold text-slate-700">CloudFront Distribution</dt>
              <dd className="font-mono text-xs text-slate-800 sm:col-span-2 sm:text-sm">
                {AWS_CONFIG.cloudfrontDistributionDisplay} ({AWS_CONFIG.cloudfrontUrl})
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
