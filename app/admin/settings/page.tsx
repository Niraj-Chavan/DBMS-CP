"use client"

import type React from "react"

import { useState } from "react"
import { LayoutWrapper } from "@/components/layout-wrapper"
import { Save, Globe, Bell, Lock } from "lucide-react"

export default function SettingsPage() {
  const [accountData, setAccountData] = useState({
    firstName: "John",
    lastName: "Doe",
    email: "john@university.edu",
    newPassword: "",
  })

  const [institutionData, setInstitutionData] = useState({
    name: "Academic Excellence University",
    code: "AEU001",
    contactEmail: "contact@university.edu",
    address: "123 University Avenue, City, Country",
  })

  const [notificationPreferences, setNotificationPreferences] = useState({
    emailNewExams: true,
    resultsReady: true,
    weeklySummary: false,
  })

  const [isSaving, setIsSaving] = useState(false)

  const handleAccountChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setAccountData((prev) => ({ ...prev, [name]: value }))
  }

  const handleInstitutionChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setInstitutionData((prev) => ({ ...prev, [name]: value }))
  }

  const handleNotificationChange = (key: string) => {
    setNotificationPreferences((prev) => ({ ...prev, [key]: !prev[key as keyof typeof prev] }))
  }

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setTimeout(() => {
      setIsSaving(false)
      setAccountData((prev) => ({ ...prev, newPassword: "" }))
      alert("Account settings saved!")
    }, 500)
  }

  const handleSaveInstitution = (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setTimeout(() => {
      setIsSaving(false)
      alert("Institution details saved!")
    }, 500)
  }

  return (
    <LayoutWrapper>
      <div className="space-y-6 max-w-2xl">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-semibold text-gray-900">Settings</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your account and system settings</p>
        </div>

        {/* Account Settings */}
        <div className="card">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-200">
            <Lock size={20} style={{ color: "#2b6cb0" }} />
            <h2 className="text-lg font-semibold text-gray-900">Account Settings</h2>
          </div>

          <form onSubmit={handleSaveAccount} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                <input
                  type="text"
                  placeholder="John"
                  name="firstName"
                  value={accountData.firstName}
                  onChange={handleAccountChange}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                <input
                  type="text"
                  placeholder="Doe"
                  name="lastName"
                  value={accountData.lastName}
                  onChange={handleAccountChange}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <input
                type="email"
                placeholder="john@university.edu"
                name="email"
                value={accountData.email}
                onChange={handleAccountChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Change Password</label>
              <input
                type="password"
                placeholder="Enter new password"
                name="newPassword"
                value={accountData.newPassword}
                onChange={handleAccountChange}
                className="input-field"
              />
              <p className="text-xs text-gray-500 mt-1">Leave blank to keep current password</p>
            </div>

            <button type="submit" disabled={isSaving} className="button-primary flex items-center gap-2 mt-4">
              <Save size={18} />
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>

        {/* Institution Settings */}
        <div className="card">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-200">
            <Globe size={20} style={{ color: "#2b6cb0" }} />
            <h2 className="text-lg font-semibold text-gray-900">Institution Details</h2>
          </div>

          <form onSubmit={handleSaveInstitution} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Institution Name</label>
              <input
                type="text"
                placeholder="Academic Excellence University"
                name="name"
                value={institutionData.name}
                onChange={handleInstitutionChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Institution Code</label>
              <input
                type="text"
                placeholder="AEU001"
                name="code"
                value={institutionData.code}
                onChange={handleInstitutionChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email</label>
              <input
                type="email"
                placeholder="contact@university.edu"
                name="contactEmail"
                value={institutionData.contactEmail}
                onChange={handleInstitutionChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <textarea
                placeholder="Institution address..."
                rows={3}
                name="address"
                value={institutionData.address}
                onChange={handleInstitutionChange}
                className="input-field"
              />
            </div>

            <button type="submit" disabled={isSaving} className="button-primary flex items-center gap-2 mt-4">
              <Save size={18} />
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>

        {/* Appearance Settings */}
        <div className="card">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-200">
            <Bell size={20} style={{ color: "#2b6cb0" }} />
            <h2 className="text-lg font-semibold text-gray-900">Appearance & Notifications</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">
                <span>Theme</span>
                <p className="text-xs text-gray-500 font-normal">Currently using Light theme</p>
              </label>
              <button className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md text-sm hover:bg-gray-200 transition-colors">
                Light
              </button>
            </div>

            <div className="pt-4 border-t border-gray-200 space-y-3">
              <h3 className="text-sm font-medium text-gray-700">Notification Preferences</h3>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={notificationPreferences.emailNewExams}
                  onChange={() => handleNotificationChange("emailNewExams")}
                  className="w-4 h-4 rounded"
                />
                <span className="text-sm text-gray-700">Email notifications for new exams</span>
              </label>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={notificationPreferences.resultsReady}
                  onChange={() => handleNotificationChange("resultsReady")}
                  className="w-4 h-4 rounded"
                />
                <span className="text-sm text-gray-700">Results ready notifications</span>
              </label>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={notificationPreferences.weeklySummary}
                  onChange={() => handleNotificationChange("weeklySummary")}
                  className="w-4 h-4 rounded"
                />
                <span className="text-sm text-gray-700">Weekly summary emails</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </LayoutWrapper>
  )
}
