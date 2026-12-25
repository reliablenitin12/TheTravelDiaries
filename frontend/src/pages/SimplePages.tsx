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
    <main className="site-wrap py-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">Traveller reviews</h1>
      {reviews.data?.length === 0 && <p className="mt-8">No reviews yet.</p>}
      <div className="mt-8 space-y-4">
        {reviews.data?.map((review) => (
          <article key={review.id} className="site-card p-5">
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
    <main className="site-wrap py-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">FAQs</h1>
      {faqs.data?.length === 0 && <p className="mt-8">No FAQs yet.</p>}
      <div className="mt-8 space-y-3">
        {faqs.data?.map((faq) => (
          <details key={faq.id} className="site-card p-4">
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
    <main className="site-wrap py-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">Travel notes</h1>
      {blogs.data?.length === 0 && <p className="mt-8">No travel notes yet.</p>}
      <div className="mt-8 space-y-4">
        {blogs.data?.map((blog) => (
          <Link key={blog.id} to={`/blogs/${blog.slug}`} className="site-card block p-5">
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
  if (!blog.data) return <p className="site-wrap py-16">Story not found.</p>;
  return (
    <main className="site-wrap py-10">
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
  if (!page.data) return <p className="site-wrap py-16">Page not found.</p>;
  return (
    <main className="site-wrap py-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">{page.data.title}</h1>
      <p className="mt-6 leading-8 text-slate-700">{page.data.body}</p>
    </main>
  );
}

export function AboutPage() {
  const page = useQuery({ queryKey: ["page", "about"], queryFn: () => getPage("about") });
  if (page.isLoading) return <PageLoader label="Loading…" />;
  if (!page.data) return <p className="site-wrap py-16">Page not found.</p>;
  return (
    <main className="site-wrap py-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">{page.data.title}</h1>
      {page.data.body.split("\n\n").map((paragraph) => (
        <p key={paragraph} className="mt-4 leading-8 text-slate-700">
          {paragraph}
        </p>
      ))}
      <Link to="/trips" className="btn btn-primary mt-6">
        See upcoming trips
      </Link>
    </main>
  );
}
