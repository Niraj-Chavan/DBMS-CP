"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { LayoutWrapper } from "@/components/layout-wrapper"
import {
  BookOpen,
  Users,
  Calendar,
  Clock,
  Award,
  ArrowLeft,
  Plus,
  X,
  CheckCircle,
} from "lucide-react"

interface Exam {
  id: number
  title: string
  description: string
  subjectName: string
  durationMinutes: number
  totalMarks: number
  passingMarks: number
  scheduledDate: string | null
  status: string
}

interface Course {
  id: number
  code: string
  name: string
  department: string
  semester: number
  totalEnrollments: number
  activeEnrollments: number
}

interface AssignedCourse {
  id: number
  code: string
  name: string
  department: string
  semester: number
  totalEnrollments: number
  activeEnrollments: number
  assignedAt: string
}

interface AssignedStudent {
  id: number
  name: string
  email: string
  enrollmentNumber: string
  department: string
  semester: number
  courseName: string
  courseCode: string
}

export default function ExamDetailPage() {
  const router = useRouter()
  const params = useParams()
  const examId = params.id as string

  const [exam, setExam] = useState<Exam | null>(null)
  const [assignedCourses, setAssignedCourses] = useState<AssignedCourse[]>([])
  const [assignedStudents, setAssignedStudents] = useState<AssignedStudent[]>([])
  const [availableCourses, setAvailableCourses] = useState<Course[]>([])
  const [selectedCourses, setSelectedCourses] = useState<number[]>([])
  const [loading, setLoading] = useState(true)
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [showStudentsModal, setShowStudentsModal] = useState(false)
  const [assigning, setAssigning] = useState(false)

  useEffect(() => {
    fetchExamDetails()
    fetchAssignedCourses()
    fetchAvailableCourses()
    fetchAssignedStudents()
  }, [examId])

  const fetchExamDetails = async () => {
    try {
      const response = await fetch(`/api/exams/${examId}`)
      const data = await response.json()

      if (data.success) {
        setExam(data.data)
      }
    } catch (error) {
      console.error("Error fetching exam:", error)
    }
  }

  const fetchAssignedCourses = async () => {
    try {
      const response = await fetch(`/api/admin/exams/${examId}/courses`)
      const data = await response.json()

      if (data.success) {
        setAssignedCourses(data.data)
      }
    } catch (error) {
      console.error("Error fetching assigned courses:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchAvailableCourses = async () => {
    try {
      const response = await fetch("/api/courses")
      const data = await response.json()

      if (data.success) {
        setAvailableCourses(data.data)
      }
    } catch (error) {
      console.error("Error fetching courses:", error)
    }
  }

  const fetchAssignedStudents = async () => {
    try {
      const response = await fetch(`/api/admin/exams/${examId}/students`)
      const data = await response.json()

      if (data.success) {
        setAssignedStudents(data.data)
      }
    } catch (error) {
      console.error("Error fetching assigned students:", error)
    }
  }

  const handleAssignCourses = async () => {
    if (selectedCourses.length === 0) return

    setAssigning(true)
    try {
      const response = await fetch(`/api/admin/exams/${examId}/assign-courses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          courseIds: selectedCourses,
        }),
      })

      const data = await response.json()

      if (data.success) {
        // Refresh assigned courses and students
        await fetchAssignedCourses()
        await fetchAssignedStudents()
        setShowAssignModal(false)
        setSelectedCourses([])
      } else {
        alert(data.error?.message || "Failed to assign courses")
      }
    } catch (error) {
      console.error("Error assigning courses:", error)
      alert("Failed to assign courses")
    } finally {
      setAssigning(false)
    }
  }

  const toggleCourseSelection = (courseId: number) => {
    setSelectedCourses((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    )
  }

  const getTotalStudents = () => {
    return assignedCourses.reduce((sum, course) => sum + course.activeEnrollments, 0)
  }

  if (loading) {
    return (
      <LayoutWrapper>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading exam details...</p>
          </div>
        </div>
      </LayoutWrapper>
    )
  }

  if (!exam) {
    return (
      <LayoutWrapper>
        <div className="text-center py-12">
          <p className="text-gray-600">Exam not found</p>
          <button
            onClick={() => router.push("/admin/exams")}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Back to Exams
          </button>
        </div>
      </LayoutWrapper>
    )
  }

  return (
    <LayoutWrapper>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push("/admin/exams")}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="text-3xl font-semibold text-gray-900">{exam.title}</h1>
              <p className="text-sm text-gray-500 mt-1">{exam.subjectName}</p>
            </div>
          </div>
          <span
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              exam.status === "published"
                ? "bg-green-100 text-green-800"
                : "bg-yellow-100 text-yellow-800"
            }`}
          >
            {exam.status.toUpperCase()}
          </span>
        </div>

        {/* Exam Details */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Clock size={24} className="text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Duration</p>
                <p className="text-xl font-bold text-gray-900">{exam.durationMinutes} min</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Award size={24} className="text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Marks</p>
                <p className="text-xl font-bold text-gray-900">{exam.totalMarks}</p>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-100 rounded-lg">
                <CheckCircle size={24} className="text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Passing Marks</p>
                <p className="text-xl font-bold text-gray-900">{exam.passingMarks}</p>
              </div>
            </div>
          </div>

          <div className="card cursor-pointer hover:shadow-lg transition-shadow" onClick={() => setShowStudentsModal(true)}>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-orange-100 rounded-lg">
                <Users size={24} className="text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Students</p>
                <p className="text-xl font-bold text-gray-900">{assignedStudents.length}</p>
                <p className="text-xs text-blue-600 mt-1">Click to view list</p>
              </div>
            </div>
          </div>
        </div>

        {/* Assigned Courses */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Assigned Courses</h2>
            <button
              onClick={() => setShowAssignModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus size={20} />
              Assign Courses
            </button>
          </div>

          {assignedCourses.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-lg">
              <BookOpen size={48} className="text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-2">No courses assigned yet</p>
              <p className="text-sm text-gray-500">
                Assign courses to make this exam available to students
              </p>
              <button
                onClick={() => setShowAssignModal(true)}
                className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Assign Courses
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Course
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Department
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Semester
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Students
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Assigned
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {assignedCourses.map((course) => (
                    <tr key={course.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">{course.name}</div>
                        <div className="text-sm text-gray-500">{course.code}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">{course.department}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">Semester {course.semester}</td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">{course.activeEnrollments} active</div>
                        <div className="text-xs text-gray-500">{course.totalEnrollments} total</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(course.assignedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Assign Courses Modal */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-gray-900">Assign Courses</h3>
                <button
                  onClick={() => setShowAssignModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              <p className="text-sm text-gray-500 mt-2">
                Select courses to assign this exam to. Students enrolled in these courses will be able to take the exam.
              </p>
            </div>

            <div className="p-6 overflow-y-auto max-h-[50vh]">
              {availableCourses.length === 0 ? (
                <p className="text-center text-gray-500 py-8">No courses available</p>
              ) : (
                <div className="space-y-2">
                  {availableCourses.map((course) => {
                    const isAssigned = assignedCourses.some((ac) => ac.id === course.id)
                    const isSelected = selectedCourses.includes(course.id)

                    return (
                      <div
                        key={course.id}
                        className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                          isAssigned
                            ? "border-green-300 bg-green-50 cursor-not-allowed"
                            : isSelected
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                        onClick={() => !isAssigned && toggleCourseSelection(course.id)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                checked={isAssigned || isSelected}
                                disabled={isAssigned}
                                onChange={() => {}}
                                className="w-5 h-5"
                              />
                              <div>
                                <p className="font-medium text-gray-900">{course.name}</p>
                                <p className="text-sm text-gray-500">
                                  {course.code} • {course.department} • Semester {course.semester}
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-medium text-gray-900">
                              {course.activeEnrollments} students
                            </p>
                            {isAssigned && (
                              <span className="text-xs text-green-600">Already assigned</span>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 bg-gray-50">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  {selectedCourses.length} course(s) selected
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowAssignModal(false)}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAssignCourses}
                    disabled={selectedCourses.length === 0 || assigning}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {assigning ? "Assigning..." : "Assign Courses"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </LayoutWrapper>
  )
}
