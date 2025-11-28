"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  BookOpen,
  LogOut,
  User,
  Mail,
  Phone,
  Calendar,
  Award,
  GraduationCap,
  ArrowLeft,
  Edit,
  Save,
  X,
} from "lucide-react"

interface StudentProfile {
  id: number
  name: string
  email: string
  enrollmentNumber: string
  department: string
  semester: number
  phone: string
  userId: number
}

interface Stats {
  totalExams: number
  passedExams: number
  averageScore: number
  certificatesEarned: number
}

export default function StudentProfilePage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [stats, setStats] = useState<Stats>({
    totalExams: 0,
    passedExams: 0,
    averageScore: 0,
    certificatesEarned: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [editedProfile, setEditedProfile] = useState<Partial<StudentProfile>>({})
  const [error, setError] = useState("")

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
    fetchProfileData(token)
  }, [router])

  const fetchProfileData = async (token: string) => {
    try {
      // Fetch profile and stats in parallel
      const [profileRes, resultsRes, certsRes] = await Promise.all([
        fetch("/api/student/profile", {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => ({ ok: false })),
        fetch("/api/student/results", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/student/certificates", {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => ({ ok: false, json: async () => ({ data: [] }) })),
      ])

      // Get profile data (if endpoint exists, otherwise use mock data)
      if (profileRes.ok) {
        const profileData = await profileRes.json()
        setProfile(profileData.data)
        setEditedProfile(profileData.data)
      } else {
        // Mock profile data if API doesn't exist yet
        const mockProfile = {
          id: 1,
          name: user?.email?.split("@")[0] || "Student",
          email: user?.email || "",
          enrollmentNumber: "VITP2023CSE001",
          department: "CSE",
          semester: 5,
          phone: "+91-9876543210",
          userId: user?.id || 1,
        }
        setProfile(mockProfile)
        setEditedProfile(mockProfile)
      }

      // Calculate stats from results
      if (resultsRes.ok) {
        const resultsData = await resultsRes.json()
        const results = resultsData.data || []
        const passedExams = results.filter((r: any) => r.status === "pass").length
        const averageScore =
          results.length > 0
            ? results.reduce((sum: number, r: any) => sum + r.percentage, 0) / results.length
            : 0

        setStats({
          totalExams: results.length,
          passedExams,
          averageScore,
          certificatesEarned: 0,
        })
      }

      // Get certificates count
      if (certsRes.ok) {
        const certsData = await certsRes.json()
        setStats((prev) => ({
          ...prev,
          certificatesEarned: certsData.data?.length || 0,
        }))
      }

      setIsLoading(false)
    } catch (err: any) {
      setError("Failed to load profile data")
      setIsLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("authToken")
    localStorage.removeItem("user")
    document.cookie = "authToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT"
    document.cookie = "user=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT"
    router.push("/student/login")
  }

  const handleEdit = () => {
    setIsEditing(true)
  }

  const handleCancel = () => {
    setIsEditing(false)
    setEditedProfile(profile || {})
  }

  const handleSave = async () => {
    // TODO: Implement save functionality when API is ready
    setProfile({ ...profile, ...editedProfile } as StudentProfile)
    setIsEditing(false)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">Failed to load profile</p>
          <Link href="/student/dashboard">
            <button className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg">
              Back to Dashboard
            </button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <Link href="/student/dashboard">
                <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <ArrowLeft size={20} className="text-gray-600" />
                </button>
              </Link>
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-blue-600">
                <User size={24} className="text-white" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">My Profile</h1>
                <p className="text-xs text-gray-500">Student Information</p>
              </div>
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
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Card */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow">
              {/* Profile Header */}
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                      <span className="text-3xl font-bold text-white">
                        {profile.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">{profile.name}</h2>
                      <p className="text-gray-600">{profile.enrollmentNumber}</p>
                      <span className="inline-block mt-1 px-3 py-1 bg-blue-100 text-blue-700 text-sm font-medium rounded-full">
                        {profile.department} - Semester {profile.semester}
                      </span>
                    </div>
                  </div>
                  {!isEditing ? (
                    <button
                      onClick={handleEdit}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                    >
                      <Edit size={16} />
                      Edit Profile
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={handleSave}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
                      >
                        <Save size={16} />
                        Save
                      </button>
                      <button
                        onClick={handleCancel}
                        className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors flex items-center gap-2"
                      >
                        <X size={16} />
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Profile Details */}
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Personal Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Mail size={16} className="inline mr-2" />
                      Email Address
                    </label>
                    {isEditing ? (
                      <input
                        type="email"
                        value={editedProfile.email || ""}
                        onChange={(e) =>
                          setEditedProfile({ ...editedProfile, email: e.target.value })
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    ) : (
                      <p className="text-gray-900">{profile.email}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Phone size={16} className="inline mr-2" />
                      Phone Number
                    </label>
                    {isEditing ? (
                      <input
                        type="tel"
                        value={editedProfile.phone || ""}
                        onChange={(e) =>
                          setEditedProfile({ ...editedProfile, phone: e.target.value })
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    ) : (
                      <p className="text-gray-900">{profile.phone}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <GraduationCap size={16} className="inline mr-2" />
                      Department
                    </label>
                    <p className="text-gray-900">{profile.department}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Calendar size={16} className="inline mr-2" />
                      Current Semester
                    </label>
                    <p className="text-gray-900">Semester {profile.semester}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <BookOpen size={16} className="inline mr-2" />
                      Enrollment Number
                    </label>
                    <p className="text-gray-900">{profile.enrollmentNumber}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Sidebar */}
          <div className="space-y-6">
            {/* Academic Stats */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Academic Stats</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                      <BookOpen size={20} className="text-white" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Total Exams</p>
                      <p className="text-xl font-bold text-gray-900">{stats.totalExams}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center">
                      <Award size={20} className="text-white" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Passed</p>
                      <p className="text-xl font-bold text-gray-900">{stats.passedExams}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center">
                      <GraduationCap size={20} className="text-white" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Average Score</p>
                      <p className="text-xl font-bold text-gray-900">
                        {stats.averageScore.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-600 rounded-lg flex items-center justify-center">
                      <Award size={20} className="text-white" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Certificates</p>
                      <p className="text-xl font-bold text-gray-900">{stats.certificatesEarned}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Link href="/student/dashboard">
                  <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-left">
                    View Dashboard
                  </button>
                </Link>
                <Link href="/student/results">
                  <button className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-left">
                    View Results
                  </button>
                </Link>
                <Link href="/student/dashboard?tab=certificates">
                  <button className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-left">
                    My Certificates
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
