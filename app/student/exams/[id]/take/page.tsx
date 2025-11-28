"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { Clock, AlertCircle, CheckCircle, ArrowLeft } from "lucide-react"
import Link from "next/link"

interface Question {
  id: number
  questionText: string
  questionType: string
  options: string[] | null
  difficulty: string
  marks: number
  questionOrder: number
}

interface ExamData {
  attempt: {
    id: number
    examId: number
    candidateId: number
    startTime: string
    status: string
  }
  exam: {
    id: number
    title: string
    durationMinutes: number
  }
  questions: Question[]
}

export default function TakeExamPage() {
  const router = useRouter()
  const params = useParams()
  const examId = params.id as string

  const [examData, setExamData] = useState<ExamData | null>(null)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [timeRemaining, setTimeRemaining] = useState<number>(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    const token = localStorage.getItem("authToken")
    if (!token) {
      router.push("/student/login")
      return
    }

    startExam(token)
  }, [examId])

  useEffect(() => {
    if (timeRemaining <= 0) return

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          handleAutoSubmit()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [timeRemaining])

  const startExam = async (token: string) => {
    try {
      const response = await fetch(`/api/student/exams/${examId}/start`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.error?.message || "Failed to start exam")
      }

      // Validate response data
      if (!data.data || !data.data.exam || !data.data.questions) {
        throw new Error("Invalid exam data received from server")
      }

      setExamData(data.data)
      setTimeRemaining(data.data.exam.durationMinutes * 60)
      setIsLoading(false)
    } catch (err: any) {
      console.error("Error starting exam:", err)
      setError(err.message || "Failed to start exam")
      setIsLoading(false)
    }
  }

  const handleAnswerChange = (questionId: number, answer: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: answer,
    }))
  }

  const handleAutoSubmit = async () => {
    if (isSubmitting) return
    await handleSubmit(true)
  }

  const handleSubmit = async (isAuto = false) => {
    if (!examData) return

    const unansweredCount = examData.questions.length - Object.keys(answers).length

    if (!isAuto && unansweredCount > 0) {
      const confirmed = confirm(
        `You have ${unansweredCount} unanswered question(s). Are you sure you want to submit?`
      )
      if (!confirmed) return
    }

    setIsSubmitting(true)

    try {
      const token = localStorage.getItem("authToken")
      const submissionData = {
        attemptId: examData.attempt.id,
        answers: examData.questions.map((q) => ({
          questionId: q.id,
          answerText: answers[q.id] || "",
        })),
      }

      const response = await fetch(`/api/student/exams/${examId}/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(submissionData),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.error?.message || "Failed to submit exam")
      }

      // Redirect to results page
      router.push("/student/results")
    } catch (err: any) {
      setError(err.message)
      setIsSubmitting(false)
    }
  }

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const getAnsweredCount = () => Object.keys(answers).length

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading exam...</p>
        </div>
      </div>
    )
  }

  if (error && !examData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <AlertCircle size={48} className="text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <Link href="/student/dashboard">
            <button className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              Back to Dashboard
            </button>
          </Link>
        </div>
      </div>
    )
  }

  if (!examData || !examData.exam || !examData.questions) return null

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Fixed Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div>
              <h1 className="text-lg font-semibold text-gray-900">{examData.exam?.title || 'Exam'}</h1>
              <p className="text-sm text-gray-500">
                Question {getAnsweredCount()} of {examData.questions?.length || 0} answered
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div
                className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                  timeRemaining < 300 ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"
                }`}
              >
                <Clock size={20} />
                <span className="font-mono font-semibold">{formatTime(timeRemaining)}</span>
              </div>

              <button
                onClick={() => handleSubmit(false)}
                disabled={isSubmitting}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {isSubmitting ? "Submitting..." : "Submit Exam"}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Questions */}
        <div className="space-y-6">
          {examData.questions.map((question, index) => (
            <div key={question.id} className="bg-white rounded-lg shadow p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 text-sm font-medium rounded-full">
                      Question {index + 1}
                    </span>
                    <span className="text-sm text-gray-500">{question.marks} marks</span>
                    <span className="text-sm text-gray-500 capitalize">{question.difficulty}</span>
                  </div>
                  <p className="text-lg text-gray-900">{question.questionText}</p>
                </div>
                {answers[question.id] && (
                  <CheckCircle size={24} className="text-green-500 flex-shrink-0 ml-4" />
                )}
              </div>

              {/* Answer Input */}
              {question.questionType === "mcq" && question.options ? (
                <div className="space-y-3">
                  {question.options.map((option, optionIndex) => (
                    <label
                      key={optionIndex}
                      className={`flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        answers[question.id] === option
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${question.id}`}
                        value={option}
                        checked={answers[question.id] === option}
                        onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                        className="w-4 h-4"
                        style={{ accentColor: "#3B82F6" }}
                      />
                      <span className="text-gray-900">{option}</span>
                    </label>
                  ))}
                </div>
              ) : question.questionType === "true_false" ? (
                <div className="space-y-3">
                  {["True", "False"].map((option) => (
                    <label
                      key={option}
                      className={`flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        answers[question.id] === option
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${question.id}`}
                        value={option}
                        checked={answers[question.id] === option}
                        onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                        className="w-4 h-4"
                        style={{ accentColor: "#3B82F6" }}
                      />
                      <span className="text-gray-900">{option}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  value={answers[question.id] || ""}
                  onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                  placeholder="Type your answer here..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  rows={4}
                />
              )}
            </div>
          ))}
        </div>

        {/* Submit Button at Bottom */}
        <div className="mt-8 flex justify-center">
          <button
            onClick={() => handleSubmit(false)}
            disabled={isSubmitting}
            className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-lg"
          >
            {isSubmitting ? "Submitting..." : "Submit Exam"}
          </button>
        </div>
      </main>
    </div>
  )
}
