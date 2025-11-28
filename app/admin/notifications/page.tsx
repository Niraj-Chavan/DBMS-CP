"use client"

import { useState } from "react"
import { LayoutWrapper } from "@/components/layout-wrapper"
import { Trash2 } from "lucide-react"

interface Notification {
  id: string
  type: "exam" | "result" | "certificate" | "system"
  title: string
  message: string
  timestamp: string
  read: boolean
}

const notificationsData: Notification[] = [
  {
    id: "1",
    type: "exam",
    title: "Exam Started",
    message: "Physics 101: Mechanics has started. 45 candidates are currently taking the exam.",
    timestamp: "2 hours ago",
    read: false,
  },
  {
    id: "2",
    type: "result",
    title: "Results Ready",
    message: "Results for Mathematics II: Calculus are ready for review and publishing.",
    timestamp: "5 hours ago",
    read: false,
  },
  {
    id: "3",
    type: "certificate",
    title: "Certificate Issued",
    message: "Certificate has been issued to 12 candidates for Professional Certification.",
    timestamp: "1 day ago",
    read: true,
  },
  {
    id: "4",
    type: "exam",
    title: "Exam Completed",
    message: "Chemistry I: Fundamentals examination has been completed successfully.",
    timestamp: "2 days ago",
    read: true,
  },
  {
    id: "5",
    type: "system",
    title: "System Maintenance",
    message: "Scheduled maintenance completed. All systems operational.",
    timestamp: "3 days ago",
    read: true,
  },
]

const typeColors: Record<string, { bg: string; text: string }> = {
  exam: { bg: "#f0f9f5", text: "#4a9c6f" },
  result: { bg: "#fef5e7", text: "#d4a017" },
  certificate: { bg: "#f0f4ff", text: "#2b6cb0" },
  system: { bg: "#f5f5f5", text: "#666666" },
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>(notificationsData)
  const [filter, setFilter] = useState<"all" | "unread">("all")

  const filteredNotifications = filter === "unread" ? notifications.filter((n) => !n.read) : notifications

  const handleMarkAsRead = (id: string) => {
    setNotifications(notifications.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }

  const handleDelete = (id: string) => {
    setNotifications(notifications.filter((n) => n.id !== id))
  }

  const handleMarkAllAsRead = () => {
    setNotifications(notifications.map((n) => ({ ...n, read: true })))
  }

  const unreadCount = notifications.filter((n) => !n.read).length

  return (
    <LayoutWrapper>
      <div className="space-y-6 max-w-3xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-gray-900">Notifications</h1>
            <p className="text-sm text-gray-500 mt-1">Stay updated with system events</p>
          </div>
          {unreadCount > 0 && (
            <button onClick={handleMarkAllAsRead} className="text-sm hover:underline" style={{ color: "#2b6cb0" }}>
              Mark all as read
            </button>
          )}
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 border-b border-gray-200">
          <button
            onClick={() => setFilter("all")}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
              filter === "all"
                ? "border-blue-500 text-gray-900"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
            style={filter === "all" ? { color: "#2b6cb0", borderColor: "#2b6cb0" } : {}}
          >
            All ({notifications.length})
          </button>
          <button
            onClick={() => setFilter("unread")}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
              filter === "unread"
                ? "border-blue-500 text-gray-900"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
            style={filter === "unread" ? { color: "#2b6cb0", borderColor: "#2b6cb0" } : {}}
          >
            Unread ({unreadCount})
          </button>
        </div>

        {/* Notifications List */}
        {filteredNotifications.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No notifications to display</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredNotifications.map((notification) => (
              <div
                key={notification.id}
                onClick={() => handleMarkAsRead(notification.id)}
                className={`card cursor-pointer transition-colors hover:bg-gray-50 ${
                  !notification.read ? "border-l-4" : ""
                }`}
                style={!notification.read ? { borderLeftColor: "#2b6cb0" } : {}}
              >
                <div className="flex items-start gap-4">
                  <div
                    className="w-3 h-3 rounded-full mt-1"
                    style={{
                      backgroundColor: typeColors[notification.type].bg,
                      border: `2px solid ${typeColors[notification.type].text}`,
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{notification.title}</p>
                        <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDelete(notification.id)
                        }}
                        className="button-icon text-gray-400 hover:text-gray-600 flex-shrink-0"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">{notification.timestamp}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </LayoutWrapper>
  )
}
