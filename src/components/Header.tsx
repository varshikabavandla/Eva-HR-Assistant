/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ShieldCheck, Users } from 'lucide-react';

export default function Header() {
  return (
    <header className="border-b border-gray-100 bg-white/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-indigo-500 to-violet-600 text-white p-2.5 rounded-xl shadow-sm">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-sans font-semibold text-gray-900 tracking-tight text-lg leading-tight">
              Eva HR Assistant
            </h1>
            <p className="font-sans text-xs text-indigo-600 font-medium">
              AI Recruitment & Screening Portal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono text-gray-500">
          <span className="flex items-center gap-1 bg-green-50 text-green-700 px-2.5 py-1 rounded-full font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-green-600" />
            Vetted Compliance
          </span>
          <span className="hidden sm:inline-block border-l border-gray-200 h-4 mx-1"></span>
          <span className="hidden sm:inline bg-gray-50 text-gray-600 px-2.5 py-1 rounded-full">
            Active System JDs: 4
          </span>
        </div>
      </div>
    </header>
  );
}
