import { useState } from "react";
import type { FormEvent } from "react";
import { Bell, Building2, Calendar, ChevronDown, Download, Menu, MoreVertical, Network, Search, X, Zap } from "lucide-react";
import { navItems } from "../app/constants";
import type { PageId, SearchResult } from "../app/types";
import { feederName } from "../data";

export function SidebarContent({ activePage, onNavigate }: { activePage: PageId; onNavigate: (page: PageId) => void }) {
  return (
    <div className="sidebar-inner">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <Zap size={28} />
        </div>
        <div>
          <p className="brand-name">GridLeak</p>
          <p className="brand-caption">Revenue Assurance</p>
        </div>
      </div>

      <div className="disco-card">
        <Building2 size={22} />
        <div>
          <strong>Lagos DisCo</strong>
          <span>Ajah operations desk</span>
        </div>
      </div>

      <div className="nav-label">Workspace</div>
      <nav className="nav-stack">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          const badge = item.id === "Suspicious Customers" ? "20" : item.id === "Field Cases" ? "15" : "";

          return (
            <button
              key={item.id}
              className={`nav-item ${isActive ? "is-active" : ""}`}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => onNavigate(item.id)}
            >
              <Icon size={20} />
              <span>{item.id}</span>
              {badge ? <em className="nav-count">{badge}</em> : null}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-illustration" role="img" aria-label="Line drawing of a transformer and transmission tower">
        <div className="tower-line" />
        <div className="transformer-box">
          <Zap size={24} />
        </div>
      </div>

      <div className="user-card">
        <span className="avatar">AO</span>
        <div>
          <strong>Adaeze Okafor</strong>
          <span>Operations Lead</span>
        </div>
        <MoreVertical size={18} aria-hidden="true" />
      </div>
    </div>
  );
}

export function TopHeader({
  activePage,
  onOpenNav,
  onNotify,
  onReport,
  searchQuery,
  searchResults,
  onSearchChange,
  onSearchSubmit,
  onSearchResultSelect,
}: {
  activePage: PageId;
  onOpenNav: () => void;
  onNotify: () => void;
  onReport: () => void;
  searchQuery: string;
  searchResults: SearchResult[];
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  onSearchResultSelect: (result: SearchResult) => void;
}) {
  const [searchFocused, setSearchFocused] = useState(false);
  const showSearchPanel = searchFocused && searchQuery.trim().length > 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearchSubmit();
    setSearchFocused(false);
  }

  return (
    <header className="top-header">
      <button className="icon-button mobile-menu" type="button" aria-label="Open navigation" onClick={onOpenNav}>
        <Menu size={22} />
      </button>

      <div className="breadcrumb" aria-label="Breadcrumb">
        <span>Lagos DisCo</span>
        <span className="breadcrumb-sep">/</span>
        <strong>{activePage}</strong>
      </div>

      <div className="header-controls">
        <form className="search-shell" role="search" onSubmit={handleSubmit}>
          <label className="search-box">
            <Search size={17} />
            <input
              type="text"
              value={searchQuery}
              placeholder="Search transformers, customers, cases..."
              aria-label="Search transformers, customers, cases"
              autoComplete="off"
              spellCheck={false}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 120)}
              onChange={(event) => onSearchChange(event.target.value)}
              onFocus={() => setSearchFocused(true)}
            />
            {searchQuery ? (
              <button
                className="search-clear"
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  onSearchChange("");
                  setSearchFocused(false);
                }}
              >
                <X size={14} />
              </button>
            ) : null}
          </label>

          {showSearchPanel ? (
            <div className="search-results" role="listbox" aria-label="Search results">
              {searchResults.length ? (
                searchResults.map((result) => (
                  <button
                    key={`${result.type}-${result.id}`}
                    className="search-result"
                    type="button"
                    role="option"
                    onClick={() => {
                      onSearchResultSelect(result);
                      setSearchFocused(false);
                    }}
                    onMouseDown={(event) => event.preventDefault()}
                  >
                    <span>{result.type === "customer" ? "Customer" : "Zone"}</span>
                    <strong>{result.title}</strong>
                    <em>{result.detail}</em>
                  </button>
                ))
              ) : (
                <div className="search-empty" role="status">
                  No matching customer, meter, or transformer.
                </div>
              )}
            </div>
          ) : null}
        </form>

        <button className="icon-button" type="button" aria-label="Notifications" onClick={onNotify}>
          <Bell size={20} />
          <span className="notify-dot" />
        </button>

        <button className="primary-action" type="button" aria-label="Export report" onClick={onReport}>
          <Download size={18} />
          <span>{activePage === "Reports" ? "Export all" : "Export Report"}</span>
        </button>
      </div>
    </header>
  );
}

export function PageHeader({
  activePage,
  description,
  onFeederClick,
  onMonthClick,
}: {
  activePage: PageId;
  description: string;
  onFeederClick: () => void;
  onMonthClick: () => void;
}) {
  const title =
    activePage === "Dashboard" ? (
      <>
        Revenue assurance, <em>at a glance</em>
      </>
    ) : activePage === "Network View" ? (
      <>
        Network view, <em>zone by zone</em>
      </>
    ) : activePage === "Reports" ? (
      <>
        Reports that <em>explain the money story</em>
      </>
    ) : (
      activePage
    );
  const pageCopy =
    activePage === "Dashboard"
      ? "Follow one month of feeder energy from network input to billed customers to collected cash, then see where inspections can recover missing revenue."
      : activePage === "Reports"
        ? "Operational and board-ready exports - losses, recoveries, anomalies, and field workload, in plain English."
        : description;

  return (
    <header className="page-head" data-page={activePage}>
      <div>
        <h1 className="page-title">{title}</h1>
        <p className="page-sub">{pageCopy}</p>
      </div>

      <div className="filter-row">
        <button className="header-select" type="button" onClick={onFeederClick}>
          <Network size={16} />
          <span>{feederName}</span>
          <ChevronDown size={14} />
        </button>

        <button className="header-select compact" type="button" onClick={onMonthClick}>
          <Calendar size={16} />
          <span>May 2025</span>
          <ChevronDown size={14} />
        </button>

        <div className="health-pill" aria-label="Data health good">
          <span className="health-dot" />
          <span>Data health:</span>
          <strong>Good</strong>
        </div>
      </div>
    </header>
  );
}
