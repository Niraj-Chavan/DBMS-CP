"use client"

import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { Bell, User, LogOut, Settings } from "lucide-react"
import { useUser } from "@/app/providers"

export function Topbar() {
  const { user, logout } = useUser()
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleLogout = () => {
    logout()
  }

  return (
    <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between z-30">
      <div />
      <div className="flex items-center gap-4">
        {/* Notifications Button */}
        <div className="relative">
          <Link href="/admin/notifications">
            <button className="p-2 hover:bg-gray-100 rounded-md transition-colors relative">
              <Bell size={20} className="text-gray-600" />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full" style={{ backgroundColor: "#c85a54" }} />
            </button>
          </Link>
        </div>

        <div ref={dropdownRef} className="relative">
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="p-2 hover:bg-gray-100 rounded-md transition-colors focus:outline-none"
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
              style={{ backgroundColor: "#2b6cb0" }}
            >
              <span className="text-white font-semibold text-sm">{user?.avatar}</span>
            </div>
          </button>

          {/* Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-40">
              {/* User Info */}
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
                <p className="text-xs text-gray-500">{user?.email}</p>
                <span
                  className="inline-block text-xs font-medium text-white rounded px-2 py-1 mt-2"
                  style={{ backgroundColor: "#2b6cb0" }}
                >
                  {user?.role}
                </span>
              </div>

              {/* Menu Items */}
              <Link href="/admin/profile">
                <button
                  onClick={() => setIsDropdownOpen(false)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                >
                  <User size={16} className="text-gray-500" />
                  My Profile
                </button>
              </Link>

              <Link href="/admin/settings">
                <button
                  onClick={() => setIsDropdownOpen(false)}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                >
                  <Settings size={16} className="text-gray-500" />
                  Settings
                </button>
              </Link>

              {/* Logout */}
              <div className="border-t border-gray-100 pt-2">
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-3 transition-colors"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
