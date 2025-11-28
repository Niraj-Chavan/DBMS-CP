"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { LayoutWrapper } from "@/components/layout-wrapper"
import {
  Users,
  Check,
  X,
  AlertCircle,
  Loader2,
  BookOpen,
  ArrowLeft,
} from "lucide-react"

interface Course {
  id: number
  code: string
  name: string
  semester: number
  department: string
  academicYear: string
  totalEnrollments?: number
  activeEnrollments?: number
}

interface Exam {
  id: number
  title: string
  subjectName: string
  subjectCode: string
}

interface Student {
  id: number
  candidateId: number
  name: string
  email: string
  rollNumber: string
  courseCode: string
  courseName: string
}

export default function AssignCoursesPage() {
  const router = useRouter()
  const params = useParams()
  const examId = params.id as string

  const [exam, setExam] = useState<Exam | null>(null)
  const [courses, setCourses] = useState<Course[]>([])
  const [assignedCourseIds, setAssignedCourseIds] = useState<number[]>([])
  const [selectedCourseIds, setSelectedCourseIds] = useState<number[]>([])
  const [affectedStudents, setAffectedStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [showStudentList, setShowStudentList] = useState(false)

  // Filters
  const [departmentFilter, setDepartmentFilter] = useState("")
  const [semesterFilter, setSemesterFilter] = useState("")

  useEffect(() => {
    fetchData()
  }, [examId])

  useEffect(() => {
    if (selectedCourseIds.length > 0) {
      fetchAffectedStudents()
    } else {
      setAffectedStudents([])
    }
  }, [selectedCourseIds])

  const fetchData = async () => {
    try {
      const token = localStorage.getItem("authToken")

      if (!token) {
        setError("Authentication required. Please log in again.")
        setLoading(false)
        return
      }

      // Fetch exam details
      const examRes = await fetch(`/api/exams/${examId}`)
      const examData = await examRes.json()

      if (examData.success) {
        setExam(examData.data)
      }

      // Fetch all courses
      const coursesRes = await fetch("/api/admin/courses", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const coursesData = await coursesRes.json()

      if (coursesData.success) {
        setCourses(coursesData.data)
      }

      // Fetch currently assigned courses
      const assignedRes = await fetch(`/api/admin/exams/${examId}/courses`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const assignedData = await assignedRes.json()

      if (assignedData.success) {
        const assignedIds = assignedData.data.map((c: Course) => c.id)
        setAssignedCourseIds(assignedIds)
        setSelectedCourseIds(assignedIds)
      }
    } catch (err) {
      console.error("Error fetching data:", err)
      setError("Failed to load data")
    } finally {
      setLoading(false)
    }
  }

  const fetchAffectedStudents = async () => {
    try {
      const token = localStorage.getItem("authToken")
      if (!token || selectedCourseIds.length === 0) return

      const response = await fetch(
        `/api/admin/courses/students?courseIds=${selectedCourseIds.join(",")}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()
      if (data.success) {
        setAffectedStudents(data.data)
      }
    } catch (err) {
      console.error("Error fetching affected students:", err)
    }
  }

  const toggleCourseSelection = (courseId: number) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    )
  }

  const handleSave = async () => {
    setError("")
    setSaving(true)

    try {
      const token = localStorage.getItem("authToken")

      const response = await fetch(`/api/admin/exams/${examId}/assign-courses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          courseIds: selectedCourseIds,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error?.message || "Failed to assign courses")
      }

      setSuccess(true)
      setAssignedCourseIds(selectedCourseIds)

      setTimeout(() => {
        router.push("/admin/exams")
      }, 1500)
    } catch (err: any) {
      setError(err.message || "Failed to assign courses")
    } finally {
      setSaving(false)
    }
  }

  const filteredCourses = courses.filter((course) => {
    if (departmentFilter && course.department !== departmentFilter) return false
    if (semesterFilter && course.semester.toString() !== semesterFilter) return false
    return true
  })

  const departments = Array.from(new Set(courses.map((c) => c.department)))
  const semesters = Array.from(new Set(courses.map((c) => c.semester))).sort()

  const hasChanges =
    JSON.stringify([...selectedCourseIds].sort()) !==
    JSON.stringify([...assignedCourseIds].sort())

  if (loading) {
    return (
      <LayoutWrapper>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <Loader2 size={48} className="text-indigo-600 mx-auto mb-4 animate-spin" />
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </LayoutWrapper>
    )
  }

  return (
    <LayoutWrapper>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push("/admin/exams")}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex-1">
            <h1 className="text-3xl font-semibold text-gray-900">Assign Courses to Exam</h1>
            {exam && (
              <p className="text-sm text-gray-500 mt-1">
                {exam.title} - {exam.subjectCode}
              </p>
            )}
          </div>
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
            <p className="text-sm text-green-800">
              Courses assigned successfully! Redirecting...
            </p>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Courses</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{courses.length}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <BookOpen className="text-blue-600" size={24} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Currently Assigned</p>
                <p className="text-2xl font-bold text-green-600 mt-1">
                  {assignedCourseIds.length}
                </p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <Check className="text-green-600" size={24} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Selected Courses</p>
                <p className="text-2xl font-bold text-indigo-600 mt-1">
                  {selectedCourseIds.length}
                </p>
              </div>
              <div className="p-3 bg-indigo-100 rounded-lg">
                <BookOpen className="text-indigo-600" size={24} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Affected Students</p>
                <p className="text-2xl font-bold text-purple-600 mt-1">
                  {affectedStudents.length}
                </p>
              </div>
              <div className="p-3 bg-purple-100 rounded-lg">
                <Users className="text-purple-600" size={24} />
              </div>
            </div>
            {affectedStudents.length > 0 && (
              <button
                onClick={() => setShowStudentList(!showStudentList)}
                className="text-xs text-indigo-600 hover:text-indigo-700 mt-2 underline"
              >
                {showStudentList ? "Hide" : "View"} student list
              </button>
            )}
          </div>
        </div>

        {/* Student List */}
        {showStudentList && affectedStudents.length > 0 && (
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Students Who Will Get Access ({affectedStudents.length})
              </h2>
              <button
                onClick={() => setShowStudentList(false)}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <X size={20} />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Roll Number
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Name
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Email
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Course
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {affectedStudents.map((student) => (
                    <tr key={student.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {student.rollNumber}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">{student.name}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{student.email}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {student.courseCode}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="card">
          <div className="flex flex-col md:flex-row gap-4">
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <select
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">All Semesters</option>
              {semesters.map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>

            {(departmentFilter || semesterFilter) && (
              <button
                onClick={() => {
                  setDepartmentFilter("")
                  setSemesterFilter("")
                }}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Course Selection */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Select Courses ({filteredCourses.length})
          </h2>

          {filteredCourses.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen size={48} className="text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No courses found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCourses.map((course) => {
                const isSelected = selectedCourseIds.includes(course.id)
                const wasAssigned = assignedCourseIds.includes(course.id)

                return (
                  <label
                    key={course.id}
                    className={`relative flex items-start gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                      isSelected
                        ? "border-indigo-500 bg-indigo-50"
                        : "border-gray-200 hover:border-indigo-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleCourseSelection(course.id)}
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-1">
                        <p className="font-medium text-gray-900">{course.code}</p>
                        {wasAssigned && !isSelected && (
                          <span className="text-xs px-2 py-0.5 bg-red-100 text-red-700 rounded">
                            Removing
                          </span>
                        )}
                        {!wasAssigned && isSelected && (
                          <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded">
                            Adding
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{course.name}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <span>{course.department}</span>
                        <span>•</span>
                        <span>Sem {course.semester}</span>
                      </div>
                      {course.activeEnrollments !== undefined && (
                        <p className="text-xs text-gray-500 mt-1">
                          {course.activeEnrollments} active students
                        </p>
                      )}
                    </div>
                  </label>
                )
              })}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between card">
          <div className="text-sm text-gray-600">
            {hasChanges ? (
              <span className="text-orange-600 font-medium">You have unsaved changes</span>
            ) : (
              <span>No changes to save</span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push("/admin/exams")}
              className="px-6 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !hasChanges}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {saving && <Loader2 size={18} className="animate-spin" />}
              {saving ? "Saving..." : "Save Assignment"}
            </button>
          </div>
        </div>
      </div>
    </LayoutWrapper>
  )
}
