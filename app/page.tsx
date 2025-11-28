"use client"

import Link from "next/link"
import { BookOpen, GraduationCap, Users } from "lucide-react"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-6">
            <div
              className="w-16 h-16 rounded-lg flex items-center justify-center shadow-lg"
              style={{ backgroundColor: "#2b6cb0" }}
            >
              <GraduationCap size={32} className="text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-3">
            Vishwakarma Institute of Technology
          </h1>
          <p className="text-xl text-gray-600">Exam Management System</p>
          <p className="text-sm text-gray-500 mt-2">Pune, Maharashtra</p>
        </div>

        {/* Login Options */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Student Login Card */}
          <Link href="/student/login">
            <div className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-all duration-300 cursor-pointer border-2 border-transparent hover:border-blue-500 group">
              <div className="flex flex-col items-center text-center">
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform"
                  style={{ backgroundColor: "#3B82F6" }}
                >
                  <BookOpen size={36} className="text-white" />
                </div>
                <h2 className="text-2xl font-semibold text-gray-900 mb-2">Student Portal</h2>
                <p className="text-gray-600 mb-4">
                  Access your exams, view results, and download certificates
                </p>
                <div className="mt-4 px-6 py-2 bg-blue-50 text-blue-600 rounded-lg font-medium group-hover:bg-blue-100 transition-colors">
                  Login as Student →
                </div>
              </div>
            </div>
          </Link>

          {/* Admin/Faculty Login Card */}
          <Link href="/admin/login">
            <div className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-all duration-300 cursor-pointer border-2 border-transparent hover:border-indigo-500 group">
              <div className="flex flex-col items-center text-center">
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform"
                  style={{ backgroundColor: "#6366F1" }}
                >
                  <Users size={36} className="text-white" />
                </div>
                <h2 className="text-2xl font-semibold text-gray-900 mb-2">Faculty Portal</h2>
                <p className="text-gray-600 mb-4">
                  Manage exams, questions, courses, and view analytics
                </p>
                <div className="mt-4 px-6 py-2 bg-indigo-50 text-indigo-600 rounded-lg font-medium group-hover:bg-indigo-100 transition-colors">
                  Login as Faculty →
                </div>
              </div>
            </div>
          </Link>
        </div>

        {/* Footer */}
        <div className="text-center mt-12 pt-8 border-t border-gray-200">
          <p className="text-sm text-gray-500">
            © 2025 Vishwakarma Institute of Technology, Pune. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  )
}
