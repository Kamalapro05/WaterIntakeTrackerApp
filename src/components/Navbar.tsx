import { useNavigate } from "react-router-dom";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Logo from "./Logo";
import { IconLogout, initials, avatarTone } from "./ui";

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const links = isAdmin
    ? [
        { to: "/admin/users", label: "Members" },
        { to: "/admin/settings", label: "Goal settings" },
      ]
    : [
        { to: "/dashboard", label: "Dashboard" },
        { to: "/history", label: "History" },
      ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-foam/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-2.5">
          <Logo className="h-9 w-9" />
          <div className="leading-none">
            <span className="font-display block text-[21px] font-black tracking-tight text-ink">Ripple</span>
            <span className="mt-0.5 hidden text-[10px] font-extrabold tracking-[0.22em] text-ocean/50 uppercase sm:block">
              water intake
            </span>
          </div>
        </div>

        <nav className="flex items-center gap-1" aria-label="Primary">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-extrabold shadow-sm ${avatarTone(user.name)}`}
            >
              {initials(user.name)}
            </span>
            <div className="hidden leading-tight md:block">
              <p className="max-w-[140px] truncate text-sm font-extrabold text-ink">{user.name}</p>
              <p className="text-[11px] font-bold tracking-wide text-ocean/55 uppercase">{user.role}</p>
            </div>
          </div>
          <button className="btn-ghost btn-sm" onClick={handleLogout} title="Log out">
            <IconLogout className="h-4 w-4" />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
