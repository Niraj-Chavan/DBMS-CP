"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  BookOpen,
  Calendar,
  Clock,
  Award,
  TrendingUp,
  LogOut,
  User,
  FileText,
  Download,
  CheckCircle,
  XCircle,
  AlertCircle,
  BarChart3,
  Target,
} from "lucide-react"

interface Exam {
  id: number
  title: string
  description: string
  durationMinutes: number
  totalMarks: number
  passingMarks: number
  scheduledDate: string
  status: string
  subjectName: string
  subjectCode: string
  courseName: string
  courseCode: string
}

interface Result {
  id: number
  marksObtained: number
  totalMarks: number
  percentage: number
  status: string
  grade: string
  evaluatedAt: string
  examTitle: string
  subjectName: string
  certificateId: number | null
}

interface Certificate {
  id: number
  resultId: number
  examTitle: string
  grade: string
  percentage: number
  issuedAt: string
}

interface SubjectPerformance {
  subjectName: string
  subjectCode: string
  examsCompleted: number
  averageScore: number
  highestScore: number
  lowestScore: number
}

export default function StudentDashboardEnhanced() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [exams, setExams] = useState<Exam[]>([])
  const [recentResults, setRecentResults] = useState<Result[]>([])
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [subjectPerformance, setSubjectPerformance] = useState<SubjectPerformance[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [activeTab, setActiveTab] = useState<"overview" | "exams" | "results" | "certificates">("overview")

  useEffect(() => {
    const token = localStorage.getItem("authToken")
    const userData = localStorage.getItem("user")

    if (!token || !userData) {
      router.push("/student/login")
      return
    }

    const parsedUser = JSON.parse(userData)
    if (parsedUser.role !== "student") {
      router.push("/")
      return
    }

    setUser(parsedUser)
    fetchDashboardData(token)

    // Auto-refresh every 30 seconds
    const refreshInterval = setInterval(() => {
      fetchDashboardData(token)
    }, 30000)

    return () => clearInterval(refreshInterval)
  }, [router])

  const fetchDashboardData = async (token: string) => {
    try {
      // Fetch all data in parallel
      const [examsRes, resultsRes, certsRes] = await Promise.all([
        fetch("/api/student/exams", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/student/results", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/student/certificates", {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => ({ ok: false, json: async () => ({ data: [] }) })),
      ])

      if (examsRes.ok) {
        const examsData = await examsRes.json()
        setExams(examsData.data || [])
      }

      if (resultsRes.ok) {
        const resultsData = await resultsRes.json()
        const results = resultsData.data || []
        setRecentResults(results)
        
        // Calculate subject-wise performance
        calculateSubjectPerformance(results)
      }

      if (certsRes.ok) {
        const certsData = await certsRes.json()
        setCertificates(certsData.data || [])
      }

      setIsLoading(false)
    } catch (err: any) {
      setError("Failed to load dashboard data")
      setIsLoading(false)
    }
  }

  const calculateSubjectPerformance = (results: Result[]) => {
    const subjectMap = new Map<string, {
      subjectName: string
      subjectCode: string
      scores: number[]
    }>()

    results.forEach(result => {
      const key = result.subjectName
      if (!subjectMap.has(key)) {
        subjectMap.set(key, {
          subjectName: result.subjectName,
          subjectCode: result.subjectName.split(' ').map(w => w[0]).join(''),
          scores: []
        })
      }
      subjectMap.get(key)!.scores.push(result.percentage)
    })

    const performance: SubjectPerformance[] = Array.from(subjectMap.values()).map(subject => ({
      subjectName: subject.subjectName,
      subjectCode: subject.subjectCode,
      examsCompleted: subject.scores.length,
      averageScore: subject.scores.reduce((a, b) => a + b, 0) / subject.scores.length,
      highestScore: Math.max(...subject.scores),
      lowestScore: Math.min(...subject.scores),
    }))

    setSubjectPerformance(performance)
  }

  const handleLogout = () => {
    localStorage.removeItem("authToken")
    localStorage.removeItem("user")
    document.cookie = "authToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT"
    document.cookie = "user=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT"
    router.push("/student/login")
  }

  const handleDownloadCertificate = async (certificateId: number) => {
    try {
      const token = localStorage.getItem("authToken")
      const response = await fetch(`/api/student/certificates/${certificateId}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `certificate-${certificateId}.pdf`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      }
    } catch (error) {
      console.error('Failed to download certificate:', error)
    }
  }

  const getUpcomingExams = () => {
    return exams
      .filter(exam => exam.scheduledDate)
      .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime())
      .slice(0, 3)
  }

  const getOverallStats = () => {
    const totalExams = recentResults.length
    const passedExams = recentResults.filter(r => r.status === 'pass').length
    const averageScore = totalExams > 0
      ? recentResults.reduce((sum, r) => sum + r.percentage, 0) / totalExams
      : 0
    const passRate = totalExams > 0 ? (passedExams / totalExams) * 100 : 0

    return { totalExams, passedExams, averageScore, passRate }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  const stats = getOverallStats()
  const upcomingExams = getUpcomingExams()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-blue-600">
                <BookOpen size={24} className="text-white" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">Student Portal</h1>
                <p className="text-xs text-gray-500">VIT Pune</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{user?.email}</p>
                <p className="text-xs text-gray-500">Student</p>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                title="Logout"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-6 border-t border-gray-200">
            <button
              onClick={() => setActiveTab("overview")}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === "overview"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-600 hover:text-gray-900"
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab("exams")}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === "exams"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-600 hover:text-gray-900"
              }`}
            >
              Exams ({exams.length})
            </button>
            <button
              onClick={() => setActiveTab("results")}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === "results"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-600 hover:text-gray-900"
              }`}
            >
              Results ({recentResults.length})
            </button>
            <button
              onClick={() => setActiveTab("certificates")}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === "certificates"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-600 hover:text-gray-900"
              }`}
            >
              Certificates ({certificates.length})
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "overview" && (
          <>
            {/* Welcome Section */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Welcome back, {user?.email?.split("@")[0]}!
              </h2>
              <p className="text-gray-600">Here's your academic progress overview.</p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Available Exams</p>
                    <p className="text-3xl font-bold text-gray-900">{exams.length}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <FileText size={24} className="text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Completed</p>
                    <p className="text-3xl font-bold text-gray-900">{stats.totalExams}</p>
                    <p className="text-xs text-green-600 mt-1">{stats.passedExams} passed</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <CheckCircle size={24} className="text-green-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Average Score</p>
                    <p className="text-3xl font-bold text-gray-900">{stats.averageScore.toFixed(1)}%</p>
                  </div>
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <TrendingUp size={24} className="text-purple-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Pass Rate</p>
                    <p className="text-3xl font-bold text-gray-900">{stats.passRate.toFixed(0)}%</p>
                  </div>
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Target size={24} className="text-orange-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Two Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Upcoming Exams */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Upcoming Exams</h3>
                {upcomingExams.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No upcoming exams scheduled</p>
                ) : (
                  <div className="space-y-4">
                    {upcomingExams.map((exam, index) => (
                      <div key={`${exam.id}-${exam.courseCode || index}`} className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">{exam.title}</h4>
                            <p className="text-sm text-gray-600">{exam.subjectName}</p>
                          </div>
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                            {exam.courseCode}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <div className="flex items-center gap-1">
                            <Calendar size={14} />
                            <span>{new Date(exam.scheduledDate).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock size={14} />
                            <span>{exam.durationMinutes} min</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Subject Performance */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Subject Performance</h3>
                {subjectPerformance.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No performance data yet</p>
                ) : (
                  <div className="space-y-4">
                    {subjectPerformance.slice(0, 5).map((subject, idx) => (
                      <div key={idx} className="border-b border-gray-200 pb-4 last:border-0">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <p className="font-medium text-gray-900">{subject.subjectName}</p>
                            <p className="text-xs text-gray-500">{subject.examsCompleted} exams completed</p>
                          </div>
                          <span className="text-lg font-bold text-blue-600">
                            {subject.averageScore.toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full transition-all"
                            style={{ width: `${subject.averageScore}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Recent Results */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Recent Results</h3>
                <Link href="/student/results" className="text-sm text-blue-600 hover:text-blue-700">
                  View All →
                </Link>
              </div>
              {recentResults.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No results yet</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Exam</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Score</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Grade</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {recentResults.slice(0, 5).map(result => (
                        <tr key={result.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <div className="text-sm font-medium text-gray-900">{result.examTitle}</div>
                            <div className="text-xs text-gray-500">{result.subjectName}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-sm text-gray-900">{result.marksObtained}/{result.totalMarks}</div>
                            <div className="text-xs text-gray-500">{result.percentage.toFixed(1)}%</div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-1 text-xs font-medium rounded bg-blue-100 text-blue-800">
                              {result.grade}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 text-xs font-medium rounded ${
                              result.status === 'pass' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {result.status.toUpperCase()}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-500">
                            {new Date(result.evaluatedAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === "exams" && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Available Exams</h2>
            {exams.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <BookOpen size={48} className="text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No exams available at the moment</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {exams.map((exam, index) => (
                  <div key={`exam-${exam.id}-${exam.courseCode || index}`} className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow">
                    <div className="p-6">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h4 className="text-lg font-semibold text-gray-900 mb-1">{exam.title}</h4>
                          <p className="text-sm text-gray-600">{exam.subjectName}</p>
                        </div>
                        <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
                          {exam.courseCode}
                        </span>
                      </div>

                      <p className="text-sm text-gray-600 mb-4 line-clamp-2">{exam.description}</p>

                      <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                        <div className="flex items-center gap-1">
                          <Clock size={16} />
                          <span>{exam.durationMinutes} min</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Award size={16} />
                          <span>{exam.totalMarks} marks</span>
                        </div>
                      </div>

                      <Link href={`/student/exams/${exam.id}/take`}>
                        <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
                          Start Exam
                        </button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "results" && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">All Results</h2>
            {recentResults.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <Award size={48} className="text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No results yet</p>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow overflow-hidden">
                <table className="min-w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Exam</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Score</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Grade</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Certificate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {recentResults.map(result => (
                      <tr key={result.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-gray-900">{result.examTitle}</div>
                          <div className="text-sm text-gray-500">{result.subjectName}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900">{result.marksObtained}/{result.totalMarks}</div>
                          <div className="text-sm text-gray-500">{result.percentage.toFixed(1)}%</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-2 py-1 text-xs font-medium rounded bg-blue-100 text-blue-800">
                            {result.grade}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 text-xs font-medium rounded ${
                            result.status === 'pass' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {result.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {new Date(result.evaluatedAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          {result.certificateId ? (
                            <button
                              onClick={() => handleDownloadCertificate(result.certificateId!)}
                              className="text-blue-600 hover:text-blue-800 text-sm flex items-center gap-1"
                            >
                              <Download size={16} />
                              Download
                            </button>
                          ) : (
                            <span className="text-gray-400 text-sm">N/A</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "certificates" && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">My Certificates</h2>
            {certificates.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <Award size={48} className="text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No certificates earned yet</p>
                <p className="text-sm text-gray-500 mt-2">Complete exams to earn certificates</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {certificates.map(cert => (
                  <div key={cert.id} className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow border-2 border-gray-200">
                    <div className="p-6">
                      <div className="flex items-center justify-center mb-4">
                        <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
                          <Award size={32} className="text-white" />
                        </div>
                      </div>
                      <h4 className="text-lg font-semibold text-gray-900 text-center mb-2">{cert.examTitle}</h4>
                      <div className="text-center mb-4">
                        <span className="text-2xl font-bold text-blue-600">{cert.grade}</span>
                        <span className="text-sm text-gray-500 ml-2">({cert.percentage.toFixed(1)}%)</span>
                      </div>
                      <p className="text-xs text-gray-500 text-center mb-4">
                        Issued on {new Date(cert.issuedAt).toLocaleDateString()}
                      </p>
                      <button
                        onClick={() => handleDownloadCertificate(cert.id)}
                        className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                      >
                        <Download size={16} />
                        Download PDF
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
