import React, { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  Files,
  Upload,
  MessageSquare,
  Search,
  Settings,
  BrainCircuit,
  Plus,
  ChevronLeft,
  ChevronDown,
  X,
  Layers,
  CreditCard,
  HelpCircle,
  LogOut,
  UserCircle,
} from "lucide-react";

import { useAuthStore } from "../features/auth/auth.store";
import { useWorkspaceStore } from "../features/workspaces/workspace.store";
import CreateWorkspaceModal from "../components/CreateWorkspaceModal";

interface SidebarProps {
  mobileOpen: boolean;
  collapsed: boolean;
  onClose: () => void;
  onToggleCollapse: () => void;
}

const Sidebar = ({
  mobileOpen,
  collapsed,
  onClose,
  onToggleCollapse,
}: SidebarProps) => {
  const navigate = useNavigate();

  // Authentication state
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const logout = useAuthStore((state) => state.logout);

  // Workspace state
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId
  );
  const fetchWorkspaces = useWorkspaceStore(
    (state) => state.fetchWorkspaces
  );
  const setActiveWorkspace = useWorkspaceStore(
    (state) => state.setActiveWorkspace
  );

  // Local UI state
  const [workspaceDropdownOpen, setWorkspaceDropdownOpen] =
    useState(false);

  const [createModalOpen, setCreateModalOpen] = useState(false);

  const activeWorkspace = workspaces.find(
    (workspace) => workspace.id === activeWorkspaceId
  );

  // Navigation items
  const navItems = [
    {
      label: "Dashboard",
      path: "/",
      icon: LayoutDashboard,
    },
    {
      label: "Documents",
      path: "/documents",
      icon: Files,
    },
    {
      label: "Upload",
      path: "/upload",
      icon: Upload,
    },
    {
      label: "AI Chat",
      path: "/chat",
      icon: MessageSquare,
    },
    {
      label: "Search",
      path: "/search",
      icon: Search,
    },
  ];

  // Load workspaces from backend
  useEffect(() => {
    if (!accessToken) return;

    fetchWorkspaces(accessToken).catch((error) => {
      console.error("Failed to load workspaces:", error);
    });
  }, [accessToken, fetchWorkspaces]);

  // Close mobile sidebar after navigation
  const handleNavigation = () => {
    onClose();
  };

  // Change active workspace
  const handleWorkspaceSelect = (workspaceId: string) => {
    setActiveWorkspace(workspaceId);
    setWorkspaceDropdownOpen(false);
    onClose();
  };

  // Open create workspace modal
  const handleCreateWorkspace = () => {
    setWorkspaceDropdownOpen(false);
    setCreateModalOpen(true);
  };

  // Logout
  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
      onClose();
    }
  };

  // User initials
  const userInitials = user?.name
    ? user.name
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "U";

  return (
    <>
      <aside
        className={[
          "sidebar",
          collapsed ? "sidebar-collapsed" : "",
          mobileOpen ? "sidebar-mobile-open" : "",
        ].join(" ")}
      >
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="logo-icon">
            <BrainCircuit size={24} />
          </div>

          {!collapsed && (
            <div className="logo-text">
              <span className="logo-title">KnowHub</span>
              <span className="logo-subtitle">AI Knowledge Base</span>
            </div>
          )}

          {/* Mobile close */}
          <button
            type="button"
            className="mobile-close-button"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Workspace selector */}
        <div className="workspace-selector-wrapper">
          <button
            type="button"
            className="workspace-selector"
            onClick={() => setWorkspaceDropdownOpen((previous) => !previous)}
            title={activeWorkspace?.name || "Select workspace"}
          >
            <div className="workspace-avatar">
              <Layers size={18} />
            </div>

            {!collapsed && (
              <>
                <div className="workspace-details">
                  <span className="workspace-label">WORKSPACE</span>

                  <span className="workspace-name">
                    {activeWorkspace?.name || "Select workspace"}
                  </span>
                </div>

                <ChevronDown
                  size={16}
                  className={`workspace-chevron ${
                    workspaceDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </>
            )}
          </button>

          {/* Workspace dropdown */}
          {!collapsed && workspaceDropdownOpen && (
            <div className="workspace-dropdown">
              <div className="workspace-dropdown-heading">
                Your workspaces
              </div>

              {workspaces.length === 0 ? (
                <p className="px-3 py-3 text-xs text-slate-500">
                  No workspaces yet.
                </p>
              ) : (
                workspaces.map((workspace) => (
                  <button
                    type="button"
                    key={workspace.id}
                    onClick={() =>
                      handleWorkspaceSelect(workspace.id)
                    }
                    className={`workspace-dropdown-item ${
                      activeWorkspaceId === workspace.id
                        ? "active"
                        : ""
                    }`}
                  >
                    <Layers size={16} />

                    <span>{workspace.name}</span>

                    {activeWorkspaceId === workspace.id && (
                      <span className="ml-auto text-indigo-500">
                        ✓
                      </span>
                    )}
                  </button>
                ))
              )}

              <div className="workspace-dropdown-divider" />

              <button
                type="button"
                onClick={handleCreateWorkspace}
                className="workspace-dropdown-create"
              >
                <Plus size={16} />
                Create workspace
              </button>
            </div>
          )}
        </div>

        {/* Main navigation */}
        <div className="sidebar-section">
          {!collapsed && (
            <p className="sidebar-section-heading">MAIN MENU</p>
          )}

          <nav className="sidebar-nav">
            {navItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/"}
                  onClick={handleNavigation}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `nav-link ${isActive ? "active" : ""}`
                  }
                >
                  <Icon size={19} />

                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Workspace navigation */}
        <div className="sidebar-section">
          {!collapsed && (
            <div className="sidebar-section-heading workspace-heading">
              <span>YOUR WORKSPACES</span>

              <button
                type="button"
                className="workspace-add-button"
                onClick={handleCreateWorkspace}
                title="Create workspace"
              >
                <Plus size={16} />
              </button>
            </div>
          )}

          <div className="sidebar-nav">
            {workspaces.map((workspace) => (
              <button
                key={workspace.id}
                type="button"
                onClick={() =>
                  handleWorkspaceSelect(workspace.id)
                }
                title={workspace.name}
                className={`nav-link workspace-nav-link ${
                  activeWorkspaceId === workspace.id ? "active" : ""
                }`}
              >
                <Layers size={18} />

                {!collapsed && (
                  <span className="truncate">{workspace.name}</span>
                )}
              </button>
            ))}

            {workspaces.length === 0 && !collapsed && (
              <p className="px-3 py-2 text-xs text-slate-400">
                Create your first workspace.
              </p>
            )}
          </div>
        </div>

        {/* Bottom navigation */}
        <div className="sidebar-bottom">
          <div className="sidebar-section">
            {!collapsed && (
              <p className="sidebar-section-heading">PREFERENCES</p>
            )}

            <nav className="sidebar-nav">
              <NavLink
                to="/settings"
                onClick={handleNavigation}
                title={collapsed ? "Settings" : undefined}
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
              >
                <Settings size={19} />
                {!collapsed && <span>Settings</span>}
              </NavLink>

              <NavLink
                to="/billing"
                onClick={handleNavigation}
                title={collapsed ? "Billing" : undefined}
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
              >
                <CreditCard size={19} />
                {!collapsed && <span>Billing</span>}
              </NavLink>

              <NavLink
                to="/help"
                onClick={handleNavigation}
                title={collapsed ? "Help & Support" : undefined}
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
              >
                <HelpCircle size={19} />
                {!collapsed && <span>Help & Support</span>}
              </NavLink>
            </nav>
          </div>

          {/* User profile */}
          <div className="sidebar-profile">
            <div className="profile-avatar">
              {userInitials || <UserCircle size={20} />}
            </div>

            {!collapsed && (
              <div className="profile-details">
                <span className="profile-name">
                  {user?.name || "User"}
                </span>

                <span className="profile-email">
                  {user?.email || ""}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="profile-logout-button"
              title="Logout"
              aria-label="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>

          {/* Collapse sidebar */}
          <button
            type="button"
            className="sidebar-collapse-button"
            onClick={onToggleCollapse}
          >
            <ChevronLeft
              size={18}
              className={collapsed ? "rotate-180" : ""}
            />

            {!collapsed && <span>Collapse sidebar</span>}
          </button>
        </div>
      </aside>

      {/* Create workspace modal */}
      <CreateWorkspaceModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />
    </>
  );
};

export default Sidebar;
