import React from "react";

import { useState } from "react";

import {
  Bell,
  Menu,
  Search,
  ChevronDown,
  Command,
} from "lucide-react";

import { Link } from "react-router-dom";

interface HeaderProps {
  title: string;
  onMenuClick: () => void;
}

const Header = ({ title, onMenuClick }: HeaderProps) => {
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <header className="header">

      <div className="header-left">
        <button
          className="mobile-menu"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <Menu size={21} />
        </button>

        <div>
          <div className="breadcrumb">
            Workspace <span>/</span> {title}
          </div>

          <h2 className="header-title">{title}</h2>
        </div>
      </div>

      <div className="header-actions">

        <Link to="/search" className="global-search">
          <Search size={16} />
          <span>Search anything...</span>

          <kbd>
            <Command size={11} /> K
          </kbd>
        </Link>

        <div className="notification-wrapper">
          <button
            className="header-icon-button"
            onClick={() =>
              setShowNotifications(!showNotifications)
            }
            aria-label="Notifications"
          >
            <Bell size={19} />
            <span className="notification-dot" />
          </button>

          {showNotifications && (
            <div className="notification-popover">
              <strong>Notifications</strong>
              <p>Your AI workspace is ready.</p>
              <p>Check your recent documents.</p>
            </div>
          )}
        </div>

        <div className="profile-divider" />

        <button className="profile-button">
          <div className="avatar">PK</div>

          <div className="profile-info">
            <strong>Pankaj Kumar</strong>
            <span>Free Plan</span>
          </div>

          <ChevronDown size={15} />
        </button>

      </div>
    </header>
  );
};

export default Header;
