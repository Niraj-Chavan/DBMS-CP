"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { LayoutWrapper } from "@/components/layout-wrapper"
import { DataTable } from "@/components/data-table"
import { Search, Download } from "lucide-react"

interface Certification {
  id: number
  resultId: number
  candidateId: number
  candidateName?: string
  examId: number
  examTitle?: string
  certificateNumber: string
  issueDate: string
  filePath: string
}

export default function CertificationsPage() {
  const [certifications, setCertifications] = useState<Certification[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchCertifications()
  }, [])

  const fetchCertifications = async () => {
    try {
      setIsLoading(true)
      const response = await fetch("/api/certifications?limit=100")
      const data = await response.json()

      if (data.success) {
        setCertifications(data.data || [])
      }
    } catch (error) {
      console.error("Error fetching certifications:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDownloadCertificate = (id: number, certificateNumber: string) => {
    window.open(`/api/certifications/${id}/download`, "_blank")
  }

  const filteredCertifications = certifications.filter(
    (cert) =>
      cert.certificateNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cert.candidateName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cert.examTitle?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <LayoutWrapper>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-gray-900">Certifications</h1>
            <p className="text-sm text-gray-500 mt-1">View and download issued certificates</p>
          </div>
        </div>

        {/* Search */}
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search certifications..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10"
            />
          </div>
        </div>

        {/* Table */}
        <div className="card">
          {isLoading ? (
            <div className="text-center py-8 text-gray-500">Loading certifications...</div>
          ) : filteredCertifications.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No certifications found</div>
          ) : (
            <DataTable
              columns={[
                { header: "Certificate #", accessor: "certificateNumber", width: "w-32" },
                { header: "Candidate", accessor: "candidateName" },
                { header: "Exam", accessor: "examTitle" },
                {
                  header: "Issue Date",
                  accessor: "issueDate",
                  render: (value) => new Date(String(value)).toLocaleDateString(),
                  width: "w-32",
                },
                {
                  header: "Download",
                  accessor: "id",
                  render: (_, row: any) => (
                    <button
                      onClick={() => handleDownloadCertificate(row.id, row.certificateNumber)}
                      className="button-icon"
                      title="Download Certificate"
                    >
                      <Download size={16} />
                    </button>
                  ),
                  width: "w-20",
                },
              ]}
              data={filteredCertifications}
            />
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">Showing {filteredCertifications.length} certifications</p>
        </div>
      </div>
    </LayoutWrapper>
  )
}
