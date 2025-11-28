"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import {
  Menu,
  X,
  LayoutDashboard,
  FileText,
  HelpCircle,
  Users,
  Award,
  BarChart3,
  Settings,
  User,
  Bell,
} from "lucide-react"

const navItems = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/exams", label: "Exams", icon: FileText },
  { href: "/admin/questions", label: "Question Bank", icon: HelpCircle },
  { href: "/admin/candidates", label: "Candidates", icon: Users },
  { href: "/admin/certifications", label: "Certifications", icon: Award },
  { href: "/admin/results", label: "Results", icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/profile", label: "Profile", icon: User },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
]

export function Sidebar() {
  const [isOpen, setIsOpen] = useState(true)
  const pathname = usePathname()

  return (
    <>
      <div
        className={`fixed left-0 top-0 h-screen bg-white border-r border-gray-200 transition-all duration-300 ${isOpen ? "w-64" : "w-20"} z-40`}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          {isOpen && <h1 className="font-semibold text-gray-900">EXAMS</h1>}
          <button onClick={() => setIsOpen(!isOpen)} className="p-2 hover:bg-gray-100 rounded-md transition-colors">
            {isOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className="p-2 space-y-1">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-4 py-2 rounded-md text-sm transition-colors ${
                pathname === href ? "bg-blue-50 font-medium" : "text-gray-700 hover:bg-gray-100"
              }`}
              style={pathname === href ? { color: "#2b6cb0" } : undefined}
            >
              <Icon size={20} />
              {isOpen && <span>{label}</span>}
            </Link>
          ))}
        </nav>
      </div>

      <div className={`transition-all duration-300 ${isOpen ? "ml-64" : "ml-20"}`}>
        <div className="min-h-screen" />
      </div>
    </>
  )
}
