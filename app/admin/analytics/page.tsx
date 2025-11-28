"use client"

import { useState, useEffect } from "react"
import { LayoutWrapper } from "@/components/layout-wrapper"
import {
  BarChart3,
  TrendingUp,
  Users,
  BookOpen,
  Award,
  CheckCircle,
  XCircle,
  Calendar,
  Loader2,
} from "lucide-react"

interface AnalyticsData {
  overview: {
    totalCandidates: number
    totalExams: number
    publishedExams: number
    totalQuestions: number
    totalCourses: number
    totalAttempts: number
    completedAttempts: number
    totalResults: number
    passedResults: number
    totalCertificates: number
  }
  examsByStatus: Array<{ status: string; count: number }>
  examsBySubject: Array<{
    subjectId: number
    subjectName: string
    subjectCode: string
    examCount: number
    attemptCount: number
    avgPercentage: number | null
  }>
  performanceByDepartment: Array<{
    department: string
    studentCount: number
    totalAttempts: number
    totalResults: number
    avgPercentage: number | null
    passCount: number
    failCount: number
  }>
  performanceBySemester: Array<{
    semester: number
    studentCount: number
    totalAttempts: number
    totalResults: number
    avgPercentage: number | null
    passCount: number
    failCount: number
  }>
  questionStats: Array<{
    difficulty: string
    count: number
    avgMarks: number
  }>
  recentActivity: Array<{
    attemptId: number
    examTitle: string
    candidateName: string
    enrollmentNumber: string
    startTime: string
    endTime: string | null
    status: string
    percentage: number | null
    resultStatus: string | null
  }>
  courseEnrollmentStats: Array<{
    courseId: number
    courseCode: string
    courseName: string
    semester: number
    department: string
    totalEnrollments: number
    activeEnrollments: number
    assignedExams: number
  }>
  topPerformers: Array<{
    candidateId: number
    name: string
    enrollmentNumber: string
    department: string
    semester: number
    examsCompleted: number
    avgPercentage: number
    passCount: number
    certificatesEarned: number
  }>
  passFailRates: Array<{
    date: string
    totalResults: number
    passCount: number
    failCount: number
    avgPercentage: number
  }>
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    fetchAnalytics()
  }, [])

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem("authToken")
      const response = await fetch("/api/admin/analytics", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error?.message || "Failed to fetch analytics")
      }

      if (result.success) {
        setData(result.data)
      }
    } catch (err: any) {
      setError(err.message || "Failed to load analytics")
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <LayoutWrapper>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <Loader2 size={48} className="text-indigo-600 mx-auto mb-4 animate-spin" />
            <p className="text-gray-600">Loading analytics...</p>
          </div>
        </div>
      </LayoutWrapper>
    )
  }

  if (error || !data) {
    return (
      <LayoutWrapper>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <XCircle size={48} className="text-red-600 mx-auto mb-4" />
            <p className="text-gray-600">{error || "Failed to load analytics"}</p>
          </div>
        </div>
      </LayoutWrapper>
    )
  }

  const passRate =
    data.overview.totalResults > 0
      ? ((data.overview.passedResults / data.overview.totalResults) * 100).toFixed(1)
      : "0"

  return (
    <LayoutWrapper>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-semibold text-gray-900">Analytics Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            Comprehensive system-wide statistics and performance metrics
          </p>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Students</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">
                  {data.overview.totalCandidates}
                </p>
              </div>
              <div className="p-3 bg-purple-100 rounded-lg">
                <Users className="text-purple-600" size={28} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Exams</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">
                  {data.overview.totalExams}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {data.overview.publishedExams} published
                </p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <BookOpen className="text-blue-600" size={28} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Exam Attempts</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">
                  {data.overview.totalAttempts}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {data.overview.completedAttempts} completed
                </p>
              </div>
              <div className="p-3 bg-teal-100 rounded-lg">
                <BarChart3 className="text-teal-600" size={28} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pass Rate</p>
                <p className="text-3xl font-bold text-green-600 mt-1">{passRate}%</p>
                <p className="text-xs text-gray-500 mt-1">
                  {data.overview.passedResults}/{data.overview.totalResults} passed
                </p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <TrendingUp className="text-green-600" size={28} />
              </div>
            </div>
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Performance by Department */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Performance by Department
            </h2>
            <div className="space-y-3">
              {data.performanceByDepartment.map((dept) => (
                <div key={dept.department} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-gray-900">{dept.department}</h3>
                    <span className="text-sm text-gray-600">
                      {dept.studentCount} students
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Attempts</p>
                      <p className="font-semibold text-gray-900">{dept.totalAttempts}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Avg Score</p>
                      <p className="font-semibold text-gray-900">
                        {dept.avgPercentage?.toFixed(1) || "N/A"}%
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-600">Pass Rate</p>
                      <p className="font-semibold text-green-600">
                        {dept.totalResults > 0
                          ? ((dept.passCount / dept.totalResults) * 100).toFixed(0)
                          : "0"}
                        %
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              {data.performanceByDepartment.length === 0 && (
                <p className="text-center text-gray-500 py-4">No data available</p>
              )}
            </div>
          </div>

          {/* Performance by Semester */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Performance by Semester
            </h2>
            <div className="space-y-3">
              {data.performanceBySemester.map((sem) => (
                <div key={sem.semester} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-gray-900">Semester {sem.semester}</h3>
                    <span className="text-sm text-gray-600">{sem.studentCount} students</span>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Attempts</p>
                      <p className="font-semibold text-gray-900">{sem.totalAttempts}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Avg Score</p>
                      <p className="font-semibold text-gray-900">
                        {sem.avgPercentage?.toFixed(1) || "N/A"}%
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-600">Pass Rate</p>
                      <p className="font-semibold text-green-600">
                        {sem.totalResults > 0
                          ? ((sem.passCount / sem.totalResults) * 100).toFixed(0)
                          : "0"}
                        %
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              {data.performanceBySemester.length === 0 && (
                <p className="text-center text-gray-500 py-4">No data available</p>
              )}
            </div>
          </div>
        </div>

        {/* Exams by Subject */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Exams by Subject</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Subject
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Exams
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Attempts
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Avg Score
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.examsBySubject.map((subject) => (
                  <tr key={subject.subjectId} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-gray-900">{subject.subjectCode}</p>
                        <p className="text-sm text-gray-500">{subject.subjectName}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{subject.examCount}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{subject.attemptCount}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {subject.avgPercentage?.toFixed(1) || "N/A"}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Performers */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Top Performers</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Rank
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Student
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Department
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Exams
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Avg Score
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Certificates
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.topPerformers.map((student, index) => (
                  <tr key={student.candidateId} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 font-semibold">
                        {index + 1}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-gray-900">{student.name}</p>
                        <p className="text-sm text-gray-500">{student.enrollmentNumber}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {student.department} - Sem {student.semester}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {student.examsCompleted}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 text-sm font-semibold text-green-800 bg-green-100 rounded">
                        {student.avgPercentage.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-sm text-gray-900">
                        <Award size={16} className="text-orange-500" />
                        {student.certificatesEarned}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.topPerformers.length === 0 && (
              <p className="text-center text-gray-500 py-8">No data available</p>
            )}
          </div>
        </div>

        {/* Question Bank Stats */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Question Bank Statistics</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.questionStats.map((stat) => (
              <div key={stat.difficulty} className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium text-gray-900 capitalize">{stat.difficulty}</h3>
                  <span className="text-2xl font-bold text-gray-900">{stat.count}</span>
                </div>
                <p className="text-sm text-gray-600">
                  Avg marks: {stat.avgMarks.toFixed(1)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Exam Activity</h2>
          <div className="space-y-3">
            {data.recentActivity.map((activity) => (
              <div
                key={activity.attemptId}
                className="p-4 border border-gray-200 rounded-lg hover:border-indigo-300 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-gray-900">{activity.candidateName}</p>
                      <span className="text-sm text-gray-500">
                        ({activity.enrollmentNumber})
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{activity.examTitle}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Calendar size={14} />
                        {new Date(activity.startTime).toLocaleString()}
                      </span>
                      {activity.percentage !== null && (
                        <span className="font-semibold text-gray-900">
                          Score: {activity.percentage.toFixed(1)}%
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {activity.resultStatus === "pass" && (
                      <CheckCircle size={20} className="text-green-600" />
                    )}
                    {activity.resultStatus === "fail" && (
                      <XCircle size={20} className="text-red-600" />
                    )}
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded-full ${
                        activity.status === "submitted"
                          ? "bg-green-100 text-green-800"
                          : activity.status === "in_progress"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {activity.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {data.recentActivity.length === 0 && (
              <p className="text-center text-gray-500 py-4">No recent activity</p>
            )}
          </div>
        </div>

        {/* Course Enrollment Stats */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Top Courses by Enrollment
          </h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Course
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Department
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Enrollments
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Active
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Exams
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.courseEnrollmentStats.map((course) => (
                  <tr key={course.courseId} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-gray-900">{course.courseCode}</p>
                        <p className="text-sm text-gray-500">{course.courseName}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {course.department} - Sem {course.semester}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {course.totalEnrollments}
                    </td>
                    <td className="px-6 py-4 text-sm text-green-600 font-medium">
                      {course.activeEnrollments}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{course.assignedExams}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.courseEnrollmentStats.length === 0 && (
              <p className="text-center text-gray-500 py-8">No data available</p>
            )}
          </div>
        </div>
      </div>
    </LayoutWrapper>
  )
}
