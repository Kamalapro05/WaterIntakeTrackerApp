import { Link } from "react-router-dom";
import Logo from "../components/Logo";
import BubbleField from "../components/BubbleField";
import { IconArrowLeft, IconWaves } from "../components/ui";
import { useAuth } from "../context/AuthContext";

export default function NotFoundPage() {
  const { user } = useAuth();
  const home = user ? (user.role === "admin" ? "/admin/users" : "/dashboard") : "/login";

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center overflow-hidden px-6 py-16 text-center">
      <BubbleField count={10} />
      <div className="anim-fade-up relative">
        <div className="anim-bob mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-line bg-mist text-tide shadow-lg">
          <IconWaves className="h-9 w-9" />
        </div>
        <p className="font-display mt-8 text-[92px] leading-none font-black text-tide/25">404</p>
        <h1 className="font-display -mt-4 text-[34px] font-black text-ink">This page drifted out to sea.</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed font-semibold text-ocean/70">
          The current took it somewhere past the reef. Let's paddle back to familiar waters.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link to={home} className="btn-primary btn-lg">
            <IconArrowLeft className="h-4.5 w-4.5" />
            Back to safety
          </Link>
        </div>
        <div className="mt-10 flex items-center justify-center gap-2 opacity-60">
          <Logo className="h-6 w-6" />
          <span className="font-display text-sm font-bold text-ocean/60">Ripple</span>
        </div>
      </div>
    </div>
  );
}
