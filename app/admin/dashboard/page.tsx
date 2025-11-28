"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { LayoutWrapper } from "@/components/layout-wrapper"
import { 
  BookOpen, Users, FileQuestion, Award, TrendingUp, 
  Calendar, CheckCircle, XCircle, Clock, BarChart3 
} from "lucide-react"

interface AdminStats {
  totalExams: number
  publishedExams: number
  draftExams: number
  totalQuestions: number
  totalCandidates: number
  totalAttempts: number
  totalResults: number
  certificatesIssued: number
  averagePassRate: number
  totalSubjects: number
}

interface RecentActivity {
  type: string
  title: string
  description: string
  timestamp: string
}

export default function AdminDashboardPage() {
  const router = useRouter()
  const [stats, setStats] = useState<AdminStats>({
    totalExams: 0,
    publishedExams: 0,
    draftExams: 0,
    totalQuestions: 0,
    totalCandidates: 0,
    totalAttempts: 0,
    totalResults: 0,
    certificatesIssued: 0,
    averagePassRate: 0,
    totalSubjects: 0,
  })
  const [recentExams, setRecentExams] = useState<any[]>([])
  const [recentResults, setRecentResults] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAdminData()

    // Auto-refresh every 30 seconds for real-time monitoring
    const refreshInterval = setInterval(() => {
      fetchAdminData()
    }, 30000)

    return () => clearInterval(refreshInterval)
  }, [])

  const fetchAdminData = async () => {
    try {
      setLoading(true)

      // Fetch all data in parallel
      const [examsRes, questionsRes, candidatesRes, resultsRes, certsRes, subjectsRes] = await Promise.all([
        fetch("/api/exams"),
        fetch("/api/questions?limit=1000"),
        fetch("/api/candidates?limit=1000"),
        fetch("/api/results?limit=1000"),
        fetch("/api/certifications?limit=1000"),
        fetch("/api/subjects"),
      ])

      const [examsData, questionsData, candidatesData, resultsData, certsData, subjectsData] = await Promise.all([
        examsRes.json(),
        questionsRes.json(),
        candidatesRes.json(),
        resultsRes.json(),
        certsRes.json(),
        subjectsRes.json(),
      ])

      const exams = examsData.success ? examsData.data : []
      const questions = questionsData.success ? questionsData.data : []
      const candidates = candidatesData.success ? candidatesData.data : []
      const results = resultsData.success ? resultsData.data : []
      const certificates = certsData.success ? certsData.data : []
      const subjects = subjectsData.success ? subjectsData.data : []

      // Calculate stats
      const publishedExams = exams.filter((e: any) => e.status === "published").length
      const draftExams = exams.filter((e: any) => e.status === "draft").length
      const passedResults = results.filter((r: any) => r.status === "pass").length
      const averagePassRate = results.length > 0 ? (passedResults / results.length) * 100 : 0

      setStats({
        totalExams: exams.length,
        publishedExams,
        draftExams,
        totalQuestions: questions.length,
        totalCandidates: candidates.length,
        totalAttempts: results.length,
        totalResults: results.length,
        certificatesIssued: certificates.length,
        averagePassRate,
        totalSubjects: subjects.length,
      })

      // Set recent exams (last 5)
      setRecentExams(exams.slice(0, 5))

      // Set recent results (last 5)
      setRecentResults(results.slice(0, 5))
    } catch (error) {
      console.error("Error fetching admin data:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <LayoutWrapper>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading admin dashboard...</p>
          </div>
        </div>
      </LayoutWrapper>
    )
  }

  return (
    <LayoutWrapper>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-gray-900">Admin Dashboard</h1>
            <p className="text-sm text-gray-500 mt-1">Welcome, Faculty! Manage your examination system</p>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/api/admin/export/results"
              download
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 text-sm font-medium"
            >
              <BarChart3 size={16} />
              Export Results
            </a>
            <div className="flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-200 rounded-lg">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-green-700 font-medium">Live Updates Active</span>
            </div>
          </div>
        </div>

        {/* Real-time Monitoring Banner */}
        <div className="card bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div>
                <p className="text-xs text-gray-600 uppercase font-medium">Active Sessions</p>
                <p className="text-2xl font-bold text-blue-600">{stats.totalAttempts}</p>
              </div>
              <div className="h-12 w-px bg-gray-300"></div>
              <div>
                <p className="text-xs text-gray-600 uppercase font-medium">Recent Submissions</p>
                <p className="text-2xl font-bold text-purple-600">{recentResults.length}</p>
              </div>
              <div className="h-12 w-px bg-gray-300"></div>
              <div>
                <p className="text-xs text-gray-600 uppercase font-medium">Pass Rate Today</p>
                <p className="text-2xl font-bold text-green-600">{stats.averagePassRate.toFixed(0)}%</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500">Last updated</p>
              <p className="text-sm font-medium text-gray-700">{new Date().toLocaleTimeString()}</p>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Exams</p>
                <p className="text-3xl font-bold text-blue-600 mt-1">{stats.totalExams}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {stats.publishedExams} published, {stats.draftExams} draft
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
                <p className="text-sm text-gray-600">Total Students</p>
                <p className="text-3xl font-bold text-purple-600 mt-1">{stats.totalCandidates}</p>
                <p className="text-xs text-gray-500 mt-1">Registered candidates</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-lg">
                <Users className="text-purple-600" size={28} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Question Bank</p>
                <p className="text-3xl font-bold text-green-600 mt-1">{stats.totalQuestions}</p>
                <p className="text-xs text-gray-500 mt-1">Available questions</p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <FileQuestion className="text-green-600" size={28} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Certificates</p>
                <p className="text-3xl font-bold text-orange-600 mt-1">{stats.certificatesIssued}</p>
                <p className="text-xs text-gray-500 mt-1">Issued to students</p>
              </div>
              <div className="p-3 bg-orange-100 rounded-lg">
                <Award className="text-orange-600" size={28} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Exam Attempts</p>
                <p className="text-3xl font-bold text-teal-600 mt-1">{stats.totalAttempts}</p>
                <p className="text-xs text-gray-500 mt-1">Total submissions</p>
              </div>
              <div className="p-3 bg-teal-100 rounded-lg">
                <Clock className="text-teal-600" size={28} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pass Rate</p>
                <p className="text-3xl font-bold text-green-600 mt-1">{stats.averagePassRate.toFixed(0)}%</p>
                <p className="text-xs text-gray-500 mt-1">Overall success rate</p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <TrendingUp className="text-green-600" size={28} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Subjects</p>
                <p className="text-3xl font-bold text-indigo-600 mt-1">{stats.totalSubjects}</p>
                <p className="text-xs text-gray-500 mt-1">Active subjects</p>
              </div>
              <div className="p-3 bg-indigo-100 rounded-lg">
                <Calendar className="text-indigo-600" size={28} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Results</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalResults}</p>
                <p className="text-xs text-gray-500 mt-1">Evaluated exams</p>
              </div>
              <div className="p-3 bg-gray-100 rounded-lg">
                <BarChart3 className="text-gray-600" size={28} />
              </div>
            </div>
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Exams */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Recent Exams</h2>
              <button onClick={() => router.push("/admin/exams")} className="text-sm text-blue-600 hover:text-blue-800">
                Manage All
              </button>
            </div>

            {recentExams.length === 0 ? (
              <div className="text-center py-8">
                <BookOpen className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                <p className="text-gray-600">No exams created yet</p>
                <button onClick={() => router.push("/admin/exams")} className="button-primary mt-4">
                  Create First Exam
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {recentExams.map((exam) => (
                  <div key={exam.id} className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-all">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">{exam.title}</h3>
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                          <span>{exam.totalMarks} marks</span>
                          <span className={`px-2 py-1 rounded-full ${
                            exam.status === "published" ? "bg-green-100 text-green-800" :
                            exam.status === "draft" ? "bg-yellow-100 text-yellow-800" :
                            "bg-gray-100 text-gray-800"
                          }`}>
                            {exam.status}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => router.push(`/admin/exams/${exam.id}`)}
                        className="button-secondary text-sm px-3 py-1"
                      >
                        View
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Results */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Recent Results</h2>
              <button onClick={() => router.push("/admin/results")} className="text-sm text-blue-600 hover:text-blue-800">
                View All
              </button>
            </div>

            {recentResults.length === 0 ? (
              <div className="text-center py-8">
                <BarChart3 className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                <p className="text-gray-600">No results yet</p>
                <p className="text-sm text-gray-500 mt-1">Results will appear when students take exams</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentResults.map((result: any) => (
                  <div key={result.id} className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">{result.candidateName}</h3>
                        <p className="text-sm text-gray-600 mt-1">{result.examTitle}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-lg font-bold text-gray-900">{result.percentage?.toFixed(1)}%</span>
                          <span className={`badge ${result.status === "pass" ? "badge-success" : "badge-error"}`}>
                            {result.grade}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        {result.status === "pass" ? (
                          <CheckCircle className="text-green-600" size={24} />
                        ) : (
                          <XCircle className="text-red-600" size={24} />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <button
            onClick={() => router.push("/admin/exams")}
            className="card hover:shadow-lg transition-all cursor-pointer bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-200"
          >
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-600 rounded-lg">
                <BookOpen className="text-white" size={24} />
              </div>
              <div className="text-left">
                <p className="font-semibold text-gray-900">Manage Exams</p>
                <p className="text-sm text-gray-600">Create & edit exams</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => router.push("/admin/questions")}
            className="card hover:shadow-lg transition-all cursor-pointer bg-gradient-to-br from-green-50 to-green-100 border-2 border-green-200"
          >
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-600 rounded-lg">
                <FileQuestion className="text-white" size={24} />
              </div>
              <div className="text-left">
                <p className="font-semibold text-gray-900">Question Bank</p>
                <p className="text-sm text-gray-600">Manage questions</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => router.push("/admin/candidates")}
            className="card hover:shadow-lg transition-all cursor-pointer bg-gradient-to-br from-purple-50 to-purple-100 border-2 border-purple-200"
          >
            <div className="flex items-center gap-3">
              <div className="p-3 bg-purple-600 rounded-lg">
                <Users className="text-white" size={24} />
              </div>
              <div className="text-left">
                <p className="font-semibold text-gray-900">Students</p>
                <p className="text-sm text-gray-600">Manage candidates</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => router.push("/admin/certifications")}
            className="card hover:shadow-lg transition-all cursor-pointer bg-gradient-to-br from-orange-50 to-orange-100 border-2 border-orange-200"
          >
            <div className="flex items-center gap-3">
              <div className="p-3 bg-orange-600 rounded-lg">
                <Award className="text-white" size={24} />
              </div>
              <div className="text-left">
                <p className="font-semibold text-gray-900">Certificates</p>
                <p className="text-sm text-gray-600">View issued certs</p>
              </div>
            </div>
          </button>
        </div>

        {/* System Overview */}
        <div className="card bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">System Overview</h3>
              <p className="text-sm text-gray-600">
                Managing {stats.totalExams} exams, {stats.totalCandidates} students, and {stats.totalQuestions} questions across {stats.totalSubjects} subjects
              </p>
              <p className="text-sm text-green-700 mt-2 font-medium">
                📊 {stats.averagePassRate.toFixed(0)}% average pass rate | 🎓 {stats.certificatesIssued} certificates issued
              </p>
            </div>
            <div className="p-4 bg-white rounded-lg shadow-sm">
              <BarChart3 className="text-blue-600" size={48} />
            </div>
          </div>
        </div>
      </div>
    </LayoutWrapper>
  )
}
