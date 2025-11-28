"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { LayoutWrapper } from "@/components/layout-wrapper"
import {
  BookOpen,
  Plus,
  Search,
  Filter,
  X,
  Check,
  AlertCircle,
  Loader2,
} from "lucide-react"

interface Subject {
  id: number
  name: string
  code: string
}

interface Course {
  id: number
  code: string
  name: string
  semester: number
  department: string
}

interface Question {
  id: number
  questionText: string
  questionType: string
  difficulty: string
  marks: number
  subjectName: string
  subjectCode: string
  options?: string[]
}

interface NewQuestion {
  questionText: string
  questionType: "mcq" | "true_false" | "short_answer"
  options: string[]
  correctAnswer: string
  difficulty: "easy" | "medium" | "hard"
  marks: number
  explanation: string
}

export default function CreateExamPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  // Form data
  const [title, setTitle] = useState("")
  const [subjectId, setSubjectId] = useState<number | null>(null)
  const [description, setDescription] = useState("")
  const [durationMinutes, setDurationMinutes] = useState(60)
  const [passingMarks, setPassingMarks] = useState(40)
  const [scheduledDate, setScheduledDate] = useState("")
  const [status, setStatus] = useState<"draft" | "published">("draft")

  // Data
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<number[]>([])
  const [selectedCourseIds, setSelectedCourseIds] = useState<number[]>([])

  // Question bank filters
  const [searchQuery, setSearchQuery] = useState("")
  const [filterDifficulty, setFilterDifficulty] = useState("")
  const [filterType, setFilterType] = useState("")
  const [showQuestionBank, setShowQuestionBank] = useState(false)

  // New question form
  const [showNewQuestionForm, setShowNewQuestionForm] = useState(false)
  const [newQuestions, setNewQuestions] = useState<NewQuestion[]>([])

  useEffect(() => {
    fetchInitialData()
  }, [])

  useEffect(() => {
    if (subjectId) {
      fetchQuestions()
    }
  }, [subjectId, searchQuery, filterDifficulty, filterType])

  const fetchInitialData = async () => {
    try {
      const token = localStorage.getItem("authToken")
      
      const [subjectsRes, coursesRes] = await Promise.all([
        fetch("/api/subjects"),
        fetch("/api/admin/courses", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ])

      const [subjectsData, coursesData] = await Promise.all([
        subjectsRes.json(),
        coursesRes.json(),
      ])

      if (subjectsData.success) setSubjects(subjectsData.data)
      if (coursesData.success) setCourses(coursesData.data)
      else console.error("Failed to fetch courses:", coursesData)
    } catch (err) {
      console.error("Error fetching initial data:", err)
    }
  }

  const fetchQuestions = async () => {
    if (!subjectId) return

    try {
      const token = localStorage.getItem("authToken")
      
      const params = new URLSearchParams({
        subjectId: subjectId.toString(),
        limit: "100",
      })
      if (searchQuery) params.append("search", searchQuery)
      if (filterDifficulty) params.append("difficulty", filterDifficulty)
      if (filterType) params.append("questionType", filterType)

      const response = await fetch(`/api/admin/questions?${params}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const data = await response.json()

      if (data.success) {
        setQuestions(data.data)
      } else {
        console.error("Failed to fetch questions:", data)
      }
    } catch (err) {
      console.error("Error fetching questions:", err)
    }
  }

  const toggleQuestionSelection = (questionId: number) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId]
    )
  }

  const toggleCourseSelection = (courseId: number) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    )
  }

  const addNewQuestion = () => {
    setNewQuestions([
      ...newQuestions,
      {
        questionText: "",
        questionType: "mcq",
        options: ["", "", "", ""],
        correctAnswer: "",
        difficulty: "medium",
        marks: 1,
        explanation: "",
      },
    ])
    setShowNewQuestionForm(true)
  }

  const updateNewQuestion = (index: number, field: string, value: any) => {
    const updated = [...newQuestions]
    updated[index] = { ...updated[index], [field]: value }
    setNewQuestions(updated)
  }

  const removeNewQuestion = (index: number) => {
    setNewQuestions(newQuestions.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      if (!subjectId) {
        throw new Error("Please select a subject")
      }

      if (selectedQuestionIds.length === 0 && newQuestions.length === 0) {
        throw new Error("Please select or create at least one question")
      }

      if (selectedCourseIds.length === 0) {
        throw new Error("Please assign the exam to at least one course")
      }

      const response = await fetch("/api/admin/exams", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
        body: JSON.stringify({
          title,
          subjectId,
          description,
          durationMinutes,
          passingMarks,
          scheduledDate: scheduledDate || undefined,
          status,
          selectedQuestionIds,
          newQuestions: newQuestions.filter((q) => q.questionText.trim() !== ""),
          courseIds: selectedCourseIds,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error?.message || "Failed to create exam")
      }

      setSuccess(true)
      setTimeout(() => {
        router.push("/admin/exams")
      }, 1500)
    } catch (err: any) {
      setError(err.message || "Failed to create exam")
    } finally {
      setLoading(false)
    }
  }

  const selectedQuestions = questions.filter((q) =>
    selectedQuestionIds.includes(q.id)
  )
  const totalMarks =
    selectedQuestions.reduce((sum, q) => sum + q.marks, 0) +
    newQuestions.reduce((sum, q) => sum + q.marks, 0)

  return (
    <LayoutWrapper>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-gray-900">Create New Exam</h1>
            <p className="text-sm text-gray-500 mt-1">
              Build your exam by selecting questions from the question bank or creating new ones
            </p>
          </div>
          <button
            onClick={() => router.push("/admin/exams")}
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
            <AlertCircle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {success && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2">
            <Check size={20} className="text-green-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-green-800">Exam created successfully! Redirecting...</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Details */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Basic Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Exam Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="e.g., Mid-Term Exam - Data Structures"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                <select
                  value={subjectId || ""}
                  onChange={(e) => setSubjectId(Number(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required
                >
                  <option value="">Select Subject</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.code} - {subject.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Duration (minutes)
                </label>
                <input
                  type="number"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  min="1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Passing Marks
                </label>
                <input
                  type="number"
                  value={passingMarks}
                  onChange={(e) => setPassingMarks(Number(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  min="0"
                  max={totalMarks}
                  required
                />
                <p className="text-xs text-gray-500 mt-1">Total marks: {totalMarks}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Scheduled Date (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description (Optional)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  rows={3}
                  placeholder="Brief description of the exam..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "draft" | "published")}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>
            </div>
          </div>

          {/* Course Assignment */}
          <div className="card">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Assign to Courses</h2>
            {courses.length === 0 ? (
              <div className="text-center py-8">
                <BookOpen className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                <p className="text-gray-600">No courses available</p>
                <p className="text-sm text-gray-500 mt-1">
                  Please create courses first or check your authentication
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {courses.map((course) => (
                    <label
                      key={course.id}
                      className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg hover:border-indigo-300 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCourseIds.includes(course.id)}
                        onChange={() => toggleCourseSelection(course.id)}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{course.code}</p>
                        <p className="text-sm text-gray-600">{course.name}</p>
                        <p className="text-xs text-gray-500">
                          {course.department} - Sem {course.semester}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
                {selectedCourseIds.length === 0 && (
                  <p className="text-sm text-red-600 mt-2">Please select at least one course</p>
                )}
              </>
            )}
          </div>

          {/* Questions Section */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Questions ({selectedQuestionIds.length + newQuestions.length})
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowQuestionBank(!showQuestionBank)}
                  className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors flex items-center gap-2"
                >
                  <Search size={18} />
                  Question Bank
                </button>
                <button
                  type="button"
                  onClick={addNewQuestion}
                  className="px-4 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors flex items-center gap-2"
                >
                  <Plus size={18} />
                  New Question
                </button>
              </div>
            </div>

            {/* Selected Questions */}
            {selectedQuestions.length > 0 && (
              <div className="mb-4">
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Selected from Question Bank
                </h3>
                <div className="space-y-2">
                  {selectedQuestions.map((q) => (
                    <div
                      key={q.id}
                      className="p-3 bg-gray-50 border border-gray-200 rounded-lg flex items-start justify-between"
                    >
                      <div className="flex-1">
                        <p className="text-sm text-gray-900">{q.questionText}</p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                          <span className="px-2 py-0.5 bg-gray-200 rounded">{q.questionType}</span>
                          <span className="px-2 py-0.5 bg-gray-200 rounded">{q.difficulty}</span>
                          <span>{q.marks} marks</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleQuestionSelection(q.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* New Questions */}
            {newQuestions.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">New Questions</h3>
                <div className="space-y-4">
                  {newQuestions.map((q, index) => (
                    <div key={index} className="p-4 border border-gray-200 rounded-lg">
                      <div className="flex items-start justify-between mb-3">
                        <h4 className="font-medium text-gray-900">Question {index + 1}</h4>
                        <button
                          type="button"
                          onClick={() => removeNewQuestion(index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <X size={18} />
                        </button>
                      </div>
                      <div className="space-y-3">
                        <textarea
                          value={q.questionText}
                          onChange={(e) =>
                            updateNewQuestion(index, "questionText", e.target.value)
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                          rows={2}
                          placeholder="Enter question text..."
                          required
                        />
                        <div className="grid grid-cols-3 gap-3">
                          <select
                            value={q.questionType}
                            onChange={(e) =>
                              updateNewQuestion(index, "questionType", e.target.value)
                            }
                            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                          >
                            <option value="mcq">Multiple Choice</option>
                            <option value="true_false">True/False</option>
                            <option value="short_answer">Short Answer</option>
                          </select>
                          <select
                            value={q.difficulty}
                            onChange={(e) =>
                              updateNewQuestion(index, "difficulty", e.target.value)
                            }
                            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                          >
                            <option value="easy">Easy</option>
                            <option value="medium">Medium</option>
                            <option value="hard">Hard</option>
                          </select>
                          <input
                            type="number"
                            value={q.marks}
                            onChange={(e) =>
                              updateNewQuestion(index, "marks", Number(e.target.value))
                            }
                            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                            min="1"
                            placeholder="Marks"
                          />
                        </div>
                        {q.questionType === "mcq" && (
                          <div className="space-y-2">
                            {q.options.map((opt, optIndex) => (
                              <input
                                key={optIndex}
                                type="text"
                                value={opt}
                                onChange={(e) => {
                                  const newOptions = [...q.options]
                                  newOptions[optIndex] = e.target.value
                                  updateNewQuestion(index, "options", newOptions)
                                }}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                placeholder={`Option ${optIndex + 1}`}
                              />
                            ))}
                          </div>
                        )}
                        <input
                          type="text"
                          value={q.correctAnswer}
                          onChange={(e) =>
                            updateNewQuestion(index, "correctAnswer", e.target.value)
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                          placeholder="Correct answer"
                          required
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="flex items-center justify-end gap-4">
            <button
              type="button"
              onClick={() => router.push("/admin/exams")}
              className="px-6 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading && <Loader2 size={18} className="animate-spin" />}
              {loading ? "Creating..." : "Create Exam"}
            </button>
          </div>
        </form>

        {/* Question Bank Modal */}
        {showQuestionBank && subjectId && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[80vh] overflow-hidden flex flex-col">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-semibold text-gray-900">Question Bank</h3>
                  <button
                    onClick={() => setShowQuestionBank(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X size={24} />
                  </button>
                </div>
                <div className="flex gap-3">
                  <div className="flex-1 relative">
                    <Search
                      size={18}
                      className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg"
                      placeholder="Search questions..."
                    />
                  </div>
                  <select
                    value={filterDifficulty}
                    onChange={(e) => setFilterDifficulty(e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">All Difficulties</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">All Types</option>
                    <option value="mcq">MCQ</option>
                    <option value="true_false">True/False</option>
                    <option value="short_answer">Short Answer</option>
                  </select>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-6">
                <div className="space-y-3">
                  {questions.map((q) => (
                    <label
                      key={q.id}
                      className="flex items-start gap-3 p-4 border border-gray-200 rounded-lg hover:border-indigo-300 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedQuestionIds.includes(q.id)}
                        onChange={() => toggleQuestionSelection(q.id)}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <p className="text-sm text-gray-900">{q.questionText}</p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                          <span className="px-2 py-0.5 bg-gray-100 rounded">
                            {q.questionType}
                          </span>
                          <span className="px-2 py-0.5 bg-gray-100 rounded">
                            {q.difficulty}
                          </span>
                          <span>{q.marks} marks</span>
                        </div>
                      </div>
                    </label>
                  ))}
                  {questions.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No questions found. Try adjusting your filters.
                    </div>
                  )}
                </div>
              </div>
              <div className="p-6 border-t border-gray-200 flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  {selectedQuestionIds.length} questions selected
                </p>
                <button
                  onClick={() => setShowQuestionBank(false)}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </LayoutWrapper>
  )
}
