"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { LayoutWrapper } from "@/components/layout-wrapper"
import {
  HelpCircle,
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Eye,
} from "lucide-react"

interface Question {
  id: number
  questionText: string
  questionType: string
  difficulty: string
  marks: number
  subjectName: string
  subjectCode: string
  options?: string[]
  correctAnswer: string
  explanation?: string
}

interface Subject {
  id: number
  name: string
  code: string
}

export default function AdminQuestionsPage() {
  const router = useRouter()
  const [questions, setQuestions] = useState<Question[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [subjectFilter, setSubjectFilter] = useState("")
  const [difficultyFilter, setDifficultyFilter] = useState("")
  const [typeFilter, setTypeFilter] = useState("")

  useEffect(() => {
    fetchSubjects()
  }, [])

  useEffect(() => {
    fetchQuestions()
  }, [searchQuery, subjectFilter, difficultyFilter, typeFilter])

  const fetchSubjects = async () => {
    try {
      const response = await fetch("/api/subjects")
      const data = await response.json()

      if (data.success) {
        setSubjects(data.data)
      }
    } catch (error) {
      console.error("Error fetching subjects:", error)
    }
  }

  const fetchQuestions = async () => {
    try {
      const token = localStorage.getItem("authToken")
      const params = new URLSearchParams({
        limit: "100",
      })

      if (searchQuery) params.append("search", searchQuery)
      if (subjectFilter) params.append("subjectId", subjectFilter)
      if (difficultyFilter) params.append("difficulty", difficultyFilter)
      if (typeFilter) params.append("questionType", typeFilter)

      const response = await fetch(`/api/admin/questions?${params}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const data = await response.json()

      if (data.success) {
        setQuestions(data.data)
      }
    } catch (error) {
      console.error("Error fetching questions:", error)
    } finally {
      setLoading(false)
    }
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "easy":
        return "bg-green-100 text-green-800"
      case "medium":
        return "bg-yellow-100 text-yellow-800"
      case "hard":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "mcq":
        return "Multiple Choice"
      case "true_false":
        return "True/False"
      case "short_answer":
        return "Short Answer"
      default:
        return type
    }
  }

  if (loading) {
    return (
      <LayoutWrapper>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading questions...</p>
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
            <h1 className="text-3xl font-semibold text-gray-900">Question Bank</h1>
            <p className="text-sm text-gray-500 mt-1">
              Manage your question repository for exams
            </p>
          </div>
          <button
            onClick={() => router.push("/admin/questions/create")}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2"
          >
            <Plus size={18} />
            Add Question
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Questions</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{questions.length}</p>
              </div>
              <div className="p-3 bg-indigo-100 rounded-lg">
                <HelpCircle className="text-indigo-600" size={24} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Easy</p>
                <p className="text-2xl font-bold text-green-600 mt-1">
                  {questions.filter((q) => q.difficulty === "easy").length}
                </p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <HelpCircle className="text-green-600" size={24} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Medium</p>
                <p className="text-2xl font-bold text-yellow-600 mt-1">
                  {questions.filter((q) => q.difficulty === "medium").length}
                </p>
              </div>
              <div className="p-3 bg-yellow-100 rounded-lg">
                <HelpCircle className="text-yellow-600" size={24} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Hard</p>
                <p className="text-2xl font-bold text-red-600 mt-1">
                  {questions.filter((q) => q.difficulty === "hard").length}
                </p>
              </div>
              <div className="p-3 bg-red-100 rounded-lg">
                <HelpCircle className="text-red-600" size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="card">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Search questions..."
              />
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">All Subjects</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.code} - {subject.name}
                </option>
              ))}
            </select>

            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">All Types</option>
              <option value="mcq">Multiple Choice</option>
              <option value="true_false">True/False</option>
              <option value="short_answer">Short Answer</option>
            </select>
          </div>
        </div>

        {/* Questions List */}
        <div className="card">
          {questions.length === 0 ? (
            <div className="text-center py-12">
              <HelpCircle size={48} className="text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">
                {searchQuery || subjectFilter || difficultyFilter || typeFilter
                  ? "No questions found"
                  : "No questions in the bank yet"}
              </p>
              {!searchQuery && !subjectFilter && !difficultyFilter && !typeFilter && (
                <button
                  onClick={() => router.push("/admin/questions/create")}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  Add First Question
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((question) => (
                <div
                  key={question.id}
                  className="p-4 border border-gray-200 rounded-lg hover:border-indigo-300 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${getDifficultyColor(
                            question.difficulty
                          )}`}
                        >
                          {question.difficulty}
                        </span>
                        <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full">
                          {getTypeLabel(question.questionType)}
                        </span>
                        <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                          {question.marks} marks
                        </span>
                        <span className="text-xs text-gray-500">{question.subjectCode}</span>
                      </div>

                      <p className="text-gray-900 mb-2">{question.questionText}</p>

                      {question.options && question.options.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {question.options.map((option, index) => (
                            <div key={index} className="text-sm text-gray-600 flex items-center gap-2">
                              <span className="w-6 h-6 flex items-center justify-center bg-gray-100 rounded text-xs">
                                {String.fromCharCode(65 + index)}
                              </span>
                              {option}
                            </div>
                          ))}
                        </div>
                      )}

                      {question.explanation && (
                        <div className="mt-2 p-2 bg-blue-50 rounded text-sm text-gray-700">
                          <span className="font-medium">Explanation:</span> {question.explanation}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 ml-4">
                      <button
                        onClick={() => alert('View functionality coming soon!')}
                        className="p-2 text-gray-400 hover:bg-gray-50 rounded-lg transition-colors cursor-not-allowed"
                        title="View Details (Coming Soon)"
                        disabled
                      >
                        <Eye size={18} />
                      </button>
                      <button
                        onClick={() => alert('Edit functionality coming soon!')}
                        className="p-2 text-gray-400 hover:bg-gray-50 rounded-lg transition-colors cursor-not-allowed"
                        title="Edit (Coming Soon)"
                        disabled
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => alert('Delete functionality coming soon!')}
                        className="p-2 text-gray-400 hover:bg-gray-50 rounded-lg transition-colors cursor-not-allowed"
                        title="Delete (Coming Soon)"
                        disabled
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </LayoutWrapper>
  )
}
