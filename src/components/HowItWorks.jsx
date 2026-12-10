import {
  User,
  Monitor,
  Database,
  Cpu,
  HardDrive,
  Globe,
  ArrowRight,
  Shield,
  Image as ImageIcon,
  CheckCircle2,
} from 'lucide-react';
import { AWS_CONFIG } from '../config/awsConfig';

const ARCHITECTURE_FLOW = [
  {
    title: 'User',
    subtitle: 'Selects image',
    icon: User,
    accent: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  {
    title: 'React Website',
    subtitle: 'Pre-signed upload',
    icon: Monitor,
    accent: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    title: 'S3 Input',
    subtitle: 'Private bucket',
    icon: Database,
    accent: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    title: 'AWS Lambda + Pillow',
    subtitle: 'Python 3.12 resize',
    icon: Cpu,
    accent: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  {
    title: 'S3 Output',
    subtitle: 'resized/ prefix',
    icon: HardDrive,
    accent: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    title: 'CloudFront',
    subtitle: 'Global CDN edge',
    icon: Globe,
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    title: 'User',
    subtitle: 'Preview & download',
    icon: CheckCircle2,
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
];

const WORKFLOW_STEPS = [
  {
    step: 1,
    title: 'User uploads an image through the website',
    description:
      'The user drops or selects a JPG, JPEG, or PNG image (up to 5 MB). The React app validates the format and size, then requests a short-lived pre-signed URL from the backend API.',
  },
  {
    step: 2,
    title: 'Image is stored in the input S3 bucket',
    description: `The browser uploads the original image directly to the private Amazon S3 input bucket (${AWS_CONFIG.inputBucketDisplay}) over HTTPS without exposing any AWS keys.`,
  },
  {
    step: 3,
    title: 'S3 ObjectCreated event triggers AWS Lambda',
    description: `As soon as the file lands in S3, an automatic S3 ObjectCreated notification invokes the ${AWS_CONFIG.lambdaFunctionDisplay} Lambda function—no manual polling server needed.`,
  },
  {
    step: 4,
    title: 'Lambda retrieves the original image',
    description:
      'AWS Lambda uses its IAM execution role to securely read the newly uploaded image object from the private input S3 bucket into memory.',
  },
  {
    step: 5,
    title: 'Pillow resizes and optimizes the image',
    description:
      'Running Python 3.12 with the Pillow imaging library, Lambda scales the image down to fit within 800 × 800 pixels while preserving the original aspect ratio (JPEG quality 85 / optimized PNG).',
  },
  {
    step: 6,
    title: 'Processed image is stored in the output S3 bucket',
    description: `The optimized image is saved into the private output S3 bucket (${AWS_CONFIG.outputBucketDisplay}) under the resized/ key prefix.`,
  },
  {
    step: 7,
    title: 'CloudFront delivers the optimized image',
    description: `Once the backend confirms the output object exists, the frontend loads and displays it from Amazon CloudFront (${AWS_CONFIG.cloudfrontDistributionDisplay}) for fast delivery and download.`,
  },
];

const SERVICE_EXPLANATIONS = [
  {
    name: 'Amazon S3 (Simple Storage Service)',
    role: 'Private Input & Output Object Storage',
    icon: Database,
    color: 'text-blue-600 bg-blue-50',
    beginnerText:
      'Think of S3 as a highly durable cloud hard drive for files (objects). We use two separate private buckets: one for original uploads and one for resized images. Neither bucket is public.',
  },
  {
    name: 'AWS Lambda (Python 3.12 + Pillow)',
    role: 'Serverless Image Processing Engine',
    icon: Cpu,
    color: 'text-violet-600 bg-violet-50',
    beginnerText:
      'Lambda lets us run Python code automatically whenever an event happens—without renting or managing a 24/7 server. Pillow is the Python library that actually resizes and compresses the image.',
  },
  {
    name: 'Amazon CloudFront (CDN)',
    role: 'Fast Global Content Delivery',
    icon: Globe,
    color: 'text-emerald-600 bg-emerald-50',
    beginnerText:
      'CloudFront is a Content Delivery Network that safely serves images from private S3 buckets to users around the world using edge servers closer to their location.',
  },
  {
    name: 'AWS IAM & Pre-Signed URLs',
    role: 'Least-Privilege Security & Access Control',
    icon: Shield,
    color: 'text-indigo-600 bg-indigo-50',
    beginnerText:
      'IAM defines strict permissions for who can access what. Pre-signed URLs give a user temporary permission (valid for 2 minutes) to upload one specific file without sharing AWS secret keys.',
  },
];

export default function HowItWorks() {
  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 border border-indigo-200">
          <ImageIcon className="h-3.5 w-3.5" />
          System Architecture
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          How the AWS Serverless Pipeline Works
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          This application uses an event-driven architecture. Instead of running a dedicated backend
          server 24/7 to process images, AWS services automatically react the moment an image is
          uploaded.
        </p>

        {/* Visual Architecture Flow Diagram */}
        <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:p-6">
          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
            End-to-End Architecture Flow
          </p>

          <div className="flex flex-col items-stretch gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            {ARCHITECTURE_FLOW.map((node, idx) => {
              const Icon = node.icon;
              return (
                <div key={`${node.title}-${idx}`} className="flex flex-col items-center lg:flex-row lg:gap-2">
                  <div
                    className={`flex w-full items-center gap-3 rounded-xl border bg-white p-3 shadow-sm lg:w-auto lg:flex-col lg:px-3.5 lg:py-3 lg:text-center`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${node.accent}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 whitespace-nowrap">
                        {node.title}
                      </p>
                      <p className="text-[11px] text-slate-500 whitespace-nowrap">
                        {node.subtitle}
                      </p>
                    </div>
                  </div>

                  {idx < ARCHITECTURE_FLOW.length - 1 && (
                    <ArrowRight className="my-0.5 h-4 w-4 shrink-0 rotate-90 text-slate-400 lg:my-0 lg:rotate-0" />
                  )}
                </div>
              );
            })}
          </div>

          <p className="mt-4 text-center font-mono text-xs text-slate-500">
            User → React Website → S3 Input → AWS Lambda + Pillow → S3 Output → CloudFront → User
          </p>
        </div>
      </div>

      {/* 7-Step Processing Workflow */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <h2 className="text-xl font-bold text-slate-900">Step-by-Step Workflow</h2>
        <p className="mt-1 text-sm text-slate-500">
          What happens behind the scenes every time you upload an image.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {WORKFLOW_STEPS.map((item) => (
            <div
              key={item.step}
              className="flex gap-4 rounded-xl border border-slate-200 bg-slate-50/40 p-4 transition-colors hover:border-indigo-200 hover:bg-indigo-50/20"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
                {item.step}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Beginner-Friendly Service Explanations */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <h2 className="text-xl font-bold text-slate-900">AWS Services Explained Simply</h2>
        <p className="mt-1 text-sm text-slate-500">
          Beginner-friendly guide to each cloud component used in this project.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {SERVICE_EXPLANATIONS.map((svc) => {
            const Icon = svc.icon;
            return (
              <div
                key={svc.name}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${svc.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{svc.name}</h3>
                    <p className="text-xs font-medium text-slate-500">{svc.role}</p>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{svc.beginnerText}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
