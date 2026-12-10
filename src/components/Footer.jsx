import { Cloud, Lock, Server } from 'lucide-react';
import { AWS_CONFIG } from '../config/awsConfig';

export default function Footer({ onSelectTab }) {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Cloud className="h-4 w-4 text-indigo-600" />
              Serverless Image Resizer Using AWS
            </div>
            <p className="mt-1 text-xs text-slate-500">
              BCA Academic Project • Event-driven image optimization with S3, Lambda (Python 3.12 +
              Pillow), and CloudFront ({AWS_CONFIG.region}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-1 border border-slate-200">
              <Lock className="h-3.5 w-3.5 text-indigo-600" />
              Private S3 + Pre-Signed Upload
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-1 border border-slate-200">
              <Server className="h-3.5 w-3.5 text-blue-600" />
              {AWS_CONFIG.lambdaFunctionDisplay}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5 text-xs text-slate-500">
          <p>Built with React, Vite, Tailwind CSS, and AWS Serverless Architecture.</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onSelectTab('resizer')}
              className="hover:text-indigo-600 transition-colors"
            >
              Resizer
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('how-it-works')}
              className="hover:text-indigo-600 transition-colors"
            >
              Architecture
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('project-info')}
              className="hover:text-indigo-600 transition-colors"
            >
              Documentation
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('about')}
              className="hover:text-indigo-600 transition-colors"
            >
              About
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
