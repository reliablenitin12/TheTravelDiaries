import { Link } from "react-router-dom";
import { PageFade } from "../components/motion/Reveal";

export function NotFoundPage() {
  return (
    <PageFade>
      <main className="site-wrap py-20 text-center">
        <p className="text-sm uppercase tracking-[0.2em] text-ocean">404</p>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl">This trail does not exist</h1>
        <p className="mt-4 text-slate-600">The page may have moved. Search trips or go back to the homepage.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/" className="btn btn-primary">
            Home
          </Link>
          <Link to="/trips" className="btn btn-ghost">
            Explore trips
          </Link>
        </div>
      </main>
    </PageFade>
  );
}
