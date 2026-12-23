import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { PageLoader } from "../components/motion/PageLoader";
import { Reveal } from "../components/motion/Reveal";
import { getBlog, getBlogs, getFaqs, getPage, getReviews } from "../services/api";

export function ReviewsPage() {
  const reviews = useQuery({ queryKey: ["reviews"], queryFn: getReviews });
  if (reviews.isLoading) return <PageLoader label="Loading reviews…" />;
  return (
    <Reveal>
    <main className="mx-auto max-w-4xl px-5 py-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">Traveller reviews</h1>
      <div className="mt-8 space-y-4">
        {reviews.data?.map((review) => (
          <article key={review.id} className="border bg-white p-5">
            <p>{review.body}</p>
            <p className="mt-3 text-sm text-slate-500">
              {review.user.fullName} · {review.rating}/5 ·{" "}
              <Link to={`/trips/${review.trip.slug}`} className="text-ocean">
                {review.trip.title}
              </Link>
            </p>
          </article>
        ))}
      </div>
    </main>
    </Reveal>
  );
}

export function FaqsPage() {
  const faqs = useQuery({ queryKey: ["faqs"], queryFn: getFaqs });
  if (faqs.isLoading) return <PageLoader label="Loading FAQs…" />;
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">FAQs</h1>
      <div className="mt-8 space-y-3">
        {faqs.data?.map((faq) => (
          <details key={faq.id} className="border bg-white p-4">
            <summary className="cursor-pointer font-medium">{faq.question}</summary>
            <p className="mt-2 text-sm text-slate-600">{faq.answer}</p>
          </details>
        ))}
      </div>
    </main>
  );
}

export function BlogsPage() {
  const blogs = useQuery({ queryKey: ["blogs"], queryFn: getBlogs });
  if (blogs.isLoading) return <PageLoader label="Loading stories…" />;
  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">Travel notes</h1>
      <div className="mt-8 space-y-4">
        {blogs.data?.map((blog) => (
          <Link key={blog.id} to={`/blogs/${blog.slug}`} className="block border bg-white p-5">
            {blog.coverImageUrl ? <img src={blog.coverImageUrl} alt="" className="mb-3 h-40 w-full object-cover" /> : null}
            <h2 className="text-2xl">{blog.title}</h2>
            <p className="mt-2 text-slate-600">{blog.excerpt}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}

export function BlogDetailPage() {
  const { slug = "" } = useParams();
  const blog = useQuery({ queryKey: ["blog", slug], queryFn: () => getBlog(slug) });
  if (blog.isLoading) return <PageLoader label="Loading story…" />;
  if (!blog.data) return <p className="px-5 py-16">Story not found.</p>;
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      {blog.data.coverImageUrl ? <img src={blog.data.coverImageUrl} alt="" className="mb-6 h-56 w-full object-cover" /> : null}
      <h1 className="font-[family-name:var(--font-display)] text-4xl">{blog.data.title}</h1>
      <p className="mt-6 leading-8 text-slate-700">{blog.data.body}</p>
    </main>
  );
}

export function PolicyPage() {
  const { key = "" } = useParams();
  const page = useQuery({ queryKey: ["page", key], queryFn: () => getPage(key) });
  if (page.isLoading) return <PageLoader label="Loading…" />;
  if (!page.data) return <p className="px-5 py-16">Page not found.</p>;
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">{page.data.title}</h1>
      <p className="mt-6 leading-8 text-slate-700">{page.data.body}</p>
    </main>
  );
}

export function AboutPage() {
  const page = useQuery({ queryKey: ["page", "about"], queryFn: () => getPage("about") });
  const title = page.data?.key === "about" ? page.data.title : "About The Travel Diaries";
  const body =
    page.data?.key === "about"
      ? page.data.body
      : "The Travel Diaries plans group departures, treks, bike journeys, women-only trips, and private holidays. Amit Kumar and the team help travellers pick a date, join a group, and move through the trip with a captain on ground.\n\nCall or WhatsApp +91 91033 69258, or write to workwiththetraveldiaries@gmail.com.";
  if (page.isLoading) return <PageLoader label="Loading…" />;
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">{title}</h1>
      {body.split("\n\n").map((paragraph) => (
        <p key={paragraph} className="mt-4 leading-8 text-slate-700">
          {paragraph}
        </p>
      ))}
      <Link to="/trips" className="mt-6 inline-block bg-ocean px-5 py-3 text-white">
        See upcoming trips
      </Link>
    </main>
  );
}
