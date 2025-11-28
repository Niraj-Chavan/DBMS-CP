"use client"

import type React from "react"
import { useState } from "react"
import { LayoutWrapper } from "@/components/layout-wrapper"
import { Save, Upload, Lock, Shield } from "lucide-react"
import { useUser } from "@/app/providers"

export default function ProfilePage() {
  const { user } = useUser()
  const [formData, setFormData] = useState({
    firstName: "John",
    lastName: "Doe",
    email: "john.doe@university.edu",
    role: "Administrator",
    department: "Academic Affairs",
    phone: "+1 (555) 123-4567",
    bio: "Dedicated educator and exam administrator with 10+ years of experience.",
  })

  const [isSaving, setIsSaving] = useState(false)
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [show2FAModal, setShow2FAModal] = useState(false)
  const [passwordData, setPasswordData] = useState({
    current: "",
    new: "",
    confirm: "",
  })
  const [is2FAEnabled, setIs2FAEnabled] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setTimeout(() => {
      setIsSaving(false)
      alert("Profile updated successfully!")
    }, 500)
  }

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (passwordData.new !== passwordData.confirm) {
      alert("Passwords do not match!")
      return
    }
    if (passwordData.new.length < 8) {
      alert("Password must be at least 8 characters!")
      return
    }
    alert("Password changed successfully!")
    setPasswordData({ current: "", new: "", confirm: "" })
    setShowPasswordModal(false)
  }

  const handle2FAToggle = (e: React.FormEvent) => {
    e.preventDefault()
    setIs2FAEnabled(!is2FAEnabled)
    alert(`Two-Factor Authentication ${!is2FAEnabled ? "enabled" : "disabled"} successfully!`)
    setShow2FAModal(false)
  }

  return (
    <LayoutWrapper>
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-3xl font-semibold text-gray-900">Profile</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your personal information</p>
        </div>

        {/* Profile Header */}
        <div className="card flex items-center gap-4">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: "#2b6cb0" }}
          >
            <span className="text-2xl font-semibold text-white">
              {formData.firstName[0]}
              {formData.lastName[0]}
            </span>
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-900">
              {formData.firstName} {formData.lastName}
            </h2>
            <p className="text-sm text-gray-600">{formData.role}</p>
            <p className="text-xs text-gray-500 mt-1">{formData.email}</p>
          </div>
          <button className="button-secondary flex items-center gap-2">
            <Upload size={18} />
            Change Photo
          </button>
        </div>

        {/* Profile Form */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 pb-4 border-b border-gray-200">
            Personal Information
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} className="input-field" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
              <input type="tel" name="phone" value={formData.phone} onChange={handleChange} className="input-field" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                <input type="text" name="role" value={formData.role} disabled className="input-field opacity-50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                <input
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
              <textarea name="bio" value={formData.bio} onChange={handleChange} rows={3} className="input-field" />
            </div>

            <button type="submit" disabled={isSaving} className="button-primary flex items-center gap-2 mt-4 w-full">
              <Save size={18} />
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>

        {/* Account Security */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 pb-4 border-b border-gray-200">Security</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">Password</p>
                <p className="text-xs text-gray-500">Last changed 3 months ago</p>
              </div>
              <button onClick={() => setShowPasswordModal(true)} className="button-secondary text-sm">
                Change Password
              </button>
            </div>
            <div className="pt-3 border-t border-gray-200 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">Two-Factor Authentication</p>
                <p className="text-xs text-gray-500">{is2FAEnabled ? "Enabled" : "Not enabled"}</p>
              </div>
              <button onClick={() => setShow2FAModal(true)} className="button-secondary text-sm">
                {is2FAEnabled ? "Disable" : "Enable"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {showPasswordModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-sm w-full">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <Lock size={24} style={{ color: "#2b6cb0" }} />
                <h2 className="text-xl font-semibold text-gray-900">Change Password</h2>
              </div>
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                  <input
                    type="password"
                    value={passwordData.current}
                    onChange={(e) => setPasswordData({ ...passwordData, current: e.target.value })}
                    className="input-field w-full"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                  <input
                    type="password"
                    value={passwordData.new}
                    onChange={(e) => setPasswordData({ ...passwordData, new: e.target.value })}
                    className="input-field w-full"
                    required
                    minLength={8}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                  <input
                    type="password"
                    value={passwordData.confirm}
                    onChange={(e) => setPasswordData({ ...passwordData, confirm: e.target.value })}
                    className="input-field w-full"
                    required
                    minLength={8}
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => setShowPasswordModal(false)} className="button-secondary flex-1">
                    Cancel
                  </button>
                  <button type="submit" className="button-primary flex-1">
                    Update Password
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {show2FAModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-sm w-full">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <Shield size={24} style={{ color: "#2b6cb0" }} />
                <h2 className="text-xl font-semibold text-gray-900">Two-Factor Authentication</h2>
              </div>
              <form onSubmit={handle2FAToggle} className="space-y-4">
                <p className="text-sm text-gray-600">
                  {is2FAEnabled
                    ? "Two-factor authentication is currently enabled. You can disable it here."
                    : "Two-factor authentication adds an extra layer of security to your account. You will need to provide an additional verification code when logging in."}
                </p>
                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => setShow2FAModal(false)} className="button-secondary flex-1">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="button-primary flex-1"
                    style={{ backgroundColor: is2FAEnabled ? "#c85a54" : "#2b6cb0" }}
                  >
                    {is2FAEnabled ? "Disable 2FA" : "Enable 2FA"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </LayoutWrapper>
  )
}
