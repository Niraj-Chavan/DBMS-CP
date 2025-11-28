"use client"

import { useState, useEffect } from "react"
import { LayoutWrapper } from "@/components/layout-wrapper"
import { DataTable } from "@/components/data-table"
import { Download, Trophy, XCircle, Award, Search } from "lucide-react"

interface Result {
  id: number
  candidateName: string
  enrollmentNumber: string
  examTitle: string
  subjectName: string
  totalMarks: number
  marksObtained: number
  percentage: number
  status: "pass" | "fail"
  grade: string
  evaluatedAt: string
  certificateId?: number
  certificateNumber?: string
}

const gradeColors: Record<string, string> = {
  "A+": "badge-success",
  A: "badge-success",
  "B+": "badge-info",
  B: "badge-info",
  C: "badge-warning",
  D: "badge-warning",
  F: "badge-error",
}

export default function ResultsPage() {
  const [results, setResults] = useState<Result[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    fetchResults()
  }, [])

  const fetchResults = async () => {
    try {
      setLoading(true)
      // Hardcoded candidateId for now - should come from session
      const response = await fetch("/api/results?candidateId=1&limit=100")
      const data = await response.json()

      if (data.success) {
        setResults(data.data || [])
      }
    } catch (error) {
      console.error("Error fetching results:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadCertificate = (certificateId: number) => {
    window.open(`/api/certifications/${certificateId}/download`, "_blank")
  }

  const filteredResults = results.filter(
    (result) =>
      result.examTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      result.subjectName.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const passedCount = results.filter((r) => r.status === "pass").length
  const failedCount = results.filter((r) => r.status === "fail").length
  const averagePercentage =
    results.length > 0 ? results.reduce((sum, r) => sum + r.percentage, 0) / results.length : 0

  return (
    <LayoutWrapper>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-semibold text-gray-900">My Results</h1>
          <p className="text-sm text-gray-500 mt-1">View your exam results and download certificates</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Exams</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{results.length}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <Award className="text-blue-600" size={24} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Passed</p>
                <p className="text-2xl font-bold text-green-600 mt-1">{passedCount}</p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <Trophy className="text-green-600" size={24} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Failed</p>
                <p className="text-2xl font-bold text-red-600 mt-1">{failedCount}</p>
              </div>
              <div className="p-3 bg-red-100 rounded-lg">
                <XCircle className="text-red-600" size={24} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Average</p>
                <p className="text-2xl font-bold text-blue-600 mt-1">{averagePercentage.toFixed(1)}%</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <Award className="text-blue-600" size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search results..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10"
            />
          </div>
        </div>

        {/* Results Table */}
        <div className="card">
          {loading ? (
            <div className="text-center py-8 text-gray-500">Loading results...</div>
          ) : filteredResults.length === 0 ? (
            <div className="text-center py-8">
              <Award className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Results Yet</h3>
              <p className="text-gray-600">You haven't taken any exams yet.</p>
            </div>
          ) : (
            <DataTable
              columns={[
                {
                  header: "Exam",
                  accessor: "examTitle",
                  render: (_, row: any) => (
                    <div>
                      <div className="font-medium text-gray-900">{row.examTitle}</div>
                      <div className="text-sm text-gray-500">{row.subjectName}</div>
                    </div>
                  ),
                },
                {
                  header: "Score",
                  accessor: "marksObtained",
                  render: (_, row: any) => (
                    <div className="text-center">
                      <div className="font-semibold text-gray-900">
                        {row.marksObtained}/{row.totalMarks}
                      </div>
                      <div className="text-sm text-gray-500">{row.percentage.toFixed(2)}%</div>
                    </div>
                  ),
                  width: "w-24",
                },
                {
                  header: "Grade",
                  accessor: "grade",
                  render: (value) => {
                    const gradeClass = gradeColors[String(value)] || "badge-secondary"
                    return <span className={gradeClass}>{value}</span>
                  },
                  width: "w-20",
                },
                {
                  header: "Status",
                  accessor: "status",
                  render: (value) => (
                    <span className={value === "pass" ? "badge-success" : "badge-error"}>
                      {value === "pass" ? "Passed" : "Failed"}
                    </span>
                  ),
                  width: "w-24",
                },
                {
                  header: "Date",
                  accessor: "evaluatedAt",
                  render: (value) => new Date(String(value)).toLocaleDateString("en-IN"),
                  width: "w-32",
                },
                {
                  header: "Certificate",
                  accessor: "certificateId",
                  render: (_, row: any) =>
                    row.certificateId ? (
                      <button
                        onClick={() => handleDownloadCertificate(row.certificateId)}
                        className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm font-medium"
                        title="Download Certificate"
                      >
                        <Download size={16} />
                        Download
                      </button>
                    ) : (
                      <span className="text-gray-400 text-sm">N/A</span>
                    ),
                  width: "w-32",
                },
              ]}
              data={filteredResults}
            />
          )}
        </div>

        {/* Summary */}
        {results.length > 0 && (
          <div className="card bg-blue-50 border-2 border-blue-200">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Trophy className="text-blue-600" size={24} />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-1">Performance Summary</h3>
                <p className="text-sm text-gray-600">
                  You have completed {results.length} exam{results.length !== 1 ? "s" : ""} with a{" "}
                  {averagePercentage.toFixed(1)}% average. Keep up the great work!
                </p>
                {passedCount > 0 && (
                  <p className="text-sm text-green-700 mt-2 font-medium">
                    🎉 You have earned {passedCount} certificate{passedCount !== 1 ? "s" : ""}!
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </LayoutWrapper>
  )
}
