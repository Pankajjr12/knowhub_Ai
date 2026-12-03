import React from "react";


import { useState } from "react";

import { Outlet, useLocation } from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

const AppLayout = () => {
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const titles: Record<string, string> = {
    "/": "Dashboard",
    "/documents": "Documents",
    "/upload": "Upload Documents",
    "/chat": "AI Assistant",
    "/search": "Semantic Search",
    "/settings": "Settings",
  };

  const title = titles[location.pathname] || "KnowHub AI";

  return (
    <div className="app">

      <div className="app-layout">

        <Sidebar
          mobileOpen={mobileOpen}
          collapsed={collapsed}
          onClose={() => setMobileOpen(false)}
          onToggleCollapse={() => setCollapsed(!collapsed)}
        />

        {mobileOpen && (
          <div
            className="sidebar-overlay"
            onClick={() => setMobileOpen(false)}
          />
        )}

        <main className="main-area">

          <Header
            title={title}
            onMenuClick={() => setMobileOpen(true)}
          />

          <div className="content">
            <Outlet />
          </div>

        </main>

      </div>

    </div>
  );
};

export default AppLayout;
