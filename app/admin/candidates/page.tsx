"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { LayoutWrapper } from "@/components/layout-wrapper"
import { DataTable } from "@/components/data-table"
import { Plus, Search } from "lucide-react"

const statusColors: Record<string, string> = {
  Active: "badge-success",
  Blocked: "badge-error",
}

interface Candidate {
  id: number
  name: string
  email: string
  enrollmentNumber: string
  department: string
  semester: number
  phone?: string
}

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [showAddModal, setShowAddModal] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    enrollmentNumber: "",
    department: "",
    semester: "1",
    phone: "",
  })

  useEffect(() => {
    fetchCandidates()
  }, [currentPage, searchTerm])

  const fetchCandidates = async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: "10",
      })

      if (searchTerm) {
        params.append("search", searchTerm)
      }

      const response = await fetch(`/api/candidates?${params}`)
      const data = await response.json()

      if (data.success) {
        setCandidates(data.data || [])
        setTotalPages(data.pagination?.totalPages || 1)
        setTotalCount(data.pagination?.total || 0)
      }
    } catch (error) {
      console.error("Error fetching candidates:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleAddCandidate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name || !formData.email || !formData.enrollmentNumber || !formData.department) {
      alert("Please fill in all required fields")
      return
    }

    try {
      const response = await fetch("/api/candidates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          enrollmentNumber: formData.enrollmentNumber,
          department: formData.department,
          semester: parseInt(formData.semester),
          phone: formData.phone || undefined,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setFormData({ name: "", email: "", enrollmentNumber: "", department: "", semester: "1", phone: "" })
        setShowAddModal(false)
        fetchCandidates()
      } else {
        alert(data.error?.message || "Failed to create candidate")
      }
    } catch (error) {
      console.error("Error creating candidate:", error)
      alert("An error occurred while creating the candidate")
    }
  }

  const handleDeleteCandidate = async (id: number) => {
    if (!confirm("Are you sure you want to delete this candidate?")) {
      return
    }

    try {
      const response = await fetch(`/api/candidates/${id}`, {
        method: "DELETE",
      })

      const data = await response.json()

      if (data.success) {
        fetchCandidates()
      } else {
        alert(data.error?.message || "Failed to delete candidate")
      }
    } catch (error) {
      console.error("Error deleting candidate:", error)
      alert("An error occurred while deleting the candidate")
    }
  }

  return (
    <LayoutWrapper>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-gray-900">Candidates</h1>
            <p className="text-sm text-gray-500 mt-1">Manage exam candidates and their enrollment</p>
          </div>
          <button onClick={() => setShowAddModal(true)} className="button-primary flex items-center gap-2">
            <Plus size={18} />
            Add Candidate
          </button>
        </div>

        {/* Search */}
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search candidates..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10"
            />
          </div>
        </div>

        {/* Table */}
        <div className="card">
          {isLoading ? (
            <div className="text-center py-8 text-gray-500">Loading candidates...</div>
          ) : candidates.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No candidates found</div>
          ) : (
            <DataTable
              columns={[
                { header: "Enrollment #", accessor: "enrollmentNumber", width: "w-32" },
                { header: "Name", accessor: "name" },
                { header: "Email", accessor: "email" },
                { header: "Department", accessor: "department", width: "w-24" },
                { header: "Semester", accessor: "semester", width: "w-20" },
                {
                  header: "Actions",
                  accessor: "id",
                  render: (_, row: any) => (
                    <button
                      onClick={() => handleDeleteCandidate(row.id)}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      Delete
                    </button>
                  ),
                  width: "w-20",
                },
              ]}
              data={candidates}
            />
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">
            Showing {candidates.length > 0 ? (currentPage - 1) * 10 + 1 : 0} to{" "}
            {Math.min(currentPage * 10, totalCount)} of {totalCount}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-2 py-1 border border-gray-300 rounded-md text-sm hover:bg-gray-50 disabled:opacity-50"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`px-3 py-1 rounded-md text-sm ${
                  currentPage === page ? "text-white" : "border border-gray-300 hover:bg-gray-50"
                }`}
                style={currentPage === page ? { backgroundColor: "#2b6cb0" } : {}}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-2 py-1 border border-gray-300 rounded-md text-sm hover:bg-gray-50 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add Candidate Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-md max-w-md w-full card">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Add Candidate</h2>
              <button onClick={() => setShowAddModal(false)} className="text-gray-500 hover:text-gray-700">
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCandidate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g., Aarav Sharma"
                  name="name"
                  value={formData.name}
                  onChange={handleFormChange}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                <input
                  type="email"
                  placeholder="e.g., aarav@vitp.edu"
                  name="email"
                  value={formData.email}
                  onChange={handleFormChange}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Enrollment Number *</label>
                <input
                  type="text"
                  placeholder="e.g., VITP2023CSE001"
                  name="enrollmentNumber"
                  value={formData.enrollmentNumber}
                  onChange={handleFormChange}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department *</label>
                <select
                  name="department"
                  value={formData.department}
                  onChange={handleFormChange}
                  className="input-field"
                  required
                >
                  <option value="">-- Select --</option>
                  <option value="CSE">Computer Science and Engineering</option>
                  <option value="ECE">Electronics and Communication</option>
                  <option value="MEC">Mechanical Engineering</option>
                  <option value="CIV">Civil Engineering</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Semester *</label>
                <select
                  name="semester"
                  value={formData.semester}
                  onChange={handleFormChange}
                  className="input-field"
                  required
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input
                  type="text"
                  placeholder="e.g., +91 9876543210"
                  name="phone"
                  value={formData.phone}
                  onChange={handleFormChange}
                  className="input-field"
                />
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-gray-200">
                <button type="button" onClick={() => setShowAddModal(false)} className="button-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" className="button-primary flex-1">
                  Add Candidate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </LayoutWrapper>
  )
}
